import { test } from "node:test";
import assert from "node:assert/strict";
import { revisarCoherencia } from "./coherenciaSancion.js";
import { ordenSinDescargoDesactualizada, textoInicialSancion, RESUMEN_SIN_DESCARGO, analisisSinDescargoDefault, textoDecision, textoPrincipios230, recortarPrincipios, analisisConPrincipios, opcionSugerida, opcionesTercio } from "./ordenSancion.js";

const generadaSinDescargo = {
  orden_sancion_generada_at: "2026-10-22T22:15:00Z",
  sancion_descargo_resumen: RESUMEN_SIN_DESCARGO,
  sancion_analisis: analisisSinDescargoDefault("L21", "4"),
};

test("la Orden 'sin descargo' queda desactualizada al registrar después el descargo", () => {
  assert.equal(ordenSinDescargoDesactualizada(generadaSinDescargo), false);
  assert.equal(ordenSinDescargoDesactualizada({ ...generadaSinDescargo, fecha_descargo: "2026-10-21" }), true);
  assert.equal(ordenSinDescargoDesactualizada({ fecha_descargo: "2026-10-21", sancion_descargo_resumen: RESUMEN_SIN_DESCARGO }), false, "sin Orden generada no hay nada que rehacer");
});

test("una Orden ya generada evaluando el descargo no se marca", () => {
  assert.equal(ordenSinDescargoDesactualizada({
    fecha_descargo: "2026-10-21",
    orden_sancion_generada_at: "2026-10-29T15:00:00Z",
    sancion_descargo_resumen: "El investigado alega que se encontraba enfermo.",
    sancion_analisis: "Del descargo se desprende que...",
  }), false);
});

test("el formulario no arrastra el texto 'sin descargo' cuando ya hay descargo", () => {
  const conDescargo = { ...generadaSinDescargo, fecha_descargo: "2026-10-21" };
  assert.equal(textoInicialSancion(conDescargo, "sancion_descargo_resumen"), "");
  assert.equal(textoInicialSancion(conDescargo, "sancion_analisis"), "");
  assert.equal(textoInicialSancion({}, "sancion_descargo_resumen"), RESUMEN_SIN_DESCARGO);
  assert.equal(textoInicialSancion({ fecha_descargo: "2026-10-21", sancion_analisis: "Propio" }, "sancion_analisis"), "Propio");
});

// La parte resolutiva, con todo lo que el responsable pidió que lleve.
// Personas y datos inventados: el repositorio es público.
test("la Decisión identifica al sancionado, la infracción y la sanción", () => {
  const texto = textoDecision({
    investigadoCompleto: "SO3 PNP QUISPE MAMANI Juan Carlos",
    cip: "31984567",
    unidad: "comisaría PNP Ventanilla",
    fragmentoSancion: "dos (02) días de Sanción Simple",
    codigo: "L-21",
    infraccion: "Llegar con retraso a su unidad, servicio o turno",
  });
  assert.match(texto, /SO3 PNP QUISPE MAMANI Juan Carlos/u, "falta el grado y el nombre");
  assert.match(texto, /CIP N° 31984567/u, "falta el CIP");
  assert.match(texto, /comisaría PNP Ventanilla/u, "falta la unidad");
  assert.match(texto, /código L-21/u, "falta el código del Anexo I");
  assert.match(texto, /\(Llegar con retraso a su unidad, servicio o turno\)/u, "falta la descripción de la infracción");
  assert.match(texto, /con dos \(02\) días de Sanción Simple/u, "falta la sanción exacta");
});

test("la Decisión nombra la sanción con las mismas palabras que el análisis", () => {
  // El análisis recibe este mismo fragmento para motivarlo, así que lo que
  // aparece aquí es lo que allí se justifica.
  const fragmento = "amonestación";
  const texto = textoDecision({
    investigadoCompleto: "SO2 PNP FLORES RAMOS Ana María", cip: "30112233",
    unidad: "comisaría PNP Ventanilla", fragmentoSancion: fragmento,
    codigo: "L-21", infraccion: "Llegar con retraso a su unidad",
  });
  assert.ok(texto.includes("con " + fragmento + " por la comisión"), texto);
  assert.equal(revisarCoherencia("Corresponde amonestación.", { fragmento }).coherente, true);
});

