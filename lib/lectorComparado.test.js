// La revisión del descargo se para a pedir que se compruebe la transcripción, y
// esa espera dejó un caso real sin resumen y sin Orden de Sanción: el cartel
// seguía diciendo "Comparando la página 1 de N...", la hoja escaneada abierta
// tapaba el botón de confirmar, y preguntaba hoja por hoja. Estas pruebas fijan
// que la espera se anuncie, que el botón quede al alcance, y que el acuerdo de
// no detenerse cubra solo lo que no depende del contenido de la hoja.
import test from "node:test";
import assert from "node:assert/strict";
import { confirmarDescargo, recorrerDocumento } from "./lectorComparado.js";

// Lo mínimo de navegador que usa el archivo: crear nodos, colgarlos y quitarlos.
function nodo(tipo) {
  const el = {
    tipo, hijos: [], padre: null, style: {}, dataset: {},
    append(...nuevos) { for (const h of nuevos) { h.padre = el; el.hijos.push(h); } },
    remove() { if (el.padre) el.padre.hijos = el.padre.hijos.filter((h) => h !== el); el.padre = null; },
    scrollIntoView() { el.alaVista = true; },
    getContext: () => ({ drawImage() {}, fillRect() {} }),
    toDataURL: () => "data:image/jpeg;base64,DEPRUEBA",
  };
  return el;
}
globalThis.document = { createElement: nodo };

const buscar = (el, cumple) => (cumple(el) ? el : el.hijos.map((h) => buscar(h, cumple)).find(Boolean));
const boton = (el, etiqueta) => buscar(el, (n) => n.tipo === "button" && n.textContent === etiqueta);
const CONFIRMAR = "Confirmar lectura de esta página";
// Hoja escaneada de un descargo de 3 páginas leída solo por el modelo con visión:
// es lo que llega cuando contesta la nube y no la PC de la oficina con Tesseract.
const hoja = (numero = 1, extra = {}) => ({
  numero, paginas: 3, glm: "Lo leído de la página " + numero, optico: "", lineas: [],
  canvas: nodo("canvas"), ...extra,
});

test("sin segunda lectura la revisión se detiene, lo avisa y deja el botón a la vista", async () => {
  const panel = nodo("div");
  const avisos = [];
  const espera = confirmarDescargo(hoja(1), panel, { avisar: (m) => avisos.push(m), acuerdo: { todas: false } });
  let terminada = false;
  espera.then(() => { terminada = true; }, () => { terminada = true; });
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(terminada, false, "no puede seguir sola: está esperando al funcionario");
  assert.match(avisos.at(-1) || "", /detenida/i, "el aviso tiene que decir que está esperando");
  const bloque = panel.hijos[0];
  assert.ok(bloque, "el panel debe mostrar el bloque de confirmación");
  assert.equal(bloque.alaVista, true, "el bloque debe traerse a la vista");
  assert.ok(boton(bloque, CONFIRMAR), "debe haber un botón para confirmar");
  const original = buscar(bloque, (n) => n.tipo === "details" && n.hijos[0]?.textContent === "Ver página original");
  assert.notEqual(original.open, true, "la hoja escaneada no debe abrirse sola y empujar el botón fuera de pantalla");

  boton(bloque, "Cancelar lectura").onclick();
  await assert.rejects(espera, /cancelada/i);
  assert.equal(panel.hijos.length, 0, "al cancelar se retira el bloque");
});

test("al confirmar entrega el texto que quedó en el editor", async () => {
  const panel = nodo("div");
  const espera = confirmarDescargo(hoja(1), panel, {});
  const bloque = panel.hijos[0];
  buscar(bloque, (n) => n.tipo === "textarea").value = "  Niega haber llegado tarde.  ";
  boton(bloque, CONFIRMAR).onclick();
  assert.equal(await espera, "Niega haber llegado tarde.");
  assert.equal(panel.hijos.length, 0, "el bloque se retira al confirmar");
});

