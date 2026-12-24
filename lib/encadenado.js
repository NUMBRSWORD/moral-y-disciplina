// Qué hacer, sin tocar el navegador, justo después de registrar un descargo.
//
// El oficial subía el escaneo y ahí se detenía todo: tenía que buscar «Revisar
// descargo con fuentes», después «Usar en mi borrador» y después «Proponer
// redacción completa», tres botones en tres sitios distintos. Si no los
// encontraba, el expediente se quedaba sin resumen del descargo y la Orden de
// Sanción se negaba a salir. Un caso real se quedó así.
//
// Esto encadena solo lo mecánico —leer la hoja, cotejarla, armar el borrador con
// las citas comprobadas— y se detiene en seco antes de lo que la ley reserva al
// instructor: marcar la sanción y generar la orden. Ver docs/cumplimiento-ley-ia.md
// (supervisión humana, arts. 24.11 y 31.4 del Reglamento de la Ley N.° 31814).

export const NO_PEDIDO = "no_pedido";
export const SIN_ARCHIVO = "sin_archivo";
export const YA_HAY_RESUMEN = "ya_hay_resumen";
export const LISTO_PARA_LEER = "listo_para_leer";

// La IA (o el propio oficial) puede dejar el resumen del descargo vacío o con la
// frase genérica de relleno. En ese caso no sirve para la Orden y hay que exigir
// uno real, con los puntos relevantes y los argumentos de defensa.
export function resumenDescargoInsuficiente(texto) {
  const resumen = String(texto || "").replace(/\s+/g, " ").trim();
  return !resumen || /^El descargo presentado debe ser valorado junto con el archivo original\.?$/i.test(resumen);
}

// Al ABRIR un caso cuyo descargo se subió sin pasar por el formulario de la
// página (p. ej. por Telegram): se lanza la misma cadena, pero solo si no hay
// nada que se pueda pisar ni que ya se haya decidido:
// - hay escaneo, no hay Orden y el resumen y el análisis están vacíos;
// - no hay borrador local sin guardar (el oficial ya estaba trabajando);
// - no se intentó ya en esta sesión (cada vez que se reabre no se vuelve a gastar IA);
// - nadie desmarcó la casilla de IA al registrar ese descargo en la página.
export function pasoAlAbrirConDescargo({ archivo = false, orden = false, resumen = "", analisis = "",
  borradorLocal = false, yaIntentado = false, sinIA = false } = {}) {
  if (!archivo || orden || borradorLocal || yaIntentado || sinIA) return { leer: false };
  if (String(analisis || "").trim()) return { leer: false };
  return pasoTrasDescargo({ pedido: true, archivo: true, resumen, analisis });
}

export function pasoTrasDescargo({ pedido = true, archivo = false, resumen = "", analisis = "" } = {}) {
  // Sin la casilla marcada no se gasta una consulta de IA que nadie pidió.
  if (!pedido) return { leer: false, motivo: NO_PEDIDO };
  // Sin escaneo no hay nada que leer: el resumen lo escribe el oficial.
  if (!archivo) return { leer: false, motivo: SIN_ARCHIVO };
  // Si ya hay un resumen de verdad, no se vuelve a leer ni se pisa.
  if (!resumenDescargoInsuficiente(resumen)) return { leer: false, motivo: YA_HAY_RESUMEN };
  // Con los dos campos en blanco no hay nada del oficial que se pueda perder, así
  // que el borrador entra sin preguntar. Si escribió algo en el análisis, se le
  // pregunta antes de reemplazarlo.
  return { leer: true, motivo: LISTO_PARA_LEER, aplicarSinPreguntar: !String(analisis || "").trim() };
}