// Los once principios del artículo 230: texto del sistema, no de la IA.
test("los once principios los escribe el sistema, completos y con el decreto correcto", () => {
  const texto = textoPrincipios230({ presentoDescargo: true });
  for (const romano of ["(i)", "(ii)", "(iii)", "(iv)", "(v)", "(vi)", "(vii)", "(viii)", "(ix)", "(x)", "(xi)"]) {
    assert.ok(texto.includes(romano), "falta el principio " + romano);
  }
  assert.match(texto, /artículo 230 del Texto Único Ordenado de la Ley N° 27444/u);
  assert.match(texto, /Decreto Supremo N° 006-2026-JUS/u);
  assert.ok(!texto.includes("004-2019-JUS"), "el decreto derogado no puede volver por aquí");
});

test("un análisis guardado con la cita derogada se abre con la vigente", () => {
  const vigente = "Hechos acreditados.\n\n" + textoPrincipios230({ presentoDescargo: true });
  const viejo = vigente.replace("artículo 230", "artículo 248").replace("006-2026-JUS", "004-2019-JUS");
  assert.notEqual(viejo, vigente);
  assert.equal(textoInicialSancion({ fecha_descargo: "2026-12-01", sancion_analisis: viejo }, "sancion_analisis"), vigente);
});

test("lo único que cambia según hubo descargo o no es el Debido Procedimiento", () => {
  const con = textoPrincipios230({ presentoDescargo: true });
  const sin = textoPrincipios230();
  assert.match(con, /ejerció su derecho de defensa presentando su descargo/u);
  assert.match(sin, /no habiéndolo ejercido dentro del plazo legal/u);
  const recorte = (t) => t.slice(0, t.indexOf("(ii)")) + t.slice(t.indexOf("; (iii)"));
  assert.equal(recorte(con), recorte(sin), "el resto del párrafo tiene que ser idéntico");
});

test("el análisis sin descargo sigue llevando los principios", () => {
  assert.match(analisisSinDescargoDefault("L21", "amonestacion"), /\(xi\) Non Bis In Idem/u);
});

test("si el modelo escribe los principios, se cortan y se reemplazan", () => {
  const letania = "Los hechos están acreditados. En cuanto a los principios de la potestad sancionadora " +
    "administrativa, no hay concurso de infracciones, ya que no hay antecedentes disciplinarios.";
  assert.equal(recortarPrincipios(letania), "Los hechos están acreditados.");
  const completo = analisisConPrincipios(letania, { presentoDescargo: true });
  assert.ok(completo.startsWith("Los hechos están acreditados."), completo.slice(0, 80));
  assert.doesNotMatch(completo, /ya que no hay antecedentes disciplinarios/u, "la letanía no sobrevive");
  assert.match(completo, /\(xi\) Non Bis In Idem/u);
});

test("un análisis que no habla de los principios se respeta entero", () => {
  const cuerpo = "El investigado no acreditó la emergencia alegada, por lo que corresponde amonestación.";
  assert.equal(recortarPrincipios(cuerpo), cuerpo);
  assert.ok(analisisConPrincipios(cuerpo, {}).startsWith(cuerpo));
});

// La sugerencia de tercio llegaba nombrada de otra forma y se perdía en silencio.
test("la sugerencia de tercio se entiende aunque venga nombrada de otra manera", () => {
  const opciones = opcionesTercio("L21");
  assert.equal(opcionSugerida(opciones, "amonestacion")?.value, "amonestacion");
  assert.equal(opcionSugerida(opciones, "mínimo")?.value, "amonestacion", "devolvió el extremo, no el value");
  assert.equal(opcionSugerida(opciones, " MINIMO ")?.value, "amonestacion");
  assert.equal(opcionSugerida(opciones, "Amonestación (tercio inferior)")?.value, "amonestacion");
  assert.equal(opcionSugerida(opciones, "cadena perpetua"), null, "lo que no existe no se inventa");
  assert.equal(opcionSugerida(opciones, ""), null);
  assert.equal(opcionSugerida(null, "mínimo"), null);
});
