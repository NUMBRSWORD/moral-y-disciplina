// Lista de casos de la ficha dentro de Telegram (Mini App del bot): orden por
// urgencia, contadores por estado y búsqueda. Lógica pura, sin DOM ni red, para
// probarla con `node --test`. Cada caso llega de la función ficha-telegram como
// { id, persona, fecha: "dd/mm/aaaa", codigo, estado: { texto, tono } }.
import { normalizarTexto } from "./utils.js";

// Los tonos que manda el servidor, de más a menos urgente, con el nombre que
// ve el usuario en los contadores.
export const TONOS = [
  { tono: "alerta", etiqueta: "Atender ya" },
  { tono: "espera", etiqueta: "En trámite" },
  { tono: "ok", etiqueta: "Al día" },
];
const ORDEN = { alerta: 0, espera: 1, ok: 2 };
export const tonoDe = (c) => (Object.prototype.hasOwnProperty.call(ORDEN, c?.estado?.tono ?? "") ? c.estado.tono : "espera");

// Primero lo que hay que atender, luego lo que está en plazo. Dentro de cada
// grupo se respeta el orden en que llegó (la falta más reciente primero).
export function ordenarPorUrgencia(lista = []) {
  return lista.map((caso, i) => ({ caso, i }))
    .sort((a, b) => ORDEN[tonoDe(a.caso)] - ORDEN[tonoDe(b.caso)] || a.i - b.i)
    .map(({ caso }) => caso);
}

export function contarTonos(lista = []) {
  const cuenta = { alerta: 0, espera: 0, ok: 0 };
  for (const c of lista) cuenta[tonoDe(c)]++;
  return cuenta;
}

function piezas(c) {
  return normalizarTexto([c.persona, c.codigo, c.fecha, c.estado?.texto].filter(Boolean).join(" "))
    .split(" ").filter(Boolean);
}

// Cada palabra buscada tiene que estar en el caso: las palabras, al principio
// de una palabra del caso ("pru" encuentra "PRUEBA"); lo que lleva números
// (fechas, códigos) desde 3 caracteres, en cualquier parte ("12/2026").
function coincide(palabra, lista) {
  if (/\d/.test(palabra) && palabra.length >= 3) return lista.some((t) => t.includes(palabra));
  return lista.some((t) => t.startsWith(palabra));
}

export function filtrarCasos(lista = [], { texto = "", tono = "" } = {}) {
  const buscadas = normalizarTexto(texto).split(" ").filter(Boolean);
  return lista.filter((c) => {
    if (tono && tonoDe(c) !== tono) return false;
    if (!buscadas.length) return true;
    const delCaso = piezas(c);
    return buscadas.every((p) => coincide(p, delCaso));
  });
}

// "3 de 12 casos" cuando hay filtro; vacío si se ven todos.
export function textoConteo(mostrados, total) {
  if (mostrados === total) return "";
  return `${mostrados} de ${total} ${total === 1 ? "caso" : "casos"}`;
}
