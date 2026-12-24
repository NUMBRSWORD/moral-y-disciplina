// Ficha del caso dentro de Telegram (Mini App). Lógica sin red, para probarla.
//
// Telegram firma los datos con que abre la ficha (initData) usando el token del
// bot: sin esa firma nadie puede hacerse pasar por un usuario. Los plazos se
// cuentan con el mismo calendario que la página (fines de semana, feriados y
// días no laborables), nunca con la IA.
import { fechaLima, hoyLima, siguienteDiaHabil } from "../_shared/fechas.mjs";
import { esGrave } from "../_shared/casos.mjs";

const enc = new TextEncoder();
async function hmac(clave, texto) {
  const k = await crypto.subtle.importKey("raw", typeof clave === "string" ? enc.encode(clave) : clave,
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(texto)));
}
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

// Devuelve { ok: true, userId } o { ok: false, motivo }.
export async function validarInitData(initData, token, ahoraSeg = Math.floor(Date.now() / 1000), maxEdadSeg = 6 * 3600) {
  if (!initData || !token) return { ok: false, motivo: "sin_datos" };
  const p = new URLSearchParams(initData);
  const hash = p.get("hash") || "";
  p.delete("hash");
  const comprobar = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secreto = await hmac("WebAppData", token);
  const esperado = hex(await hmac(secreto, comprobar));
  if (hash.length !== esperado.length) return { ok: false, motivo: "firma" };
  let dif = 0;
  for (let i = 0; i < esperado.length; i++) dif |= esperado.charCodeAt(i) ^ hash.charCodeAt(i);
  if (dif !== 0) return { ok: false, motivo: "firma" };
  const fecha = Number(p.get("auth_date") || 0);
  if (!fecha || ahoraSeg - fecha > maxEdadSeg) return { ok: false, motivo: "vencido" };
  let user = null;
  try { user = JSON.parse(p.get("user") || "null"); } catch { /* sin usuario */ }
  if (!user?.id) return { ok: false, motivo: "sin_usuario" };
  return { ok: true, userId: Number(user.id) };
}

// Quién puede ver qué: el administrador todo; un oficial, solo lo que constató
// (la misma regla que la base de datos aplica en la página).
export function puedeVer(usuario, nota) {
  if (!usuario || !nota) return false;
  if (usuario.rol === "admin") return true;
  const cip = String(usuario.cip || "").trim();
  return !!cip && String(nota.oficial_constato_cip || "").trim() === cip;
}

const ddmmaaaa = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
export const persona = (n) => `${n.grado ? n.grado + " " : ""}${String(n.apellidos || "").toUpperCase()} ${n.nombres || ""}`.trim();

export function limiteDescargo(n) {
  return n.imputacion_generada_at ? siguienteDiaHabil(fechaLima(n.imputacion_generada_at)) : null;
}
export function limiteApelacion(n) {
  if (!n.orden_notificada_at) return null;
  let dia = fechaLima(n.orden_notificada_at);
  for (let i = 0; i < 3; i++) dia = siguienteDiaHabil(dia);
  return dia;
}

// Estado del caso en una línea + tono (ok, espera, alerta) para el color.
export function estadoCaso(n, { apelacion = null, imputacionGenerada = false, hoy = hoyLima() } = {}) {
  if (n.archivo_leve_generada_at) {
    return n.archivo_leve_notificada_at ? { texto: "Archivado y notificado", tono: "ok" } : { texto: "Archivo por notificar", tono: "espera" };
  }
  if (n.orden_notificada_at) {
    if (apelacion) return { texto: "Orden apelada ante el superior", tono: "espera" };
    const lim = limiteApelacion(n);
    return hoy <= lim ? { texto: `Orden notificada: puede apelar hasta el ${ddmmaaaa(lim)}`, tono: "espera" }
      : { texto: "Sanción firme", tono: "ok" };
  }
  if (n.orden_sancion_generada_at) return { texto: "Orden de Sanción por notificar", tono: "espera" };
  if (n.fecha_descargo) return { texto: "Descargo presentado: falta la Orden o el Archivo", tono: "espera" };
  if (n.imputacion_generada_at) {
    const lim = limiteDescargo(n);
    return hoy <= lim ? { texto: `Plazo de descargo hasta el ${ddmmaaaa(lim)}`, tono: "espera" }
      : { texto: "Plazo de descargo vencido: falta el Acta y la Orden", tono: "alerta" };
  }
  if (n.fecha_reincorporacion) {
    if (esGrave(n.codigo_infraccion)) return { texto: "Infracción grave: corresponde el Informe Administrativo", tono: "espera" };
    return imputacionGenerada ? { texto: "Imputación generada: pendiente de firma", tono: "espera" }
      : { texto: "Falta generar la Imputación", tono: "alerta" };
  }
  return { texto: "Sin reincorporación registrada", tono: "alerta" };
}

