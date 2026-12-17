// Mientras la IA de la oficina trabaja (de 15 s a 1 min), la pantalla mostraba un texto fijo
// («Interpretando el contenido con IA...») y parecía colgada. Este módulo arma el aviso que se ve
// mientras tanto: qué está haciendo, cuánto lleva y cuánto suele tardar. Lógica pura, sin DOM.

// Cuánto suele tardar cada función (mediana medida en la pasarela de la oficina, diciembre de 2026;
// redondeada hacia arriba para no prometer de menos).
export const SEGUNDOS_TIPICOS = {
  "extraer-nota-informativa": 20,
  "extraer-texto-vision": 60,
  "redactar-analisis": 30,
  "redactar-hecho-imputacion": 20,
  "revisar-documento-ia": 30,
  "analizar-descargo-sancion": 30,
  "generar-resumen-casos": 30,
};

const QUE_HACE = {
  "extraer-nota-informativa": "leyendo el documento",
  "extraer-texto-vision": "leyendo la imagen",
  "redactar-analisis": "redactando el análisis",
  "redactar-hecho-imputacion": "redactando el hecho",
  "revisar-documento-ia": "revisando el documento",
  "analizar-descargo-sancion": "analizando el descargo",
  "generar-resumen-casos": "preparando el resumen",
  "asistente-md": "pensando la respuesta",
  "asistente-normativa": "buscando en la normativa",
  "sugerir-codigo-infraccion": "buscando el código",
};

/**
 * Texto del aviso. `nombre`: la función que más tiempo lleva en curso; `segundos`: cuánto lleva;
 * `enCurso`: cuántas consultas de IA hay a la vez (en los lotes van una tras otra).
 */
export function textoEspera(nombre, segundos, enCurso = 1) {
  const s = Math.max(0, Math.floor(Number(segundos) || 0));
  const que = QUE_HACE[nombre] || "trabajando";
  const tipico = SEGUNDOS_TIPICOS[nombre];
  const varias = enCurso > 1 ? ` (${enCurso} consultas)` : "";
  let detalle = "";
  if (tipico) {
    detalle = s <= tipico ? ` · suele tardar unos ${tipico} s`
      : s <= tipico * 2 ? " · ya casi; algunos documentos tardan más"
      : " · está tardando más de lo normal, pero sigue trabajando";
  }
  return `🤖 La IA de la oficina está ${que}${varias}… ${s} s${detalle}`;
}
