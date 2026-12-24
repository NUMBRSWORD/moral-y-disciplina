// node --test lib/calendarioIcs.test.js — personas inventadas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarioIcs } from "./calendarioIcs.js";

const vence = { id: "caso-1", tipo: "Plazo vence mañana", nombre: "S3 Ana DEMOSTRACIÓN, UNO", detalle: "Verifique; el descargo.", fecha: "2026-12-24" };
const sinFecha = { id: "caso-2", tipo: "Generar imputación", nombre: "S1 Luis EJEMPLO DOS", detalle: "Verifique los datos." };
const linea = (ics, clave) => ics.replace(/\r\n /g, "").split("\r\n").filter((l) => l.startsWith(clave));

test("cada pendiente va en el día en que vence, y si no vence, hoy", () => {
  const ics = calendarioIcs([vence, sinFecha], { hoy: "2026-12-22" });
  assert.deepEqual(linea(ics, "DTSTART"), ["DTSTART;VALUE=DATE:20261224", "DTSTART;VALUE=DATE:20261222"]);
});

test("al exportar otra vez los identificadores no cambian (se actualiza, no se duplica)", () => {
  const uno = calendarioIcs([vence, sinFecha], { hoy: "2026-12-22", ahora: new Date("2026-12-22T10:00:00Z") });
  const otro = calendarioIcs([sinFecha, vence], { hoy: "2026-12-23", ahora: new Date("2026-12-23T10:00:00Z") });
  assert.deepEqual(linea(uno, "UID").sort(), linea(otro, "UID").sort());
  assert.deepEqual(linea(uno, "UID")[0], "UID:caso-1-plazo-vence-manana@moral-y-disciplina");
});

test("comas, puntos y coma y tildes no rompen el archivo, ni las líneas largas", () => {
  const largo = { ...vence, detalle: "Ñandú, ".repeat(40) };
  const ics = calendarioIcs([largo], { hoy: "2026-12-22" });
  assert.deepEqual(linea(ics, "SUMMARY"), ["SUMMARY:Plazo vence mañana: S3 Ana DEMOSTRACIÓN\\, UNO"]);
  assert.equal(linea(ics, "DESCRIPTION")[0], `DESCRIPTION:${"Ñandú\\, ".repeat(40)}`);
  for (const l of ics.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75, l);
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
});
