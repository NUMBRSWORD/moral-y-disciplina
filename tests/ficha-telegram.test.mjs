import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { archivosDelCaso, estadoCaso, ficha, puedeVer, resumenLista, validarInitData } from "../supabase/functions/ficha-telegram/logica.mjs";

// Token y usuarios inventados para la prueba.
const TOKEN = "123456:PRUEBA-token-inventado";
function firmar(campos, token = TOKEN) {
  const comprobar = Object.entries(campos).map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secreto = createHmac("sha256", "WebAppData").update(token).digest();
  const hash = createHmac("sha256", secreto).update(comprobar).digest("hex");
  return new URLSearchParams({ ...campos, hash }).toString();
}
const ahora = 1_800_000_000;
const campos = { auth_date: String(ahora - 60), query_id: "AAA", user: JSON.stringify({ id: 555, first_name: "Prueba" }) };

test("acepta datos firmados por Telegram y rechaza los alterados o viejos", async () => {
  assert.deepEqual(await validarInitData(firmar(campos), TOKEN, ahora), { ok: true, userId: 555 });
  const alterado = firmar(campos).replace("555", "556");
  assert.equal((await validarInitData(alterado, TOKEN, ahora)).ok, false);
  assert.equal((await validarInitData(firmar(campos, "999:otro"), TOKEN, ahora)).motivo, "firma");
  assert.equal((await validarInitData(firmar({ ...campos, auth_date: String(ahora - 7 * 3600) }), TOKEN, ahora)).motivo, "vencido");
  assert.equal((await validarInitData("", TOKEN, ahora)).ok, false);
});

test("un oficial solo ve lo que constató; el administrador todo", () => {
  const nota = { oficial_constato_cip: "1234567" };
  assert.equal(puedeVer({ rol: "oficial", cip: "1234567" }, nota), true);
  assert.equal(puedeVer({ rol: "oficial", cip: "7654321" }, nota), false);
  assert.equal(puedeVer({ rol: "oficial", cip: "" }, { oficial_constato_cip: "" }), false);
  assert.equal(puedeVer({ rol: "admin" }, nota), true);
});

test("estado y plazos con días hábiles", () => {
  // Notificada el viernes 18/12/2026: el descargo vence el lunes 21/12.
  const n = { fecha_reincorporacion: "2026-12-17", imputacion_generada_at: "2026-12-18T12:00:00Z" };
  assert.deepEqual(estadoCaso(n, { hoy: "2026-12-21" }), { texto: "Plazo de descargo hasta el 21/12/2026", tono: "espera" });
  assert.equal(estadoCaso(n, { hoy: "2026-12-22" }).tono, "alerta");
  assert.equal(estadoCaso({ fecha_reincorporacion: "2026-12-17" }, { imputacionGenerada: true }).texto, "Imputación generada: pendiente de firma");
  // Orden notificada el lunes 14/12/2026: apelación hasta el jueves 17/12.
  const o = { orden_sancion_generada_at: "x", orden_notificada_at: "2026-12-14T12:00:00Z" };
  assert.match(estadoCaso(o, { hoy: "2026-12-17" }).texto, /apelar hasta el 17\/12\/2026/);
  assert.equal(estadoCaso(o, { hoy: "2026-12-18" }).texto, "Sanción firme");
  assert.equal(estadoCaso(o, { hoy: "2026-12-18", apelacion: { presentada_at: "2026-12-16" } }).texto, "Orden apelada ante el superior");
});

test("ficha, archivos y lista", () => {
  const n = { id: "c1", grado: "S3", apellidos: "Prueba", nombres: "Ana", fecha_falta: "2026-12-10", archivo_nota_path: "c1/nota.pdf",
    sancion_tipo: "dias", sancion_dias: 3 };
  const docs = [{ tipo: "imputacion", archivo_path: "c1/g/v1.docx", generado_at: "2026-12-11T10:00:00Z" },
    { tipo: "imputacion", archivo_path: "c1/g/v2.docx", generado_at: "2026-12-12T10:00:00Z" }];
  assert.deepEqual(archivosDelCaso(n, docs).map((a) => a.path), ["c1/nota.pdf", "c1/g/v2.docx"]);
  const f = ficha(n, { docs, hoy: "2026-12-17" });
  assert.equal(f.persona, "S3 PRUEBA Ana");
  assert.equal(f.sancion, "3 días de Sanción Simple");
  assert.equal(f.hitos[0].fecha, "10/12/2026");
  assert.equal(resumenLista([n, { ...n, id: "c2", archivo_leve_notificada_at: "2026-12-12" }], "2026-12-17").length, 1);
});

test("la lista sabe qué casos ya tienen su Imputación y cuáles no la llevan", () => {
  const casos = [
    { id: "sin", fecha_falta: "2026-12-04", fecha_reincorporacion: "2026-12-05", codigo_infraccion: "L21" },
    { id: "impresa", fecha_falta: "2026-12-03", fecha_reincorporacion: "2026-12-05", codigo_infraccion: "L21" },
    { id: "grave", fecha_falta: "2026-12-02", fecha_reincorporacion: "2026-12-05", codigo_infraccion: "G39" },
    { id: "apelada", fecha_falta: "2026-12-01", orden_notificada_at: "2026-12-14T17:00:00Z", codigo_infraccion: "L21" },
  ];
  const textos = resumenLista(casos, "2026-12-15", { imputaciones: [{ nota_id: "impresa" }], apelaciones: [{ nota_id: "apelada" }] }).map((c) => c.estado.texto);
  assert.deepEqual(textos, ["Falta generar la Imputación", "Imputación generada: pendiente de firma",
    "Infracción grave: corresponde el Informe Administrativo", "Orden apelada ante el superior"]);
  // El día que se pregunta es el que cuenta, no el de hoy: la Orden queda firme el 18/12.
  assert.equal(resumenLista([casos[3]], "2026-12-17").length, 1);
  assert.equal(resumenLista([casos[3]], "2026-12-18").length, 0);
});

test("la página no usa innerHTML ni scripts en línea", () => {
  const js = readFileSync("ficha.js", "utf8");
  const html = readFileSync("ficha.html", "utf8");
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|eval\(/);
  assert.match(html, /script-src 'self' https:\/\/telegram\.org;/);
  assert.doesNotMatch(html, /<script>(?!<\/script>)/);
});
