import { test } from "node:test";
import assert from "node:assert/strict";
import { SEGUNDOS_TIPICOS, textoEspera } from "./esperaIA.js";

test("el aviso dice qué hace, cuánto lleva y cuánto suele tardar", () => {
  assert.equal(textoEspera("extraer-nota-informativa", 7.9),
    "🤖 La IA de la oficina está leyendo el documento… 7 s · suele tardar unos 20 s");
  assert.match(textoEspera("extraer-nota-informativa", 30), /30 s · ya casi/);
  assert.match(textoEspera("extraer-nota-informativa", 41), /más de lo normal, pero sigue trabajando$/);
  assert.match(textoEspera("extraer-texto-vision", 10), /leyendo la imagen… 10 s · suele tardar unos 60 s/);
});

test("funciones sin tiempo típico, varias a la vez y valores raros", () => {
  assert.equal(textoEspera("asistente-md", 3), "🤖 La IA de la oficina está pensando la respuesta… 3 s");
  assert.equal(textoEspera("otra-cosa", -5), "🤖 La IA de la oficina está trabajando… 0 s");
  assert.match(textoEspera("extraer-nota-informativa", 2, 3), /leyendo el documento \(3 consultas\)… 2 s/);
  for (const s of Object.values(SEGUNDOS_TIPICOS)) assert.ok(s >= 10 && s <= 120);
});
