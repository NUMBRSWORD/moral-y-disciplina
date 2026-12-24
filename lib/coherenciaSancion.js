// Una Orden de Sanción cuya motivación concluye una sanción y cuya parte
// resolutiva impone otra es impugnable por falta de motivación. Pasó: el
// análisis cerró con dos (02) días de Sanción Simple y la decisión resolvió
// Amonestación, porque el texto del análisis lo escribe la IA y la sanción la
// marca el oficial, y nada comparaba lo uno con lo otro.
//
// Esto no lo puede garantizar un prompt: el oficial marca su sanción DESPUÉS de
// que el texto está escrito, y debe poder cambiarla -esa decisión es suya, no de
// la máquina-. Lo que sí se puede es no dejar que salga una Orden contradictoria
// sin que nadie se dé cuenta.

const NUMEROS = new Map([
  ["un", 1], ["uno", 1], ["una", 1], ["dos", 2], ["tres", 3], ["cuatro", 4], ["cinco", 5],
  ["seis", 6], ["siete", 7], ["ocho", 8], ["nueve", 9], ["diez", 10], ["once", 11],
  ["doce", 12], ["trece", 13], ["catorce", 14], ["quince", 15],
]);

function diasDe(texto) {
  const parentesis = /\(\s*(\d{1,2})\s*\)/u.exec(texto);
  if (parentesis) return Number(parentesis[1]);
  const digito = /(\d{1,2})/u.exec(texto);
  if (digito) return Number(digito[1]);
  for (const [palabra, valor] of NUMEROS) {
    if (new RegExp("(^|[^\\p{L}])" + palabra + "([^\\p{L}]|$)", "iu").test(texto)) return valor;
  }
  return null;
}

// Toda mención a una sanción concreta, en el orden en que aparece.
export function sancionesMencionadas(texto) {
  const fuente = String(texto || "");
  const salida = [];
  for (const m of fuente.matchAll(/([^.;:(]{0,40})d[íi]as?\s+de\s+sanci[óo]n\s+(simple|de\s+rigor|rigor)/giu)) {
    salida.push({
      indice: m.index,
      clase: /rigor/iu.test(m[2]) ? "rigor" : "simple",
      dias: diasDe(m[1]),
      frase: m[0].trim(),
    });
  }
  for (const m of fuente.matchAll(/amonestaci[óo]n/giu)) {
    salida.push({ indice: m.index, clase: "amonestacion", dias: null, frase: m[0] });
  }
  return salida.sort((a, b) => a.indice - b.indice);
}

export function describirSancion(sancion) {
  if (!sancion) return "";
  if (sancion.clase === "amonestacion") return "amonestación";
  const nombre = sancion.clase === "rigor" ? "sanción de rigor" : "sanción simple";
  return sancion.dias === null ? nombre : sancion.dias + " día(s) de " + nombre;
}

function coinciden(a, b) {
  if (a.clase !== b.clase) return false;
  // Un texto que no precisa los días no contradice a nadie: no se sabe.
  if (a.dias === null || b.dias === null) return true;
  return a.dias === b.dias;
}

// La sanción marcada, leída del fragmento que de verdad entra en la Orden.
export function sancionDeLaOpcion(opcion) {
  const [primera] = sancionesMencionadas(opcion?.fragmento || "");
  return primera || null;
}

// coherente = el análisis no nombra ninguna sanción, o alguna de las que nombra
// es la que el oficial marcó. Se mira todo el texto y no solo el cierre, para no
// dar la alarma cuando el análisis descarta una sanción por el camino.
export function revisarCoherencia(analisisTexto, opcion) {
  const elegida = sancionDeLaOpcion(opcion);
  const mencionadas = sancionesMencionadas(analisisTexto);
  if (!elegida || !mencionadas.length) return { coherente: true, aviso: "" };
  if (mencionadas.some(m => coinciden(m, elegida))) return { coherente: true, aviso: "" };
  const ultima = mencionadas[mencionadas.length - 1];
  return {
    coherente: false,
    aviso: "El análisis concluye " + describirSancion(ultima) + " y usted marcó " +
      describirSancion(elegida) + ". Una Orden cuya motivación dice una sanción y cuya " +
      "decisión impone otra es impugnable por falta de motivación.",
  };
}
