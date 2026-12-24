// node --test lib/filtroExpedientes.test.js — personas inventadas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { contarEtapas, describirFiltro, filtrarExpedientes, textoBuscableExpediente } from "./filtroExpedientes.js";

const HOY = "2026-12-10";
const base = { grado: "S3", oficial_constato: "MAY PRUEBA OFICIAL", codigo_infraccion: "L24" };
const notas = [
  { ...base, id: "a", apellidos: "DEMOSTRACIÓN UNO", nombres: "Ana", investigado_cip: "90000001", numero_nota_falta: "202612000001", fecha_reincorporacion: null },
  { ...base, id: "b", apellidos: "EJEMPLO DOS", nombres: "Luis", investigado_cip: "90000002", numero_nota_falta: "202612000002",
    fecha_reincorporacion: "2026-12-03", imputacion_generada_at: null, codigo_infraccion: "L21" },
  // Imputación firmada el 01/12: el plazo venció el 02/12, sin descargo ni orden.
  { ...base, id: "c", apellidos: "MUESTRA TRES", nombres: "Rosa", investigado_cip: "90000003", numero_nota_falta: "202612000003",
    numero_nota_reincorporacion: "202612000099", fecha_reincorporacion: "2026-11-30", imputacion_generada_at: "2026-12-01T15:00:00Z" },
  // Igual, pero con descargo: ya no cuenta como plazo vencido.
  { ...base, id: "d", apellidos: "MUESTRA CUATRO", nombres: "Iván", investigado_cip: "90000004", numero_nota_falta: "202612000004",
    fecha_reincorporacion: "2026-11-30", imputacion_generada_at: "2026-12-01T15:00:00Z", fecha_descargo: "2026-12-02" },
];
const ids = (lista) => lista.map((n) => n.id);

test("contadores: las mismas tres reglas de «Prioridades de hoy»", () => {
  assert.deepEqual(contarEtapas(notas, HOY), { sin_reincorporacion: 1, por_notificar: 1, plazo_vencido: 1 });
  // El día del límite el plazo todavía no está vencido.
  assert.equal(contarEtapas(notas, "2026-12-02").plazo_vencido, 0);
  assert.deepEqual(contarEtapas([], HOY), { sin_reincorporacion: 0, por_notificar: 0, plazo_vencido: 0 });
});

test("una grave o muy grave no espera imputación: no cuenta como «por notificar»", () => {
  const cerrada = { ...notas[1] };
  for (const codigo of ["G39", "MG32", " g 39"]) assert.equal(contarEtapas([{ ...cerrada, codigo_infraccion: codigo }], HOY).por_notificar, 0, codigo);
  for (const codigo of ["L21", "", null]) assert.equal(contarEtapas([{ ...cerrada, codigo_infraccion: codigo }], HOY).por_notificar, 1, String(codigo));
});

test("filtro por etapa", () => {
  assert.deepEqual(ids(filtrarExpedientes(notas, { etapa: "sin_reincorporacion" }, HOY)), ["a"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { etapa: "por_notificar" }, HOY)), ["b"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { etapa: "plazo_vencido" }, HOY)), ["c"]);
  // Una etapa desconocida no filtra nada.
  assert.deepEqual(ids(filtrarExpedientes(notas, { etapa: "otra" }, HOY)), ["a", "b", "c", "d"]);
});

test("filtro por texto: sin tildes ni mayúsculas, en nombre, CIP, notas, código y oficial", () => {
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "demostracion" }, HOY)), ["a"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "ivan muestra" }, HOY)), ["d"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "90000002" }, HOY)), ["b"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "l21" }, HOY)), ["b"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "202612000099" }, HOY)), ["c"]);
  assert.equal(filtrarExpedientes(notas, { texto: "prueba oficial" }, HOY).length, 4);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "nadie así" }, HOY)), []);
  assert.equal(filtrarExpedientes(notas, { texto: "   " }, HOY).length, 4);
});

test("el N.º de nota se encuentra aunque se escriba con «N.º» o en trozos", () => {
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "N.º 202612000003" }, HOY)), ["c"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "Nº2026 1200 0003" }, HOY)), ["c"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "000003" }, HOY)), ["c"]);
  // Los trozos se buscan dentro de un mismo número, no uniendo el final del CIP
  // (…0001) con el principio de la nota (2026…).
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "0012 026" }, HOY)), []);
});

test("las palabras buscan por el principio; un número corto no encuentra todo", () => {
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "dem" }, HOY)), ["a"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "mues cua" }, HOY)), ["d"]);
  // «STRACION» está dentro de DEMOSTRACIÓN, pero no al principio de ninguna palabra.
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "stracion" }, HOY)), []);
  // El «1» está dentro de todos los N.º de nota: solo cuenta al principio de una palabra.
  const conNumero = [...notas, { ...base, id: "e", apellidos: "PRUEBA", nombres: "Persona 1", numero_nota_falta: "202612000005" }];
  assert.deepEqual(ids(filtrarExpedientes(conNumero, { texto: "persona 1" }, HOY)), ["e"]);
  // Las últimas cifras de una nota sí la encuentran.
  assert.deepEqual(ids(filtrarExpedientes(conNumero, { texto: "0005" }, HOY)), ["e"]);
});

test("texto y etapa a la vez", () => {
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "muestra", etapa: "plazo_vencido" }, HOY)), ["c"]);
  assert.deepEqual(ids(filtrarExpedientes(notas, { texto: "ejemplo", etapa: "plazo_vencido" }, HOY)), []);
});

test("textoBuscable no incluye «null» ni «undefined»", () => {
  const t = textoBuscableExpediente({ apellidos: "PRUEBA", nombres: null, numero_nota_falta: undefined });
  assert.equal(t, "PRUEBA");
});

test("describirFiltro: una línea clara, vacía si no hay filtro", () => {
  assert.equal(describirFiltro({}, 4, 4), "");
  assert.equal(describirFiltro({ etapa: "plazo_vencido" }, 1, 4), "Mostrando 1 de 4 expedientes pendientes: plazo vencido");
  assert.equal(describirFiltro({ texto: " muestra ", etapa: "plazo_vencido" }, 1, 4),
    "Mostrando 1 de 4 expedientes pendientes: plazo vencido · «muestra»");
  assert.equal(describirFiltro({ texto: "x" }, 0, 1), "Mostrando 0 de 1 expediente pendiente: «x»");
});
