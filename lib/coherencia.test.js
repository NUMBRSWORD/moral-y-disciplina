import test from "node:test";
import assert from "node:assert/strict";
import { revisarCaso, revisarDocumento, formasDeFecha, codigosEnTexto } from "./coherencia.js";

// Persona inventada para las pruebas.
const nota = { apellidos: "Pérez Rojas", nombres: "Juan", investigado_cip: "31234567", investigado_dni: "40123456", codigo_infraccion: "L21", fecha_falta: "2026-03-05" };

test("todo coincide", () => {
  const t = "El S3 PNP PEREZ ROJAS Juan, CIP N° 31234567, DNI 40123456, el 05/03/2026 incurrió en la infracción código L-21.";
  assert.ok(revisarDocumento(nota, t).every((r) => r.estado === "ok"));
});

test("marca CIP, código y fecha distintos", () => {
  const t = "PEREZ ROJAS Juan, CIP: 31234576, infracción L24, hecho del 6 de marzo de 2026.";
  const r = Object.fromEntries(revisarDocumento(nota, t).map((x) => [x.campo, x.estado]));
  assert.deepEqual(r, { Nombre: "ok", CIP: "distinto", "Código": "distinto", "Fecha del hecho": "no_aparece" });
});

test("nombre ausente y resumen", () => {
  const res = revisarCaso(nota, [{ tipo: "descargo", texto: "Yo, GOMEZ, el 5 de marzo de 2026..." }, { tipo: "nota", texto: "" }]);
  assert.equal(res.porDocumento.length, 1);
  assert.equal(res.problemas, 1);
  assert.equal(res.distintos, 0);
});

test("formas de fecha y códigos", () => {
  assert.ok(formasDeFecha("2026-03-05").includes("5 de marzo de 2026"));
  assert.deepEqual(codigosEnTexto("Código de infracción: G 12. Otro L5 suelto."), ["G12"]);
});
