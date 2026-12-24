import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { avisoDeRespaldo, describirRespaldo, nombreCopiaBase, pideReconectarDrive, queTraeLaCopia, resultadoDeDrive } from "./respaldo.js";
import { nombreRespaldo } from "../supabase/functions/respaldo-diario/logica.mjs";

const AHORA = Date.parse("2026-12-22T15:00:00Z");
const RECHAZO = "Google rechazó la autorización guardada. Vuelva a conectar Drive.";
// Cada día a las 03:00 de Lima (08:00 UTC).
const del = (d, ok, error = null) => ({ inicio: `2026-12-${d}T08:00:06Z`, ok, error, bytes: ok ? 204800 : null });

test("cinco días fallando: se avisa desde cuándo y qué hacer", () => {
  const seguidos = [22, 21, 20, 19, 18].map((d) => del(d, false, RECHAZO));
  assert.equal(avisoDeRespaldo(seguidos, AHORA),
    "La copia diaria de la base no se guarda desde el 18/12/2026. Google dejó de aceptar la conexión: hay que volver a conectar Drive."
    + " Mientras tanto, guarde una en su computadora con «Descargar copia», en Recepción.");
  assert.ok(pideReconectarDrive(seguidos[0]));
});

test("cuenta desde la última copia buena y dice el motivo si es otro", () => {
  assert.match(avisoDeRespaldo([del(22, false, "Drive está lleno."), del(21, false, "Drive está lleno."), del(20, true), del(19, false, "x")], AHORA),
    /^La copia diaria de la base no se guarda desde el 21\/12\/2026\. Motivo: Drive está lleno\. Mientras tanto/);
});

test("no molesta cuando está bien, cuando falló una sola vez o cuando aún no hay ninguno", () => {
  assert.equal(avisoDeRespaldo([del(22, true), del(21, false, RECHAZO), del(20, false, RECHAZO)], AHORA), "");
  assert.equal(avisoDeRespaldo([del(22, false, RECHAZO), del(21, true)], AHORA), "");
  assert.equal(avisoDeRespaldo([], AHORA), "");
  assert.equal(avisoDeRespaldo(null, AHORA), "");
});

test("si el respaldo diario deja de ejecutarse, también se avisa", () => {
  assert.match(avisoDeRespaldo([del(10, true)], AHORA), /es del 10\/12\/2026/);
});

test("recién conectado Drive de nuevo, no se sigue pidiendo que lo conecten", () => {
  const seguidos = [22, 21, 20].map((d) => del(d, false, RECHAZO));
  const reconectado = "2026-12-22T14:00:00Z";
  assert.equal(avisoDeRespaldo(seguidos, AHORA, reconectado), "");
  assert.equal(pideReconectarDrive(seguidos[0], reconectado), false);
  assert.match(describirRespaldo(seguidos[0], AHORA, reconectado), /se volvió a conectar después del último intento/);
  // Si con la conexión nueva vuelve a fallar, el aviso regresa al día siguiente.
  const manana = [{ ...seguidos[0], inicio: "2026-12-23T08:00:06Z" }, ...seguidos];
  assert.match(avisoDeRespaldo(manana, Date.parse("2026-12-23T15:00:00Z"), reconectado), /volver a conectar Drive/);
});

test("al volver de Google se dice cómo salió, y solo con los códigos conocidos", () => {
  assert.equal(resultadoDeDrive("#drive-conectado").ok, true);
  assert.match(resultadoDeDrive("#drive-cancelado").texto, /no quedó conectado/);
  for (const otro of ["", null, "#recepcion", "#drive-", "#drive-constructor", "#drive-Hola%20mundo", "#drive-conectado2"]) {
    assert.equal(resultadoDeDrive(otro), null, String(otro));
  }
});

test("la función de Google solo devuelve códigos que la página entiende", async () => {
  const fuente = await readFile(new URL("../supabase/functions/google-drive-callback/index.ts", import.meta.url), "utf8");
  const codigos = [...fuente.matchAll(/volver\("([a-z]+)"\)/g)].map((m) => m[1]);
  assert.ok(codigos.length >= 6);
  for (const codigo of codigos) assert.ok(resultadoDeDrive(`#drive-${codigo}`), codigo);
  assert.doesNotMatch(fuente, /text\/html/, "Supabase entrega el HTML de sus funciones como texto");
});

test("un intento que quedó a medias cuenta como fallo; uno que recién empieza, no", () => {
  const cortado = del(22, null);
  assert.match(describirRespaldo(cortado, AHORA), /Falló .*se cortó antes de terminar/);
  assert.match(describirRespaldo(cortado, Date.parse("2026-12-22T08:01:00Z")), /en curso \(22\/12\/2026 03:00\)/);
  assert.equal(avisoDeRespaldo([cortado, del(21, true)], Date.parse("2026-12-22T08:01:00Z")), "");
});

test("la copia descargada se llama igual que la de Drive", () => {
  assert.equal(nombreCopiaBase("2026-12-23"), nombreRespaldo("2026-12-23"));
});

test("la copia se abre al descargarla para decir qué trae, y una dañada no pasa por buena", async () => {
  const comprimida = gzipSync(JSON.stringify({ filas: { notas_informativas: 333, efectivos: 12, audit_log: 0 }, datos: {} }));
  assert.equal(await queTraeLaCopia(new Blob([comprimida])), "333 casos, 12 efectivos y 0 cambios del Historial");
  await assert.rejects(queTraeLaCopia(new Blob([comprimida.subarray(0, 20)])));
  await assert.rejects(queTraeLaCopia(new Blob(["<html>error</html>"])));
});

test("en Recepción se describe el último intento con la hora de Lima", () => {
  assert.match(describirRespaldo(del(22, true), AHORA), /^✓ .*22\/12\/2026 03:00 \(200 KB\)/);
  assert.match(describirRespaldo(del(22, false, RECHAZO), AHORA), /^⚠ .*Google rechazó/);
  assert.match(describirRespaldo(undefined, AHORA), /todavía no se ha hecho ninguno/);
});
