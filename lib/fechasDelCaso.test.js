import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cambiosDeLasNotas, problemaAlCambiar, problemaDeContinuacion, problemasDeFechas } from "./fechasDelCaso.js";
import { DESTINOS_PASO } from "./irAPaso.js";

const HOY = "2026-12-22";
const caso = {
  fecha_falta: "2026-08-30", hora_falta: "08:00:00", numero_nota_falta: "900100",
  fecha_reincorporacion: "2026-08-31", hora_reincorporacion: "06:45:00", numero_nota_reincorporacion: "900200",
  imputacion_generada_at: "2026-09-03T12:00:00+00:00", fecha_descargo: null,
  orden_sancion_generada_at: "2026-09-07T17:39:14+00:00", orden_notificada_at: "2026-09-10T12:00:00+00:00",
};
const textos = (cambios) => problemasDeFechas({ ...caso, ...cambios }, HOY).map((p) => p.texto);

describe("problemasDeFechas", () => {
  it("un caso en orden no tiene problemas, ni una nota recién registrada", () => {
    assert.deepEqual(textos({}), []);
    assert.deepEqual(problemasDeFechas({ fecha_falta: HOY, hora_falta: "08:00" }, HOY), []);
    assert.deepEqual(problemasDeFechas({}, HOY), []);
    assert.deepEqual(problemasDeFechas(null, HOY), []);
  });

  it("dice cuál está mal cuando la firma quedó antes de la falta (el mes o el año mal escritos)", () => {
    assert.deepEqual(textos({ imputacion_generada_at: "2026-07-03T12:00:00+00:00" }),
      ["La firma de la Imputación (03/07/2026) es anterior a la falta (30/08/2026 08:00)."]);
    assert.deepEqual(textos({ imputacion_generada_at: "0026-12-03T12:00:00+00:00" }),
      ["La firma de la Imputación (03/12/0026) es anterior a la falta (30/08/2026 08:00)."]);
  });

  it("la reincorporación de otra falta, y la hora cuando es el mismo día", () => {
    assert.deepEqual(textos({ fecha_reincorporacion: "2026-08-18" }),
      ["La reincorporación (18/08/2026 06:45) es anterior a la falta (30/08/2026 08:00)."]);
    assert.equal(textos({ fecha_reincorporacion: "2026-08-30" }).length, 1, "06:45 del mismo día, antes de las 08:00");
    assert.deepEqual(textos({ fecha_reincorporacion: "2026-08-30", hora_reincorporacion: null }), [], "sin hora no se puede saber");
  });

  it("el descargo y la Orden no pueden ser anteriores a la firma", () => {
    assert.deepEqual(textos({ fecha_descargo: "2026-09-02" }), ["El descargo (02/09/2026) es anterior a la firma de la Imputación (03/09/2026)."]);
    assert.deepEqual(textos({ imputacion_generada_at: "2026-09-13T12:00:00+00:00" }).map((t) => t.split(" (")[0]),
      ["La Orden de Sanción", "La notificación de la Orden"]);
    assert.deepEqual(textos({ fecha_descargo: "2026-09-08" }), [], "un descargo tardío puede llegar después de la Orden");
  });

  it("nada en el futuro ni en un año imposible, contando el día de Lima", () => {
    assert.match(textos({ orden_notificada_at: "2027-01-05T12:00:00Z" })[0], /^La notificación de la Orden \(05\/01\/2027\) tiene una fecha posterior a hoy/);
    assert.deepEqual(textos({ orden_notificada_at: "2026-12-23T03:00:00Z" }), [], "las 22:00 del 22 en Lima todavía es hoy");
    assert.match(problemasDeFechas({ fecha_falta: "0026-12-03" }, HOY)[0].texto, /tiene un año que no puede ser/);
  });
});