test("la casilla evita repetir la misma pregunta en cada hoja del documento", async () => {
  const panel = nodo("div");
  const acuerdo = { todas: false };
  const primera = confirmarDescargo(hoja(1), panel, { acuerdo });
  const casilla = buscar(panel.hijos[0], (n) => n.tipo === "input");
  assert.ok(casilla, "con hojas por delante debe ofrecer no volver a detenerse");
  casilla.checked = true;
  boton(panel.hijos[0], CONFIRMAR).onclick();
  await primera;

  assert.equal(acuerdo.todas, true);
  assert.equal(await confirmarDescargo(hoja(2), panel, { acuerdo }), "Lo leído de la página 2");
  assert.equal(panel.hijos.length, 0, "ya no vuelve a preguntar por las hojas siguientes");
});

test("si no se marca la casilla, cada hoja se sigue confirmando", async () => {
  const panel = nodo("div");
  const acuerdo = { todas: false };
  const primera = confirmarDescargo(hoja(1), panel, { acuerdo });
  boton(panel.hijos[0], CONFIRMAR).onclick();
  await primera;

  assert.equal(acuerdo.todas, false);
  confirmarDescargo(hoja(2), panel, { acuerdo });
  assert.equal(panel.hijos.length, 1, "la hoja siguiente vuelve a pedir confirmación");
});

test("en la última hoja no se ofrece saltar lo que viene", () => {
  const panel = nodo("div");
  confirmarDescargo(hoja(3), panel, { acuerdo: { todas: false } });
  assert.equal(buscar(panel.hijos[0], (n) => n.tipo === "input"), undefined);
});

test("una diferencia real entre las dos lecturas se revisa aunque ya haya acuerdo", () => {
  const panel = nodo("div");
  confirmarDescargo(hoja(2, { glm: "Hoja de trámite 00190753", optico: "Hoja de trámite 00190758" }),
    panel, { acuerdo: { todas: true } });
  assert.equal(panel.hijos.length, 1, "el acuerdo solo cubre la falta de segundo lector");
  assert.match(buscar(panel.hijos[0], (n) => n.tipo === "p").textContent, /cifras/);
});

test("una hoja con texto propio del PDF no pasa por el cotejo", async () => {
  const panel = nodo("div");
  assert.equal(await confirmarDescargo({ numero: 1, paginas: 1, digital: "Texto del PDF" }, panel, {}), "Texto del PDF");
  assert.equal(panel.hijos.length, 0);
});

test("cada hoja llega sabiendo cuántas tiene el documento, y el PDF con texto no gasta IA", async () => {
  const hojaPdf = {
    getTextContent: async () => ({ items: [{ str: "Un párrafo con texto suficiente de la hoja", hasEOL: true }] }),
    cleanup() {},
  };
  const pdfjs = { getDocument: () => ({ promise: Promise.resolve({
    numPages: 3, getPage: async () => hojaPdf, destroy: async () => {},
  }) }) };
  const archivo = { name: "descargo.pdf", type: "application/pdf", arrayBuffer: async () => new ArrayBuffer(0) };
  const vistas = [];
  await recorrerDocumento(archivo, "descargo.pdf", {
    pdfjs, invocar: () => { throw new Error("no debía llamar a la IA"); },
    recibir: (p) => vistas.push(p), vigente: () => true, estado: () => {}, revisarTexto: () => false,
  });
  assert.deepEqual(vistas.map((p) => p.numero), [1, 2, 3]);
  assert.deepEqual(vistas.map((p) => p.paginas), [3, 3, 3]);

  const leidas = [];
  const txt = { name: "descargo.txt", type: "text/plain", text: async () => "Mi descargo" };
  await recorrerDocumento(txt, "descargo.txt", {
    pdfjs, invocar: () => {}, recibir: (p) => leidas.push(p), vigente: () => true,
    estado: () => {}, revisarTexto: () => false,
  });
  assert.deepEqual(leidas, [{ numero: 1, digital: "Mi descargo", paginas: 1 }]);
});
