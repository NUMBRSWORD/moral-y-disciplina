// Reglas de la pasarela, sin dependencias, para poder probarlas con Node.
export const FUNCIONES_IA = new Set([
  "analizar-descargo-sancion", "asistente-md", "asistente-normativa", "extraer-nota-informativa",
  "extraer-texto-vision", "generar-resumen-casos", "redactar-analisis", "redactar-hecho-imputacion",
  "revisar-documento-ia", "sugerir-codigo-infraccion",
]);

// Cuánto se espera a la PC antes de pasar a Claude. Una Edge Function se corta a
// los ~150 s y Claude ha llegado a tardar ~85 s: lo que se le dé a la PC más esos
// 85 s tiene que caber ahí, y por eso el tope es 60 s (lo comprueba la prueba).
//
// Una hoja escaneada densa medida en la PC de la oficina tardó 56,2 s y se perdió
// por un segundo: la Edge se cansó a los 55 s y la leyó Claude, que no tiene
// segunda lectura. De ahí que la lectura de página tenga 60 s. Las de texto suben
// de 30 a 45 s porque la tarjeta solo aguanta un modelo cargado: cuando el de
// visión está caliente, el de texto paga su carga (unos 6 s) en la primera consulta.
export function esperaPara(nombre: string): number {
  return nombre === "extraer-texto-vision" || nombre === "redactar-analisis" ? 60000 : 45000;
}

// true = la respuesta de la PC no sirve y hay que usar Claude. Se acepta lo que
// devuelve la pasarela: JSON con éxito, o un rechazo propio (sesión, cuota,
// datos inválidos). Un error del túnel, una página HTML, un 5xx, un tiempo
// agotado o un 422 (el modelo local no pudo con el documento) van al respaldo.
export function decidirRespaldo(status: number, contentType: string | null, texto: string): boolean {
  if (status >= 500 || status === 408 || status === 404 || status === 422) return true;
  if (!(contentType || "").toLowerCase().includes("application/json")) return true;
  let datos;
  try { datos = JSON.parse(texto); } catch { return true; }
  // Doble lectura en la que el lector de la PC (glm-ocr) no leyó nada: mejor que lea Claude.
  return datos?.doble === true && datos.motorGlm === false;
}
