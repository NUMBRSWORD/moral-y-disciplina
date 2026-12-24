// Un solo calendario de días hábiles para la página, el bot y los avisos automáticos.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fijarDiasNoLaborables, listaFeriados, siguienteDiaHabil } from "../lib/fechas.js";
import { avisoDeNota } from "../supabase/functions/avisos-android/logica.mjs";

test("las funciones del servidor usan una copia exacta de lib/fechas.js", async () => {
  const normal = (s) => s.replace(/\r\n/g, "\n");
  const original = normal(await readFile(new URL("../lib/fechas.js", import.meta.url), "utf8"));
  const copia = normal(await readFile(new URL("../supabase/functions/_shared/fechas.mjs", import.meta.url), "utf8"));
  assert.equal(copia, original, "copie lib/fechas.js a supabase/functions/_shared/fechas.mjs");
  const alertas = await readFile(new URL("../supabase/functions/alertas-automaticas/index.ts", import.meta.url), "utf8");
  assert.match(alertas, /from "\.\.\/_shared\/fechas\.mjs"/);
  assert.doesNotMatch(alertas, /\[0, 6\]\.includes/, "no debe contar solo fines de semana");
});

test("feriados 2027 con Semana Santa calculada", () => {
  const f = listaFeriados(2027).map((d) => d.fecha);
  assert.ok(f.includes("2027-03-25") && f.includes("2027-03-26"), "Jueves y Viernes Santo 2027");
  assert.equal(f.length, 16);
});

test("un día no laborable cargado se salta en el plazo", () => {
  try {
    // Jueves 08/07/2027 → viernes 09.
    assert.equal(siguienteDiaHabil("2027-07-08"), "2027-07-09");
    fijarDiasNoLaborables(["2027-07-09", "basura"]);
    assert.equal(siguienteDiaHabil("2027-07-08"), "2027-07-12");
  } finally {
    fijarDiasNoLaborables([]);
  }
});

test("los avisos del celular cuentan feriados (antes solo fines de semana)", () => {
  // Imputación notificada el lunes 07/12/2026: el 8 y el 9 son feriados → vence el jueves 10.
  const nota = { oficial_constato_cip: "1", imputacion_generada_at: "2026-12-07T12:00:00Z", created_at: "2026-12-01T12:00:00Z" };
  assert.equal(avisoDeNota(nota, "2026-12-08", null)?.clave, "2026-12-10");
});
