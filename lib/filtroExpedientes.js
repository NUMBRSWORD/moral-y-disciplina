// Filtro rápido de la pestaña «Expedientes»: un texto libre y, opcionalmente,
// una de las tres etapas que cuenta «Prioridades de hoy». Lógica pura (sin
// DOM ni red), para poder probarla.
//
// Las tres reglas son las mismas que usaba renderResumenRapidoNotas en app.js
// (y el bot en /hoy), así que el número de cada contador y las filas que deja
// ver al tocarlo coinciden siempre.
import { normalizarTexto, plazoDescargoVencido } from "./utils.js";
import { hoyLima } from "./fechas.js";

export const ETAPAS_RAPIDAS = {
  sin_reincorporacion: {
    etiqueta: "sin reincorporación",
    cumple: (n) => !n.fecha_reincorporacion,
  },
  // Una grave o muy grave (G39, MG32) no lleva imputación aquí: se remite con su Informe
  // Administrativo, y sin esta excepción quedaba contada «por notificar» para siempre.
  por_notificar: {
    etiqueta: "por notificar",
    cumple: (n) => !!n.fecha_reincorporacion && !n.imputacion_generada_at && !/^M?G/i.test(String(n.codigo_infraccion || "").trim()),
  },
  plazo_vencido: {
    etiqueta: "plazo vencido",
    cumple: (n, hoy) => !!n.fecha_reincorporacion && !!n.imputacion_generada_at && !n.fecha_descargo &&
      !n.orden_sancion_generada_at && plazoDescargoVencido(n, hoy),
  },
};

// Cuántos expedientes hay en cada etapa rápida.
export function contarEtapas(notas, hoy = hoyLima()) {
  const cuentas = {};
  for (const [clave, regla] of Object.entries(ETAPAS_RAPIDAS)) {
    cuentas[clave] = (notas || []).filter((n) => regla.cumple(n, hoy)).length;
  }
  return cuentas;
}

// Todo lo que se puede escribir para encontrar un expediente: nombre, grado,
// CIP, DNI, N.º de nota (de la falta y de la reincorporación), código y
// oficial que constató. Sin tildes ni mayúsculas, como normalizarTexto.
export function textoBuscableExpediente(n) {
  return normalizarTexto([
    n.grado, n.apellidos, n.nombres, n.investigado_cip, n.cip, n.investigado_dni,
    n.numero_nota_falta, n.numero_nota_reincorporacion, n.codigo_infraccion, n.oficial_constato,
  ].filter((v) => v !== null && v !== undefined && v !== "").join(" "));
}

// Palabras del texto escrito, sin el «N.º» que algunos copian con el número.
function palabras(texto) {
  return normalizarTexto(String(texto || "").replace(/\bn\s*\.?\s*[º°]/gi, " ")).split(" ").filter(Boolean);
}

const NUMEROS = ["investigado_cip", "cip", "investigado_dni", "numero_nota_falta", "numero_nota_reincorporacion"];

// Una palabra escrita coincide con el principio de una palabra del caso («dem»
// encuentra DEMOSTRACIÓN, «l2» encuentra L24). Un número de 3 cifras o más
// también vale en medio de un número del caso («9805» encuentra la nota
// 202602049805). Un número de una o dos cifras solo vale al principio: si no,
// el «3» de «Pérez 3» aparecería dentro de casi todos los N.º de nota.
function coincide(palabra, piezas) {
  if (/^\d{3,}$/.test(palabra)) return piezas.some((t) => t.includes(palabra));
  return piezas.some((t) => t.startsWith(palabra));
}

export function filtrarExpedientes(notas, { texto = "", etapa = "" } = {}, hoy = hoyLima()) {
  const buscadas = palabras(texto);
  const regla = ETAPAS_RAPIDAS[etapa] || null;
  // Un número escrito en trozos («2026 0930 0001») también vale: se busca pegado
  // dentro de cada número del caso (no a caballo entre dos números distintos).
  const soloDigitos = buscadas.length > 1 && buscadas.every((p) => /^\d+$/.test(p)) ? buscadas.join("") : "";
  return (notas || []).filter((n) => {
    if (regla && !regla.cumple(n, hoy)) return false;
    if (!buscadas.length) return true;
    const piezas = textoBuscableExpediente(n).split(" ");
    if (buscadas.every((p) => coincide(p, piezas))) return true;
    return !!soloDigitos && NUMEROS.some((campo) => String(n[campo] ?? "").includes(soloDigitos));
  });
}

// Una línea para el usuario: qué se está mostrando y con qué filtro.
export function describirFiltro({ texto = "", etapa = "" } = {}, mostrados = 0, total = 0) {
  const t = String(texto || "").trim();
  const regla = ETAPAS_RAPIDAS[etapa];
  if (!t && !regla) return "";
  const partes = [];
  if (regla) partes.push(regla.etiqueta);
  if (t) partes.push(`«${t}»`);
  return `Mostrando ${mostrados} de ${total} expediente${total === 1 ? "" : "s"} pendiente${total === 1 ? "" : "s"}: ${partes.join(" · ")}`;
}
