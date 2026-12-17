import { test } from "node:test";
import assert from "node:assert/strict";
import { transporteIA } from "./iaOficina.js";

const PROYECTO = "https://ejemplo.supabase.co";

async function conFetchFalso(respuesta, fn) {
  const original = { fetch: globalThis.fetch, location: globalThis.location };
  const llamadas = [];
  globalThis.location = new URL("https://web.ejemplo.org/");
  globalThis.fetch = async (destino) => { llamadas.push(String(destino)); return respuesta(); };
  try { return await fn(llamadas); } finally { globalThis.fetch = original.fetch; globalThis.location = original.location; }
}

test("avisa al empezar y al terminar las consultas de IA, aunque fallen", async () => {
  const eventos = [];
  const avisos = { alEmpezar: (n) => eventos.push("+" + n), alTerminar: (n) => eventos.push("-" + n) };
  await conFetchFalso(() => new Response("{}"), async (llamadas) => {
    const t = transporteIA(PROYECTO, avisos);
    await t(PROYECTO + "/functions/v1/extraer-nota-informativa", { method: "POST", body: "{}" });
    assert.deepEqual(eventos, ["+extraer-nota-informativa", "-extraer-nota-informativa"]);
    assert.equal(llamadas[0], PROYECTO + "/functions/v1/ia-oficina/extraer-nota-informativa");
    // Lo que no es IA (la base de datos) pasa directo y sin avisos.
    await t(PROYECTO + "/rest/v1/notas_informativas?select=id");
    assert.equal(eventos.length, 2);
  });
  await conFetchFalso(() => { throw new TypeError("sin red"); }, async () => {
    const t = transporteIA(PROYECTO, avisos);
    await assert.rejects(t(PROYECTO + "/functions/v1/extraer-texto-vision", { method: "POST", body: "{}" }), /sin red/);
    assert.deepEqual(eventos.slice(2), ["+extraer-texto-vision", "-extraer-texto-vision"]);
  });
});

test("un aviso que falla no rompe la consulta, y sin avisos funciona igual", async () => {
  await conFetchFalso(() => new Response('{"ok":true}'), async () => {
    const roto = transporteIA(PROYECTO, { alEmpezar() { throw new Error("pantalla"); } });
    const r = await roto(PROYECTO + "/functions/v1/asistente-md", { method: "POST", body: "{}" });
    assert.deepEqual(await r.json(), { ok: true });
    const simple = transporteIA(PROYECTO);
    assert.equal((await simple(PROYECTO + "/functions/v1/asistente-md", { method: "POST", body: "{}" })).status, 200);
  });
});
