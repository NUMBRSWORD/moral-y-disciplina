import test from "node:test";
import assert from "node:assert/strict";
import { limpiarDatosDeAnexos, contarDatosDeAnexos } from "./datosAnexos.js";

// Personas y datos inventados: el repositorio es público.
test("quita el DNI y el CIP cuando van con su etiqueta", () => {
  assert.equal(limpiarDatosDeAnexos("DNI 45781234 del recurrente"), "[dato de anexo] del recurrente");
  assert.equal(limpiarDatosDeAnexos("D.N.I. N° 45781234"), "[dato de anexo]");
  assert.equal(limpiarDatosDeAnexos("CIP 31984567 PNP"), "[dato de anexo] PNP");
  assert.match(limpiarDatosDeAnexos("DOCUMENTO NACIONAL DE IDENTIDAD 45781234"), /^\[dato de anexo\]$/u);
});

test("quita grupo sanguíneo, sufragio, ubigeo y estado civil", () => {
  assert.equal(limpiarDatosDeAnexos("Grupo sanguíneo O+"), "[dato de anexo]");
  assert.equal(limpiarDatosDeAnexos("GRUPO SANGUINEO AB RH+"), "[dato de anexo]");
  assert.match(limpiarDatosDeAnexos("adjunta constancia de sufragio del año"), /\[dato de anexo\]/u);
  assert.equal(limpiarDatosDeAnexos("Ubigeo 070101"), "[dato de anexo]");
  assert.equal(limpiarDatosDeAnexos("Estado civil soltero"), "[dato de anexo]");
});

test("no toca los argumentos del descargo", () => {
  const descargo = "El recurrente sostiene que el 09NOV2026 se encontraba de servicio desde las " +
    "07:00 horas y que se reincorporó a las 10:30 horas, adjuntando el rol de servicio.";
  assert.equal(limpiarDatosDeAnexos(descargo), descargo);
});

test("no se lleva por delante una fecha de ocho dígitos", () => {
  // Una fecha mal leída por el escaneo también son ocho dígitos: perderla sería
  // peor que dejar pasar un número suelto.
  const texto = "notificado el 01122026 a las 18:02 horas";
  assert.equal(limpiarDatosDeAnexos(texto), texto);
  assert.equal(limpiarDatosDeAnexos("expediente 20261234 de la unidad"), "expediente 20261234 de la unidad");
});

test("cuenta lo que quitó, para poder avisarlo", () => {
  assert.equal(contarDatosDeAnexos("DNI 45781234 y grupo sanguíneo O+"), 2);
  assert.equal(contarDatosDeAnexos("El investigado alega caso fortuito."), 0);
});

test("aguanta vacíos y lo que no es texto", () => {
  assert.equal(limpiarDatosDeAnexos(""), "");
  assert.equal(limpiarDatosDeAnexos(null), "");
  assert.equal(limpiarDatosDeAnexos(undefined), "");
});

test("alcanza el numeral escrito de cualquier manera", () => {
  // Las formas que trajo un descargo real y el patrón anterior dejaba pasar.
  for (const forma of ["CIP N.° 30000011", "DNI N.° 70000012", "DNI nro. 70000013",
                       "CIP Nº: 30112233", "D.N.I. No 44556677", "DNI 70000012-1"]) {
    const limpio = limpiarDatosDeAnexos("identificado con " + forma + ", perteneciente a la comisaría");
    assert.doesNotMatch(limpio, /\d{6}/u, "quedó el número en: " + forma + " -> " + limpio);
    assert.match(limpio, /perteneciente a la comisaría/u, "se llevó más de lo debido: " + limpio);
  }
});

test("quita lo demás que traen las copias del DNI y del carné", () => {
  // Valores inventados con la misma forma que los del escaneo.
  const anexo = "Grupo de Votación 100001 Ubigeo de Nacimiento 90001 N° de Tarjeta 0100000001 " +
    "Fecha de Nacimiento 01 01 1990 Fecha de Emisión 02 02 2020 FECHA DE EXPEDIC: 03/03/2021";
  const limpio = limpiarDatosDeAnexos(anexo);
  for (const dato of ["100001", "90001", "0100000001", "1990", "2020", "03/03/2021"]) {
    assert.ok(!limpio.includes(dato), "quedó " + dato + " en: " + limpio);
  }
});

test("las fechas del caso no son fechas de carné y no se tocan", () => {
  const hechos = "El 09 de noviembre del 2026 a las 08:15 horas no se presentó, y el descargo es del 03/12/2026.";
  assert.equal(limpiarDatosDeAnexos(hechos), hechos);
});
