import test from "node:test";
import assert from "node:assert/strict";
import { sancionesMencionadas, sancionDeLaOpcion, revisarCoherencia, describirSancion } from "./coherenciaSancion.js";

const AMONESTACION = { value: "amonestacion", fragmento: "amonestación" };
const DOS_DIAS = { value: "2", fragmento: "dos (02) días de Sanción Simple" };
const CUATRO_DIAS = { value: "4", fragmento: "cuatro (04) días de Sanción Simple" };

test("lee la sanción del fragmento que entra en la Orden", () => {
  assert.deepEqual(sancionDeLaOpcion(DOS_DIAS).clase, "simple");
  assert.equal(sancionDeLaOpcion(DOS_DIAS).dias, 2);
  assert.equal(sancionDeLaOpcion(AMONESTACION).clase, "amonestacion");
  assert.equal(sancionDeLaOpcion(null), null);
});

test("encuentra las sanciones nombradas en el análisis", () => {
  const texto = "Corresponde imponer dos (02) días de Sanción Simple conforme al artículo 31.";
  const [una] = sancionesMencionadas(texto);
  assert.equal(una.clase, "simple");
  assert.equal(una.dias, 2);
  assert.equal(sancionesMencionadas("se impone 04 días de sanción simple")[0].dias, 4);
  assert.equal(sancionesMencionadas("ocho días de sanción de rigor")[0].clase, "rigor");
  assert.equal(sancionesMencionadas("ocho días de sanción de rigor")[0].dias, 8);
});

test("el caso que pasó de verdad: el análisis dice dos días y la decisión amonesta", () => {
  const analisis = "De lo expuesto, corresponde imponer dos (02) días de Sanción Simple.";
  const { coherente, aviso } = revisarCoherencia(analisis, AMONESTACION);
  assert.equal(coherente, false);
  assert.match(aviso, /impugnable/u);
  assert.match(aviso, /amonestación/u);
});

test("no da la alarma cuando el análisis y la sanción marcada coinciden", () => {
  const analisis = "Corresponde imponer dos (02) días de Sanción Simple.";
  assert.equal(revisarCoherencia(analisis, DOS_DIAS).coherente, true);
  assert.equal(revisarCoherencia("Corresponde amonestación.", AMONESTACION).coherente, true);
});

test("no da la alarma cuando el análisis descarta una sanción por el camino", () => {
  // Nombra la amonestación para rechazarla y cierra con la que el oficial marcó.
  const analisis = "No corresponde amonestación por los antecedentes; procede imponer " +
    "cuatro (04) días de Sanción Simple.";
  assert.equal(revisarCoherencia(analisis, CUATRO_DIAS).coherente, true);
});

test("no da la alarma cuando no hay nada que comparar", () => {
  assert.equal(revisarCoherencia("", DOS_DIAS).coherente, true);
  assert.equal(revisarCoherencia("Análisis sin quantum expreso.", DOS_DIAS).coherente, true);
  assert.equal(revisarCoherencia("Corresponde dos (02) días de Sanción Simple.", null).coherente, true);
});

test("un análisis que no precisa los días no contradice a nadie", () => {
  const analisis = "Procede una sanción simple conforme al Anexo I.";
  assert.equal(revisarCoherencia(analisis, DOS_DIAS).coherente, true);
});

test("sí da la alarma entre dos cantidades distintas de días", () => {
  const analisis = "Corresponde imponer cuatro (04) días de Sanción Simple.";
  assert.equal(revisarCoherencia(analisis, DOS_DIAS).coherente, false);
});

test("describirSancion habla como el documento", () => {
  assert.equal(describirSancion(sancionDeLaOpcion(AMONESTACION)), "amonestación");
  assert.equal(describirSancion(sancionDeLaOpcion(DOS_DIAS)), "2 día(s) de sanción simple");
});
