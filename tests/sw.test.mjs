// El service worker real, con un navegador simulado (sin red).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const raiz = new URL("../", import.meta.url);
const fuente = await readFile(new URL("sw.js", raiz), "utf8");
const INICIO = "https://ejemplo.github.io/moral-y-disciplina/";

function trabajador(ventanas = []) {
  const oyentes = {}, abiertas = [], guardadas = [];
  const clients = { claim() {}, matchAll: async () => ventanas, openWindow: async (url) => { abiertas.push(url); } };
  vm.runInContext(fuente, vm.createContext({
    self: { addEventListener: (tipo, fn) => { oyentes[tipo] = fn; }, skipWaiting() {}, clients,
      location: new URL(INICIO), registration: { scope: INICIO } },
    caches: { open: async () => ({ put: async (peticion) => { guardadas.push(peticion.url); } }), match: async () => undefined },
    fetch: async () => { const r = { ok: true, clone: () => r }; return r; },
    URL, Request, Response, Promise,
  }));
  return { oyentes, abiertas, guardadas };
}
const ventana = (url) => ({ url, mensajes: [], alFrente: 0, postMessage(m) { this.mensajes.push({ ...m }); }, async focus() { this.alFrente++; } });
async function tocarAviso(sw, url) {
  let espera;
  sw.oyentes.notificationclick({ notification: { close() {}, data: { url } }, waitUntil: (p) => { espera = p; } });
  await espera;
}
async function pedir(sw, url, extra = {}) {
  let respuesta;
  sw.oyentes.fetch({ request: { method: "GET", url, mode: "no-cors", ...extra }, respondWith: (p) => { respuesta = p; } });
  await respuesta;
  await new Promise((r) => setTimeout(r));
  return respuesta !== undefined;
}

test("los textos se leen bien: sin caracteres rotos", () => {
  assert.ok(!fuente.startsWith("\uFEFF"));
  assert.doesNotMatch(fuente, /Ã|Â/);
  assert.match(fuente, /"Sin conexión"/);
});

test("todo lo que guarda al instalarse existe", () => {
  const rutas = [...fuente.match(/APP_SHELL = \[([\s\S]*?)\]/)[1].matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]);
  assert.ok(rutas.includes("app.js"));
  for (const ruta of rutas.filter(Boolean)) assert.ok(existsSync(new URL(ruta, raiz)), ruta);
});

test("los dibujos del aviso y de la aplicación instalada existen y están en PNG donde hace falta", async () => {
  const manifiesto = JSON.parse(await readFile(new URL("manifest.webmanifest", raiz), "utf8"));
  const html = await readFile(new URL("index.html", raiz), "utf8");
  const delAviso = [...fuente.matchAll(/(?:icon|badge): "([^"]+)"/g)].map((m) => m[1]);
  const iphone = html.match(/rel="apple-touch-icon" href="([^"]+)"/)[1];
  assert.equal(delAviso.length, 2);
  for (const ruta of [...delAviso, iphone]) assert.match(ruta, /\.png$/);
  for (const ruta of [...delAviso, iphone, ...manifiesto.icons.map((i) => i.src)]) assert.ok(existsSync(new URL(ruta, raiz)), ruta);
});

test("tocar un aviso con la página abierta la pasa al frente y le dice qué abrir, sin recargarla", async () => {
  const pagina = ventana(`${INICIO}#agenda`), otroSitio = ventana("https://ejemplo.github.io/otra-pagina/");
  const sw = trabajador([otroSitio, pagina]);
  await tocarAviso(sw, `${INICIO}#caso-1`);
  assert.deepEqual([pagina.mensajes, pagina.alFrente, otroSitio.alFrente, sw.abiertas.length], [[{ abrir: "#caso-1" }], 1, 0, 0]);
});

test("sin la página abierta, la abre; una dirección ajena lleva al inicio", async () => {
  const sw = trabajador([ventana("https://ejemplo.github.io/otra-pagina/")]);
  await tocarAviso(sw, `${INICIO}#caso-1`);
  await tocarAviso(sw, "https://otro.example/");
  await tocarAviso(sw, undefined);
  assert.deepEqual(sw.abiertas, [`${INICIO}#caso-1`, INICIO, INICIO]);
});

test("guarda copia de la página y sus archivos, no del instalador ni de una dirección con datos", async () => {
  const sw = trabajador();
  assert.ok(await pedir(sw, `${INICIO}app.js`));
  assert.ok(await pedir(sw, INICIO, { mode: "navigate" }));
  assert.ok(await pedir(sw, `${INICIO}?code=abc`, { mode: "navigate" }));
  assert.ok(!(await pedir(sw, `${INICIO}descargas/faltos.apk`)));
  assert.ok(!(await pedir(sw, "https://otro.example/datos")));
  assert.ok(!(await pedir(sw, `${INICIO}app.js`, { method: "POST" })));
  assert.deepEqual(sw.guardadas, [`${INICIO}app.js`, INICIO]);
});
