// Pasarela de IA: la PC de la oficina (Ollama) responde si puede; si no, Claude.
// Los .ts de las Edge Functions se cargan quitándoles los tipos (Node 22).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";

async function cargar(ruta) {
  const fuente = await readFile(new URL(ruta, import.meta.url), "utf8");
  const js = stripTypeScriptTypes(fuente);
  return import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
}

const pasarela = await cargar("../supabase/functions/ia-oficina/pasarela.ts");
const { emitirReserva, comprobarReserva } = await import("../supabase/functions/_shared/reserva.mjs");

test("el comprobante de reserva vale para esa consulta, ese usuario y una sola vez", async () => {
  const secreto = crypto.randomUUID() + crypto.randomUUID();
  const ruta = "/ia/extraer-texto-vision", token = "Bearer prueba", cuerpo = new TextEncoder().encode('{"caso":"ficticio"}');
  const usadas = new Map();
  const ticket = await emitirReserva(secreto, ruta, token, cuerpo);
  for (const [r, t, c, s] of [[ruta + "x", token, cuerpo, secreto], [ruta, token + "x", cuerpo, secreto],
    [ruta, token, new TextEncoder().encode("{}"), secreto], [ruta, token, cuerpo, secreto + "x"]])
    assert.equal(await comprobarReserva(ticket, s, r, t, c, usadas), false, "un cambio invalida el comprobante");
  assert.equal(await comprobarReserva(ticket, secreto, ruta, token, cuerpo, usadas), true);
  assert.equal(await comprobarReserva(ticket, secreto, ruta, token, cuerpo, usadas), false, "no se puede reutilizar");
  assert.equal(await comprobarReserva("texto-cualquiera", secreto, ruta, token, cuerpo, usadas), false);
});

test("acepta la respuesta de la PC solo si es JSON propio de la pasarela", () => {
  const json = "application/json; charset=utf-8";
  assert.equal(pasarela.decidirRespaldo(200, json, '{"texto":"ok"}'), false);
  assert.equal(pasarela.decidirRespaldo(429, json, '{"error":"cuota"}'), false, "un rechazo propio no se repite en Claude");
  assert.equal(pasarela.decidirRespaldo(502, json, '{"error":"x"}'), true);
  assert.equal(pasarela.decidirRespaldo(408, json, "{}"), true);
  assert.equal(pasarela.decidirRespaldo(404, json, "{}"), true, "la pasarela no tiene esa función");
  assert.equal(pasarela.decidirRespaldo(422, json, '{"error":"demasiados efectivos"}'), true, "el modelo local no pudo: lo intenta Claude");
  assert.equal(pasarela.decidirRespaldo(200, json, '{"doble":true,"motorGlm":false,"glm":""}'), true, "doble lectura vacía en la PC");
  assert.equal(pasarela.decidirRespaldo(200, json, '{"doble":true,"motorGlm":true,"glm":"texto"}'), false);
  assert.equal(pasarela.decidirRespaldo(200, "text/html", "<html>túnel caído</html>"), true);
  assert.equal(pasarela.decidirRespaldo(200, json, "{cortado"), true);
});

test("la espera de la PC deja tiempo para Claude dentro del límite de Supabase", () => {
  // La espera de la PC y el peor caso de Claude tienen que caber en el corte de
  // la Edge Function: si no, el oficial no recibe ni una lectura ni la otra.
  const CLAUDE_PEOR_CASO = 85000, CORTE_EDGE = 150000;
  for (const nombre of pasarela.FUNCIONES_IA) {
    assert.ok(pasarela.esperaPara(nombre) + CLAUDE_PEOR_CASO <= CORTE_EDGE,
      nombre + " deja a Claude sin tiempo para el respaldo");
  }
  // Y la lectura de una hoja necesita más que una consulta de texto: medida en la
  // oficina, una página densa tardó 56,2 s.
  assert.ok(pasarela.esperaPara("extraer-texto-vision") >= 57000);
});