export function concluido(n, hoy = hoyLima()) {
  return !!n.archivo_leve_notificada_at || (!!n.orden_notificada_at && hoy > limiteApelacion(n));
}

export function hitos(n, apelacion = null) {
  return [
    ["Falta", n.fecha_falta, n.hora_falta ? String(n.hora_falta).slice(0, 5) : ""],
    ["Reincorporación", n.fecha_reincorporacion, n.numero_nota_reincorporacion ? `N.º ${n.numero_nota_reincorporacion}` : ""],
    ["Imputación notificada (firma)", fechaLima(n.imputacion_generada_at), ""],
    ["Descargo", n.fecha_descargo, ""],
    ["Orden de Sanción generada", fechaLima(n.orden_sancion_generada_at), ""],
    ["Orden de Sanción notificada", fechaLima(n.orden_notificada_at), ""],
    ["Apelación presentada", apelacion ? fechaLima(apelacion.presentada_at) : null, ""],
    ["Archivo generado", fechaLima(n.archivo_leve_generada_at), ""],
    ["Archivo notificado", fechaLima(n.archivo_leve_notificada_at), ""],
  ].filter(([, fecha], i) => fecha || i < 4)
    .map(([titulo, fecha, detalle]) => ({ titulo, fecha: fecha ? ddmmaaaa(fecha) : "", detalle, hecho: !!fecha }));
}

const ETIQUETA_DOC = { imputacion: "Imputación", acta_no_descargo: "Acta de No Descargo", orden_sancion: "Orden de Sanción", archivo_leve: "Resolución de Archivo", oficio_remision: "Oficio de remisión" };
// Archivos del caso (rutas en el bucket «notas»): escaneos y la última versión de cada documento generado.
/** @returns {{titulo: string, path: string, fecha?: string}[]} */
export function archivosDelCaso(n, docs = []) {
  const lista = [
    ["Nota informativa", n.archivo_nota_path], ["Nota de reincorporación", n.archivo_reincorporacion_path],
    ["Descargo", n.archivo_descargo_path], ["Expediente firmado", n.archivo_orden_notificacion_path],
    ["Cargo del Archivo", n.archivo_leve_notificacion_path],
  ].filter(([, p]) => p).map(([titulo, path]) => ({ titulo, path }));
  const vistos = new Set();
  for (const d of [...docs].sort((a, b) => String(b.generado_at).localeCompare(String(a.generado_at)))) {
    if (!d.archivo_path || vistos.has(d.tipo)) continue;
    vistos.add(d.tipo);
    lista.push({ titulo: ETIQUETA_DOC[d.tipo] || "Documento", path: d.archivo_path, fecha: ddmmaaaa(fechaLima(d.generado_at)) });
  }
  return lista;
}

/** @param {any} n @param {{docs?: any[], apelacion?: any, hoy?: string}} [datos] */
export function ficha(n, { docs = [], apelacion = null, hoy = hoyLima() } = {}) {
  const imputacionGenerada = docs.some((d) => d.tipo === "imputacion");
  return {
    id: n.id,
    persona: persona(n),
    cip: n.investigado_cip || "",
    numero: n.numero_nota_falta || "",
    codigo: n.codigo_infraccion || "",
    oficial: n.oficial_constato || "",
    sancion: n.sancion_tipo === "amonestacion" ? "Amonestación" : n.sancion_tipo === "dias" && n.sancion_dias ? `${n.sancion_dias} días de Sanción Simple` : "",
    estado: estadoCaso(n, { apelacion, imputacionGenerada, hoy }),
    hitos: hitos(n, apelacion),
  };
}

/**
 * `imputaciones` y `apelaciones`: filas con nota_id. Sin ellas, los casos con la Imputación ya
 * impresa y en espera de la firma salían en la lista como «Falta generar la Imputación».
 * @param {any[]} notas @param {string} [hoy] @param {{imputaciones?: any[], apelaciones?: any[]}} [filas]
 */
export function resumenLista(notas, hoy = hoyLima(), { imputaciones = [], apelaciones = [] } = {}) {
  const conImputacion = new Set(imputaciones.map((d) => d.nota_id));
  const apelados = new Map(apelaciones.map((a) => [a.nota_id, a]));
  return notas.filter((n) => !concluido(n, hoy))
    .sort((a, b) => String(b.fecha_falta || "").localeCompare(String(a.fecha_falta || "")))
    .slice(0, 40)
    .map((n) => ({ id: n.id, persona: persona(n), fecha: ddmmaaaa(n.fecha_falta), codigo: n.codigo_infraccion || "",
      estado: estadoCaso(n, { hoy, imputacionGenerada: conImputacion.has(n.id), apelacion: apelados.get(n.id) }) }));
}
