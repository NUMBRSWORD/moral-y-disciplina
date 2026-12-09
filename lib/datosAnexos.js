// Los anexos que el investigado adjunta a su descargo -copia del DNI, del carné
// de identidad policial, constancia de sufragio- traen datos personales que no
// son argumentos de defensa y que no tienen por qué entrar en una Orden de
// Sanción. En un caso real entraron: grupo sanguíneo, constancia de sufragio y
// ubigeo acabaron dentro del resumen del descargo, como si fueran alegaciones.
//
// Prohibírselo al modelo ayuda, pero depende de que obedezca. Esto es lo otro:
// si el dato no le llega, no puede copiarlo. Se quita del texto leído del
// escaneo, no del expediente: el CIP del investigado que imprime la Orden sale
// de la base de datos, no de aquí.
//
// Deliberadamente conservador. Solo se borra un número cuando está pegado a la
// palabra que lo nombra, porque una fecha mal leída también son ocho dígitos y
// perder una fecha del descargo sería peor que dejar pasar un número.

const MARCA = "[dato de anexo]";

const PATRONES = [
  // DNI / CIP / carné, con su número al lado.
  // El numeral se escribe de muchas maneras y una sola forma no basta: en un
  // descargo real venía "CIP N.° 30000011" y "DNI nro. 70000013", y el patrón
  // anterior, que solo admitía "N°", los dejaba pasar enteros.
  /\b(?:D\.?\s?N\.?\s?I\.?|DOCUMENTO\s+NACIONAL\s+DE\s+IDENTIDAD|C\.?\s?I\.?\s?P\.?|CARN[ÉE]\s+DE\s+IDENTIDAD\s+POLICIAL)\b[^\p{L}\d]{0,8}(?:n(?:ro|o)?\.?\s*[°º]?\s*:?\s*)?[^\p{L}\d]{0,6}\d{6,10}/giu,
  // Grupo sanguíneo.
  /\bgrupo\s+sangu[íi]neo\b[^\p{L}\d]{0,6}(?:[ABO]{1,2}\s*(?:RH)?\s*[+\-]?|desconocido)/giu,
  // Constancia de sufragio, ubigeo y grupo de votación. El ubigeo admite
  // palabras en medio: en el escaneo venía "Ubigeo de Nacimiento" y su número.
  /\bconstancia\s+de\s+sufragio\b/giu,
  /\bubigeo\b(?:\s+\p{L}+){0,3}[^\p{L}\d]{0,6}\d{4,8}/giu,
  /\bgrupo\s+de\s+votaci[óo]n\b[^\p{L}\d]{0,6}\d{4,8}/giu,
  /\bn[°º.]{0,3}\s*de\s+tarjeta\b[^\p{L}\d]{0,6}\d{6,12}/giu,
  // Las fechas del documento de identidad: no son fechas del caso, y tomar una
  // de ellas por la fecha de los hechos ya pasó una vez.
  /\bfecha\s+de\s+(?:nacimiento|emisi[óo]n|caducidad|expedic\w*)\b[^\p{L}\d]{0,6}[\d\s\/.-]{6,12}/giu,
  // Estado civil.
  /\bestado\s+civil\b[^\p{L}]{0,4}(?:solter|casad|viud|divorciad|convivient)\w*/giu,
];

export function limpiarDatosDeAnexos(texto) {
  let salida = String(texto || "");
  for (const patron of PATRONES) salida = salida.replace(patron, MARCA);
  return salida;
}

// Cuántos datos se quitaron, para poder avisarlo en pantalla.
export function contarDatosDeAnexos(texto) {
  const limpio = limpiarDatosDeAnexos(texto);
  return (limpio.match(/\[dato de anexo\]/gu) || []).length;
}
