import test from "node:test";
import assert from "node:assert/strict";
import { plazosPorVencer, porInstructor, reporteMensual, tiemposPromedio } from "./estadisticas.js";

// Personas inventadas.
const notas = [
  { id: "1", oficial_constato: "TNTE QUINTERO", fecha_falta: "2026-12-01", codigo_infraccion: "l21", imputacion_generada_at: "2026-12-03T12:00:00Z", orden_sancion_generada_at: "2026-12-07T15:00:00Z", orden_notificada_at: "2026-12-10T12:00:00Z", sancion_tipo: "dias", sancion_dias: 2 },
  { id: "2", oficial_constato: "TNTE QUINTERO", fecha_falta: "2026-12-05", codigo_infraccion: "L24", imputacion_generada_at: "2026-12-15T12:00:00Z" },
  { id: "3", oficial_constato: "ALF. RUIZ", fecha_falta: "2026-11-20", codigo_infraccion: "L21", archivo_leve_generada_at: "2026-12-02T15:00:00Z", archivo_leve_notificada_at: "2026-12-04T12:00:00Z" },
];

test("por instructor: total, abiertos y concluidos", () => {
  assert.deepEqual(porInstructor(notas), [
    { instructor: "TNTE QUINTERO", total: 2, abiertos: 1, concluidos: 1 },
    { instructor: "ALF. RUIZ", total: 1, abiertos: 0, concluidos: 1 },
  ]);
});

test("plazos por vencer: descargo y apelación dentro de 3 días hábiles", () => {
  const lista = plazosPorVencer(notas, { hoy: "2026-12-15" });
  assert.deepEqual(lista.map((p) => [p.nota.id, p.tipo, p.vence]), [
    ["1", "Apelación de la Orden", "2026-12-15"],
    ["2", "Descargo", "2026-12-16"],
  ]);
});

test("tiempos promedio en días", () => {
  const t = tiemposPromedio(notas);
  assert.deepEqual(t[0], { etiqueta: "De la falta a la notificación de la Imputación", casos: 2, dias: 6 });
  assert.equal(t[2].dias, 11.5); // falta → cierre: 9 y 14 días
});

test("reporte mensual de diciembre", () => {
  const r = reporteMensual(notas, "2026-12", () => "X", "2026-12-15");
  const v = Object.fromEntries(r.resumen);
  assert.equal(v["Faltas registradas en el mes"], 2);
  assert.equal(v["Órdenes de Sanción generadas en el mes"], 1);
  assert.equal(v["Resoluciones de Archivo generadas en el mes"], 1);
  assert.equal(v["Casos cerrados (notificados) en el mes"], 2);
  assert.deepEqual(r.porCodigo, [["L21", 1], ["L24", 1]]);
  assert.deepEqual(r.sanciones, [["2 día(s) de sanción simple", 1]]);
});
