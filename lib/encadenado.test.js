import test from "node:test";
import assert from "node:assert/strict";
import { pasoTrasDescargo, pasoAlAbrirConDescargo, resumenDescargoInsuficiente,
  NO_PEDIDO, SIN_ARCHIVO, YA_HAY_RESUMEN, LISTO_PARA_LEER } from "./encadenado.js";

test("con escaneo y sin resumen se lee solo, y el borrador entra sin preguntar", () => {
  const paso = pasoTrasDescargo({ archivo: true });
  assert.equal(paso.leer, true);
  assert.equal(paso.motivo, LISTO_PARA_LEER);
  assert.equal(paso.aplicarSinPreguntar, true);
});

test("si el oficial ya escribió el análisis, se lee pero se le pregunta antes de pisarlo", () => {
  const paso = pasoTrasDescargo({ archivo: true, analisis: "Lo valoré a mano el lunes." });
  assert.equal(paso.leer, true);
  assert.equal(paso.aplicarSinPreguntar, false);
});

test("con un resumen de verdad ya escrito no se vuelve a leer", () => {
  const paso = pasoTrasDescargo({ archivo: true, resumen: "Alega que estaba de franco y adjunta la papeleta." });
  assert.equal(paso.leer, false);
  assert.equal(paso.motivo, YA_HAY_RESUMEN);
});

test("la frase de relleno no cuenta como resumen: se lee igual", () => {
  const paso = pasoTrasDescargo({ archivo: true, resumen: "El descargo presentado debe ser valorado junto con el archivo original." });
  assert.equal(paso.leer, true);
});

test("sin escaneo no se gasta IA: el resumen lo escribe el oficial", () => {
  assert.deepEqual(pasoTrasDescargo({ archivo: false }), { leer: false, motivo: SIN_ARCHIVO });
});

test("si el oficial desmarca la casilla, no se encadena nada", () => {
  assert.deepEqual(pasoTrasDescargo({ pedido: false, archivo: true }), { leer: false, motivo: NO_PEDIDO });
});

test("resumenDescargoInsuficiente distingue el relleno del resumen real", () => {
  assert.equal(resumenDescargoInsuficiente(""), true);
  assert.equal(resumenDescargoInsuficiente("   \n  "), true);
  assert.equal(resumenDescargoInsuficiente("El descargo presentado debe ser valorado junto con el archivo original"), true);
  assert.equal(resumenDescargoInsuficiente("Niega la falta y ofrece dos testigos."), false);
});

test("al abrir un caso con descargo subido por Telegram y todo en blanco, la IA arranca sola", () => {
  const paso = pasoAlAbrirConDescargo({ archivo: true });
  assert.equal(paso.leer, true);
  assert.equal(paso.aplicarSinPreguntar, true);
});

test("al abrir, no arranca si hay algo que se pueda pisar o ya decidido", () => {
  const base = { archivo: true };
  assert.equal(pasoAlAbrirConDescargo({ ...base, orden: true }).leer, false);
  assert.equal(pasoAlAbrirConDescargo({ ...base, resumen: "Niega la falta y ofrece dos testigos." }).leer, false);
  assert.equal(pasoAlAbrirConDescargo({ ...base, analisis: "Lo valoré a mano." }).leer, false);
  assert.equal(pasoAlAbrirConDescargo({ ...base, borradorLocal: true }).leer, false);
  assert.equal(pasoAlAbrirConDescargo({ ...base, yaIntentado: true }).leer, false);
  assert.equal(pasoAlAbrirConDescargo({ ...base, sinIA: true }).leer, false);
  assert.equal(pasoAlAbrirConDescargo({ archivo: false }).leer, false);
});