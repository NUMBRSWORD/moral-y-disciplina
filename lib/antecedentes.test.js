import test from "node:test";
import assert from "node:assert/strict";
import { antecedentesDelInvestigado } from "./antecedentes.js";

// Personas inventadas.
const actual = { id: "c", investigado_cip: "30000001", apellidos: "VEGA RIOS", nombres: "LUIS", fecha_falta: "2026-12-01" };

test("cuenta solo casos anteriores de la misma persona con sanción impuesta", () => {
  const notas = [
    actual,
    { id: "a", investigado_cip: "30000001", fecha_falta: "2026-08-10", codigo_infraccion: "l21", orden_sancion_generada_at: "2026-08-20T12:00:00Z", sancion_tipo: "dias", sancion_dias: 2 },
    { id: "b", investigado_cip: "30000001", fecha_falta: "2026-10-03", codigo_infraccion: "L24" }, // en trámite: no cuenta
    { id: "d", investigado_cip: "30000001", fecha_falta: "2026-12-05", orden_sancion_generada_at: "2026-12-10T12:00:00Z" }, // posterior
    { id: "e", investigado_cip: "30000002", fecha_falta: "2026-07-01", orden_sancion_generada_at: "2026-07-09T12:00:00Z" }, // otra persona
    { id: "f", investigado_cip: "30000001", fecha_falta: "2026-06-01", codigo_infraccion: "L21", archivo_leve_generada_at: "2026-06-09T12:00:00Z" }, // archivado
  ];
  assert.deepEqual(antecedentesDelInvestigado(actual, notas), [
    { fecha_falta: "2026-08-10", codigo_infraccion: "L21", sancion: "2 día(s) de sanción simple" },
  ]);
});

test("sin CIP en alguna de las dos notas, compara por apellidos y nombres", () => {
  const previa = { id: "g", apellidos: "Vega Ríos", nombres: "Luis", fecha_falta: "2026-05-01", codigo_infraccion: "L21",
    orden_sancion_generada_at: "2026-05-09T12:00:00Z", sancion_tipo: "amonestacion" };
  assert.equal(antecedentesDelInvestigado(actual, [previa])[0].sancion, "amonestación");
  assert.deepEqual(antecedentesDelInvestigado(actual, [{ ...previa, nombres: "Pedro" }]), []);
});

test("sin fecha de falta no hay con qué comparar", () => {
  assert.deepEqual(antecedentesDelInvestigado({ id: "x" }, [actual]), []);
});