describe("casos que terminaron sin sanción, y dónde se corrige", () => {
  const archivado = { ...caso, orden_sancion_generada_at: null, orden_notificada_at: null, archivo_leve_generada_at: "2026-09-07T17:00:00Z", archivo_leve_notificada_at: "2026-09-08T12:00:00Z" };
  it("la Resolución de Archivo va después de la firma, y su cargo después de ella", () => {
    assert.deepEqual(problemasDeFechas(archivado, HOY), []);
    assert.equal(problemaAlCambiar(archivado, { archivo_leve_notificada_at: "2026-09-06" }, HOY),
      "La notificación de la Resolución de Archivo (06/09/2026) es anterior a la Resolución de Archivo (07/09/2026).");
  });
  it("cada fecha lleva a una sección que existe en la ficha", () => {
    const mal = { ...caso, ...archivado, orden_sancion_generada_at: "2026-09-01T12:00:00Z", orden_notificada_at: "2027-01-01", fecha_descargo: "2026-09-01",
      fecha_reincorporacion: "2026-08-01", imputacion_generada_at: "2026-09-10", archivo_leve_notificada_at: "2026-09-01" };
    const pasos = [...problemasDeFechas(mal, HOY), ...problemasDeFechas({ ...caso, imputacion_generada_at: "0026-12-03" }, HOY)].map((p) => p.paso);
    for (const paso of pasos) assert.ok(DESTINOS_PASO[paso], paso);
    assert.deepEqual([...new Set(pasos)].sort(), ["archivo", "cargo", "descargo", "firma", "notas"]);
  });
});

describe("problemaAlCambiar", () => {
  it("avisa solo de lo que el cambio deja mal", () => {
    const conError = { ...caso, fecha_reincorporacion: "2026-08-18" };
    assert.equal(problemaAlCambiar(conError, { orden_notificada_at: "2026-09-11" }, HOY), "", "la reincorporación ya estaba mal: no es culpa de este dato");
    assert.match(problemaAlCambiar(caso, { imputacion_generada_at: "2026-08-03" }, HOY), /anterior a la falta/);
    assert.match(problemaAlCambiar(caso, { imputacion_generada_at: "2026-09-08" }, HOY), /^La Orden de Sanción .* es anterior a la firma/);
    assert.equal(problemaAlCambiar(conError, { fecha_reincorporacion: "2026-08-31" }, HOY), "", "corregirla siempre se puede");
  });
});

describe("cambiosDeLasNotas", () => {
  it("guarda solo lo que cambia, sin confundir 08:00 con 08:00:00", () => {
    assert.deepEqual(cambiosDeLasNotas(caso, { fecha_falta: "2026-08-30", hora_falta: "08:00", numero_nota_falta: "900100" }), { cambios: {}, frases: [] });
    assert.deepEqual(cambiosDeLasNotas(caso, { fecha_reincorporacion: "2026-09-01", hora_reincorporacion: "", numero_nota_reincorporacion: "900201" }), {
      cambios: { fecha_reincorporacion: "2026-09-01", hora_reincorporacion: null, numero_nota_reincorporacion: "900201" },
      frases: [
        "Fecha de reincorporación: 31/08/2026 → 01/09/2026",
        "Hora de reincorporación: 06:45 → sin registrar",
        "N.º de nota de reincorporación: 900200 → 900201",
      ],
    });
  });
});

describe("problemaDeContinuacion", () => {
  it("el día que continuó falto va entre la falta y hoy", () => {
    assert.equal(problemaDeContinuacion(caso, "2026-08-31", HOY), "");
    assert.match(problemaDeContinuacion(caso, "2026-08-29", HOY), /\(29\/08\/2026\) es anterior a su falta \(30\/08\/2026\)/);
    assert.match(problemaDeContinuacion(caso, "2026-12-23", HOY), /posterior a hoy/);
    assert.equal(problemaDeContinuacion(null, "2026-08-29", HOY), "", "la falta todavía no está registrada");
  });
});
