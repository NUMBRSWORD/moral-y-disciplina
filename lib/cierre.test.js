import test from "node:test";
import assert from "node:assert/strict";
import { archivoPorNotificar, fechaLimiteApelacion, estadoApelacion } from "./cierre.js";

test("la Resolución de Archivo queda por notificar hasta registrar el cargo", () => {
  assert.equal(archivoPorNotificar({ archivo_leve_generada_at: "2026-11-28T18:00:00Z" }), true);
  assert.equal(archivoPorNotificar({ archivo_leve_generada_at: "2026-11-28T18:00:00Z", archivo_leve_notificada_at: "2026-11-30T12:00:00Z" }), false);
  assert.equal(archivoPorNotificar({ orden_sancion_generada_at: "2026-11-28T18:00:00Z" }), false);
});

test("el plazo para apelar son 3 días hábiles desde el día siguiente hábil de notificada la Orden", () => {
  // Jueves 10/12/2026 → viernes 11, lunes 14, martes 15.
  assert.equal(fechaLimiteApelacion({ orden_notificada_at: "2026-12-10T12:00:00Z" }), "2026-12-15");
  // Viernes 04/12/2026: el 8 (Inmaculada Concepción) y el 9 (Batalla de Ayacucho) son feriados.
  assert.equal(fechaLimiteApelacion({ orden_notificada_at: "2026-12-04T12:00:00Z" }), "2026-12-11");
  // Miércoles 23/12/2026: el 25 es Navidad.
  assert.equal(fechaLimiteApelacion({ orden_notificada_at: "2026-12-23T12:00:00Z" }), "2026-12-29");
  // Sin Orden notificada no hay plazo.
  assert.equal(fechaLimiteApelacion({ orden_sancion_generada_at: "2026-12-10T12:00:00Z" }), null);
  // El plazo es solo para la Orden: un archivo notificado no tiene plazo.
  assert.equal(fechaLimiteApelacion({ archivo_leve_notificada_at: "2026-12-10T12:00:00Z" }), null);
});

test("vigente, firme o apelada", () => {
  const nota = { orden_notificada_at: "2026-12-10T12:00:00Z" };
  assert.equal(estadoApelacion(nota, { hoy: "2026-12-15" }).estado, "vigente");
  assert.equal(estadoApelacion(nota, { hoy: "2026-12-16" }).estado, "firme");
  const aTiempo = estadoApelacion(nota, { hoy: "2026-12-20", apelacion: { presentada_at: "2026-12-14T15:00:00Z" } });
  assert.deepEqual(aTiempo, { estado: "apelada", limite: "2026-12-15", fueraDePlazo: false });
  const tarde = estadoApelacion(nota, { hoy: "2026-12-20", apelacion: { presentada_at: "2026-12-17T15:00:00Z" } });
  assert.equal(tarde.fueraDePlazo, true);
  assert.equal(estadoApelacion({}, { hoy: "2026-12-16" }), null);
});