test("en la PC se pide JSON a qwen, en la tarjeta gráfica y con la respuesta acotada", async () => {
  const pedidos = [];
  globalThis.Deno = { env: { get: (k) => ({ IA_LOCAL: "1" })[k] } };
  globalThis.fetch = async (url, init) => {
    pedidos.push({ url: String(url), cuerpo: JSON.parse(init.body), signal: init.signal });
    return Response.json({ message: { content: '{"ok":true}' }, done_reason: "stop" });
  };
  const ia = await cargar("../supabase/functions/_shared/ollama.ts");
  const r = await ia.inferir({ system: "s", max_tokens: 6000, messages: [{ role: "user", content: "caso ficticio" }] });
  assert.deepEqual(await r.json(), { content: [{ type: "text", text: '{"ok":true}' }], stop_reason: "end_turn" });
  const { url, cuerpo } = pedidos[0];
  assert.equal(url, "http://127.0.0.1:11434/api/chat");
  assert.equal(cuerpo.format, "json");
  assert.equal(cuerpo.think, false);
  assert.equal(cuerpo.keep_alive, "30m");
  assert.deepEqual(cuerpo.options, { temperature: 0, num_predict: 4000, num_ctx: 8192, num_gpu: 99 });

  const esquema = { type: "object" };
  await ia.inferir({ system: "s", max_tokens: 100, output_config: { format: { schema: esquema } },
    messages: [{ role: "user", content: "x".repeat(30000) }] });
  assert.deepEqual(pedidos[1].cuerpo.format, esquema, "un esquema propio no se reemplaza");
  assert.equal(pedidos[1].cuerpo.options.num_ctx, 16384, "un texto largo usa más contexto");
  assert.equal(pedidos[1].cuerpo.options.num_gpu, 99, "con más contexto también cabe entero en la tarjeta");

  await assert.rejects(ia.inferir({ system: "s", max_tokens: 100, messages: [{ role: "user", content: "x".repeat(60000) }] }),
    /demasiado largo/, "lo que no cabe se rechaza al instante para que responda Claude");
  assert.equal(pedidos.length, 2);

  const corte = new AbortController();
  await ia.conLimiteLocal(corte.signal, () => ia.inferir({ system: "s", max_tokens: 10, messages: [{ role: "user", content: "y" }] }));
  corte.abort();
  assert.equal(pedidos[2].signal.aborted, true, "la pasarela puede cortar a Ollama cuando Supabase ya no espera");
});

test("en la PC, si el contexto grande no cabe en la tarjeta, se reintenta repartiendo con el procesador", async () => {
  const pedidos = [];
  globalThis.Deno = { env: { get: (k) => ({ IA_LOCAL: "1" })[k] } };
  globalThis.fetch = async (url, init) => {
    const cuerpo = JSON.parse(init.body);
    pedidos.push({ ...cuerpo.options });
    if (cuerpo.options.num_gpu === 99) return new Response("cudaMalloc failed: out of memory", { status: 500 });
    return Response.json({ message: { content: '{"ok":true}' }, done_reason: "stop" });
  };
  const ia = await cargar("../supabase/functions/_shared/ollama.ts");
  const r = await ia.inferir({ system: "s", max_tokens: 100, messages: [{ role: "user", content: "x".repeat(30000) }] });
  assert.deepEqual(await r.json(), { content: [{ type: "text", text: '{"ok":true}' }], stop_reason: "end_turn" });
  assert.equal(pedidos.length, 2);
  assert.equal(pedidos[0].num_gpu, 99);
  assert.equal(pedidos[1].num_gpu, undefined, "el reintento deja que Ollama decida");
  assert.equal(pedidos[1].num_ctx, 16384);

  pedidos.length = 0;
  await assert.rejects(ia.inferir({ system: "s", max_tokens: 10, messages: [{ role: "user", content: "corto" }] }), /no pudo procesar/);
  assert.equal(pedidos.length, 1, "con el contexto normal no se reintenta: ya cabía");
});

