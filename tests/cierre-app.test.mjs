// Cierre del procedimiento en la página: notificación de la Resolución de
// Archivo con cargo y apelación de la Orden ante el superior (3 días hábiles).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const migracion = await readFile(new URL("../supabase/migrations/20261216120000_notificacion_resolucion_archivo.sql", import.meta.url), "utf8");
const entre = (desde, hasta) => app.slice(app.indexOf(desde), app.indexOf(hasta));

test("la notificación del archivo se registra con cargo y fecha de firma por RPC", () => {
  const cuerpo = entre("async function submitNotificacionArchivo", "// Plazo para apelar la Orden");
  assert.match(cuerpo, /rpc\("registrar_notificacion_archivo"/);
  assert.match(cuerpo, /fecha > hoyLima\(\)/, "no se acepta una fecha futura");
  assert.match(cuerpo, /storage\.from\("notas"\)\.remove\(\[path\]\)/, "si el RPC falla, no queda el archivo huérfano");
  assert.match(app, /id="archivoNotifForm"/);
});

test("un caso archivado sin notificar no está concluido", () => {
  assert.match(app, /return !!n\.orden_notificada_at \|\| \(!!n\.archivo_leve_generada_at && !archivoPorNotificar\(n\)\)/);
  assert.match(app, /tipo: "Notificar la Resolución de Archivo"/);
});

test("la apelación: solo se afirma «Sanción firme» si se pudo consultar", () => {
  const cuerpo = entre("async function pintarApelacion", "async function submitApelacion");
  assert.match(cuerpo, /presenta ante el superior/);
  const firme = cuerpo.indexOf("Sanción firme");
  const sinConsulta = cuerpo.indexOf("} else if (!consultada) {");
  assert.ok(sinConsulta > 0 && firme > sinConsulta, "sin token no se sabe si hay apelación: no se dice que está firme");
  const registro = entre("async function submitApelacion", "const AVISO_APOYO_IA");
  assert.match(registro, /rpc\("presentar_apelacion_expediente"/);
  assert.match(registro, /\$\{uid\}\/\$\{nota\.id\}\/apelacion_/, "ruta que exigen las políticas del bucket");
});

test("la migración es aditiva y marca como notificados solo los archivos anteriores", () => {
  assert.doesNotMatch(migracion, /\bdrop\b|\bdelete\b|\btruncate\b/i);
  assert.match(migracion, /revoke all on function public\.registrar_notificacion_archivo\(uuid, date, text, text\) from public, anon/);
  assert.match(migracion, /archivo_leve_generada_at < '2026-12-01T05:00:00Z'[\s\S]*archivo_leve_notificada_at is null/);
});
