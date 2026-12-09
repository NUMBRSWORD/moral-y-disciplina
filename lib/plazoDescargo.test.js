import { test } from "node:test";
import assert from "node:assert/strict";
import { textoComputoPlazo } from "./plazoDescargo.js";

// Personas y casos inventados: el repositorio es público.
const notificadaMartes = { imputacion_generada_at: "2026-12-01T12:00:00Z" };

test("dice el día en que venció el plazo", () => {
  const texto = textoComputoPlazo(notificadaMartes);
  assert.match(texto, /notificada el 01\/12\/2026/u);
  assert.match(texto, /venció el 02\/12\/2026/u);
});

test("un descargo presentado el día del vencimiento está dentro del plazo", () => {
  const texto = textoComputoPlazo({ ...notificadaMartes, fecha_descargo: "2026-12-02" });
  assert.match(texto, /DENTRO DEL PLAZO/u);
  assert.doesNotMatch(texto, /FUERA/u);
});

test("un día tarde se dice tarde, con los días contados", () => {
  const texto = textoComputoPlazo({ ...notificadaMartes, fecha_descargo: "2026-12-03" });
  assert.match(texto, /FUERA DEL PLAZO, 1 día después del vencimiento/u);
});

test("varios días tarde se dicen en plural", () => {
  const texto = textoComputoPlazo({ ...notificadaMartes, fecha_descargo: "2026-12-07" });
  assert.match(texto, /FUERA DEL PLAZO, 5 días después del vencimiento/u);
});

test("el plazo salta el fin de semana", () => {
  // Notificada un viernes: el día siguiente hábil es el lunes.
  const texto = textoComputoPlazo({ imputacion_generada_at: "2026-12-04T12:00:00Z" });
  assert.match(texto, /venció el 07\/12\/2026/u);
});

test("sin descargo lo dice, y sin fecha de notificación no afirma nada", () => {
  assert.match(textoComputoPlazo(notificadaMartes), /No consta descargo presentado/u);
  assert.equal(textoComputoPlazo({}), null);
  assert.equal(textoComputoPlazo(null), null);
});
