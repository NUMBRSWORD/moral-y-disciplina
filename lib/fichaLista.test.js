import test from "node:test";
import assert from "node:assert/strict";
import { TONOS, contarTonos, filtrarCasos, ordenarPorUrgencia, textoConteo, tonoDe } from "./fichaLista.js";

// Personas inventadas, como manda la guía del repositorio.
const caso = (id, persona, fecha, codigo, tono, texto = "") => ({ id, persona, fecha, codigo, estado: { tono, texto } });
const LISTA = [
  caso("a", "S3 PRUEBA Ana", "18/12/2026", "L-12", "espera", "Plazo de descargo hasta el 21/12/2026"),
  caso("b", "S2 EJEMPLO Luis", "15/12/2026", "L-07", "alerta", "Falta generar la Imputación"),
  caso("c", "S1 MUESTRA Rosa", "10/12/2026", "", "espera", "Orden de Sanción por notificar"),
  caso("d", "SB DEMOSTRACIÓN Raúl", "02/11/2026", "L-12", "alerta", "Sin reincorporación registrada"),
];

test("primero lo urgente y, dentro de cada grupo, el orden en que llegó", () => {
  assert.deepEqual(ordenarPorUrgencia(LISTA).map((c) => c.id), ["b", "d", "a", "c"]);
  assert.deepEqual(LISTA.map((c) => c.id), ["a", "b", "c", "d"], "no cambia la lista original");
  assert.deepEqual(ordenarPorUrgencia([]), []);
});

test("cuenta los casos por estado; un tono desconocido cuenta como «en trámite»", () => {
  assert.deepEqual(contarTonos(LISTA), { alerta: 2, espera: 2, ok: 0 });
  assert.equal(tonoDe({ estado: { tono: "raro" } }), "espera");
  assert.equal(tonoDe({}), "espera");
  assert.equal(tonoDe({ estado: { tono: "toString" } }), "espera");
  assert.deepEqual(TONOS.map((t) => t.tono), ["alerta", "espera", "ok"]);
});

test("filtra por estado, por texto o por las dos cosas", () => {
  const ids = (filtro) => filtrarCasos(LISTA, filtro).map((c) => c.id);
  assert.deepEqual(ids({}), ["a", "b", "c", "d"]);
  assert.deepEqual(ids({ tono: "alerta" }), ["b", "d"]);
  assert.deepEqual(ids({ texto: "pru" }), ["a"]);
  assert.deepEqual(ids({ texto: "demostracion" }), ["d"], "sin tildes también encuentra");
  assert.deepEqual(ids({ texto: "raul demos" }), ["d"], "todas las palabras, en cualquier orden");
  assert.deepEqual(ids({ texto: "l-12" }), ["a", "d"]);
  assert.deepEqual(ids({ texto: "l-12", tono: "alerta" }), ["d"]);
  assert.deepEqual(ids({ texto: "imputacion" }), ["b"], "también busca en el estado");
  assert.deepEqual(ids({ texto: "nadie" }), []);
});

test("palabras al principio; números y fechas en cualquier parte", () => {
  const ids = (texto) => filtrarCasos(LISTA, { texto }).map((c) => c.id);
  assert.deepEqual(ids("eba"), [], "una palabra no se busca por el medio");
  assert.deepEqual(ids("12/2026"), ["a", "b", "c"]);
  assert.deepEqual(ids("18/12"), ["a"]);
  assert.deepEqual(ids("11/2026"), ["d"]);
  assert.deepEqual(ids("  "), ["a", "b", "c", "d"], "solo espacios es no buscar nada");
});

test("el conteo solo aparece cuando hay filtro", () => {
  assert.equal(textoConteo(4, 4), "");
  assert.equal(textoConteo(1, 4), "1 de 4 casos");
  assert.equal(textoConteo(0, 1), "0 de 1 caso");
});