test("en Supabase se usa Claude con la misma forma de respuesta que Ollama", async () => {
  const pedidos = [];
  globalThis.Deno = { env: { get: (k) => ({ ANTHROPIC_API_KEY: "clave-de-prueba" })[k] } };
  globalThis.fetch = async (url, init) => {
    pedidos.push({ url: String(url), cuerpo: JSON.parse(init.body) });
    return Response.json({
      content: [{ type: "thinking", thinking: "" }, { type: "text", text: '{"ok":' }, { type: "text", text: "true}" }],
      stop_reason: "end_turn",
    });
  };
  const ia = await cargar("../supabase/functions/_shared/ollama.ts");
  const esquema = { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"], additionalProperties: false };
  const r = await ia.inferir({
    system: "s", max_tokens: 100, contexto: 2048, output_config: { format: { schema: esquema } },
    messages: [{ role: "user", content: [{ type: "image", source: { data: "/9j/AA" } }] }],
  });
  const datos = await r.json();
  assert.deepEqual(datos, { content: [{ type: "text", text: '{"ok":true}' }], stop_reason: "end_turn" });
  const { url, cuerpo } = pedidos[0];
  assert.equal(url, "https://api.anthropic.com/v1/messages");
  assert.equal(cuerpo.model, "claude-sonnet-5");
  assert.equal(cuerpo.contexto, undefined, "contexto es solo de Ollama");
  assert.deepEqual(cuerpo.output_config, { format: { type: "json_schema", schema: esquema } });
  assert.deepEqual(cuerpo.messages[0].content[0].source, { type: "base64", media_type: "image/jpeg", data: "/9j/AA" });
});

// Carga el manejador de una función con dobles en lugar de sus importaciones.
async function cargarManejador(ruta, dobles) {
  const fuente = await readFile(new URL(ruta, import.meta.url), "utf8");
  globalThis.__dobles = dobles;
  const js = stripTypeScriptTypes(fuente).replace(/^import \{([^}]+)\} from "[^"]+";/gm, "const {$1} = globalThis.__dobles;");
  return import("data:text/javascript;base64," + Buffer.from(js + "\n// " + crypto.randomUUID()).toString("base64"));
}

test("el resumen ejecutivo recibe los totales ya contados y entiende también a la web anterior", async () => {
  const pedidos = [];
  const dobles = {
    autorizar: async () => null, corsHeaders: () => ({}), clienteUsuario: () => { throw new Error("no hace falta"); }, responderAgente: () => { throw new Error("no hace falta"); },
    inferir: async (entrada) => { pedidos.push(entrada); return Response.json({ content: [{ type: "text", text: '{"resumen":"Hay 3 casos."}' }], stop_reason: "end_turn" }); },
  };
  const { atender } = await cargarManejador("../supabase/functions/generar-resumen-casos/handler.ts", dobles);
  const pedir = (cuerpo) => atender(new Request("https://prueba.test/", { method: "POST", body: JSON.stringify(cuerpo) }));

  const datos = { total: 3, por_etapa: [{ etapa: "Concluida", casos: 3 }], pendientes_total: 0, por_accion: [], urgentes: [] };
  const r = await pedir({ fechaHoy: "2026-12-23", ...datos });
  assert.deepEqual(await r.json(), { resumen: "Hay 3 casos." });
  assert.match(pedidos[0].system, /YA CONTADOS/);
  assert.deepEqual(JSON.parse(pedidos[0].messages[0].content.split("Datos (JSON):\n")[1]), datos);

  await pedir({ fechaHoy: "2026-12-23", casos: [{ investigado: "E01", orden_sancion_generada: true }] });
  assert.match(pedidos[1].messages[0].content, /"casos":\[\{"investigado":"E01"/);
});

test("si la IA no está disponible, el asistente de la oficina lo dice en vez de fallar", async () => {
  const { responderAgente } = await cargarManejador("../supabase/functions/generar-resumen-casos/agentes.ts",
    { inferir: async () => new Response("saturado", { status: 529 }) });
  const r = await responderAgente({ agente: "jornada", pregunta: "¿Qué vence hoy?", hechos: [{ clave: "hoy", titulo: "Vencen hoy", cantidad: 2 }] }, {}, async () => true);
  assert.equal(r.status, 502);
  assert.match((await r.json()).error, /no está disponible/);
});
