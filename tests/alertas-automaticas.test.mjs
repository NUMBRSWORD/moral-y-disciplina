// Alertas de la mañana en el navegador: qué caso avisa, cuándo y cuántos avisos llegan.
import test from "node:test";
import assert from "node:assert/strict";
import { alertaDeNota, avisosDelDia, claveAlerta } from "../supabase/functions/alertas-automaticas/logica.mjs";

const caso = (id, campos) => ({ id, oficial_constato_cip: "123456", codigo_infraccion: "L21", fecha_reincorporacion: "2026-12-01", ...campos });
const tipo = (campos, hoy) => alertaDeNota(caso("a", campos), hoy)?.tipo ?? null;

test("cada etapa pide lo suyo y lo cerrado no molesta", () => {
  const hoy = "2026-12-16";
  assert.equal(tipo({}, hoy), "imputacion_pendiente");
  assert.equal(tipo({ codigo_infraccion: "G39" }, hoy), null, "las graves no llevan Imputación");
  assert.equal(tipo({ fecha_reincorporacion: null }, hoy), null);
  assert.equal(tipo({ fecha_descargo: "2026-12-10" }, hoy), "analisis_orden_pendiente");
  assert.equal(tipo({ fecha_descargo: "2026-12-10", orden_sancion_generada_at: "x" }, hoy), "cargo_orden_pendiente");
  assert.equal(tipo({ orden_sancion_generada_at: "x", orden_notificada_at: "x" }, hoy), null);
  // Archivado con descargo: antes seguía pidiendo «generar la Orden» todos los días.
  assert.equal(tipo({ fecha_descargo: "2026-12-10", archivo_leve_generada_at: "x" }, hoy), "archivo_por_notificar");
  assert.equal(tipo({ fecha_descargo: "2026-12-10", archivo_leve_generada_at: "x", archivo_leve_notificada_at: "x" }, hoy), null);
  assert.equal(alertaDeNota({ ...caso("a", {}), oficial_constato_cip: null }, hoy), null);
});

test("el plazo del descargo se cuenta con la fecha de Lima y avisa la víspera, el día y después", () => {
  // Firmada el martes 15/12/2026 a las 20:30 de Lima (ya es 16 en UTC): vence el miércoles 16.
  const firmada = { imputacion_generada_at: "2026-12-16T01:30:00Z" };
  assert.equal(tipo(firmada, "2026-12-15"), "plazo_descargo_vence");
  assert.equal(tipo(firmada, "2026-12-16"), "plazo_descargo_vence_hoy");
  assert.equal(tipo(firmada, "2026-12-17"), "plazo_descargo_vencido");
});

test("un solo aviso por oficial con lo pendiente, y aparte cada plazo por vencer", () => {
  const hoy = "2026-12-16";
  const notas = [
    caso("a", {}), caso("b", {}), caso("c", { orden_sancion_generada_at: "x" }),
    caso("d", { imputacion_generada_at: "2026-12-15T17:00:00Z" }),
    caso("e", { oficial_constato_cip: "654321" }),
    caso("f", { orden_sancion_generada_at: "x", orden_notificada_at: "x" }),
  ];
  const avisos = avisosDelDia(notas, hoy);
  assert.equal(avisos.length, 3);
  const [plazo, resumen, otro] = avisos;
  assert.equal(plazo.nota, "d");
  assert.match(plazo.texto, /vence hoy/);
  assert.equal(resumen.texto, "Tiene 3 casos pendientes: 1 Orden por notificar y 2 Imputaciones pendientes.");
  assert.equal(resumen.nota, null, "con varios casos se abre el inicio");
  assert.deepEqual(resumen.registros.map((r) => r.nota_id), ["a", "b", "c"]);
  assert.deepEqual([otro.cip, otro.nota], ["654321", "e"]);

  // Lo ya avisado no se repite si la tarea vuelve a correr el mismo día.
  const enviadas = new Set(avisos.flatMap((a) => a.registros).map(claveAlerta));
  assert.deepEqual(avisosDelDia(notas, hoy, enviadas), []);
});
