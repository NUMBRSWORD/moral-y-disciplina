// node --test lib/irAPaso.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarDestino, DESTINOS_PASO, posicionDestino } from "./irAPaso.js";

// Una ficha simulada: solo «existen» los selectores que se le pasan.
const ficha = (...presentes) => ({
  querySelector: (selector) => (presentes.includes(selector) ? { selector } : null),
});

test("cada paso tiene al menos un destino y todos son selectores escritos", () => {
  for (const [clave, selectores] of Object.entries(DESTINOS_PASO)) {
    assert.ok(Array.isArray(selectores) && selectores.length > 0, clave);
    for (const s of selectores) assert.match(s, /^(#[A-Za-z]+|\[data-paso="[a-z]+"\])$/, `${clave}: ${s}`);
  }
  assert.ok(Object.isFrozen(DESTINOS_PASO));
});

test("buscarDestino: usa el primer selector que exista en la ficha", () => {
  // El formulario del descargo, si está; si no, la sección del Acta.
  assert.deepEqual(buscarDestino(ficha("#descargoForm", '[data-paso="acta"]'), "descargo"), { selector: "#descargoForm" });
  assert.deepEqual(buscarDestino(ficha('[data-paso="acta"]'), "descargo"), { selector: '[data-paso="acta"]' });
  // La evaluación se escribe en el formulario de la Orden; si aún no se puede, su sección.
  assert.deepEqual(buscarDestino(ficha('[data-paso="orden"]'), "evaluacion"), { selector: '[data-paso="orden"]' });
});

test("buscarDestino: sin destino en la ficha, clave desconocida o sin ficha, no hay a dónde ir", () => {
  // Quien no es administrador no tiene el formulario del código de infracción.
  assert.equal(buscarDestino(ficha('[data-paso="acta"]'), "datos"), null);
  assert.equal(buscarDestino(ficha('[data-paso="acta"]'), "otra"), null);
  assert.equal(buscarDestino(ficha('[data-paso="acta"]'), "toString"), null);
  assert.equal(buscarDestino(null, "acta"), null);
  assert.equal(buscarDestino({}, "acta"), null);
});

test("posicionDestino: deja el destino debajo de la barra fija, sin pasar de arriba", () => {
  assert.equal(posicionDestino({ topDestino: 900, scrollActual: 300, altoBarra: 130 }), 1058);
  // Dentro de la app Android la barra está oculta.
  assert.equal(posicionDestino({ topDestino: 900, scrollActual: 300, altoBarra: 0 }), 1188);
  assert.equal(posicionDestino({ topDestino: 900.6, scrollActual: 0, altoBarra: 0, margen: 0 }), 901);
  // Un destino que ya está arriba del todo no da una posición negativa.
  assert.equal(posicionDestino({ topDestino: 20, scrollActual: 0, altoBarra: 130 }), 0);
});
