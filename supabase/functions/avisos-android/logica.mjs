// Lógica compartida por la función desplegable y las pruebas sin credenciales.
export function fechaLima(valor) {
  if (!valor) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const d = new Date(valor);
  if (!Number.isFinite(d.getTime())) return null;
  const partes = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Lima',
    year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(d);
  const parte = t => partes.find(p => p.type === t).value;
  return `${parte('year')}-${parte('month')}-${parte('day')}`;
}

// Mismo calendario que la página (lib/fechas.js): fines de semana, feriados
// nacionales y días no laborables cargados con fijarDiasNoLaborables().
export { fijarDiasNoLaborables, siguienteDiaHabil } from "../_shared/fechas.mjs";
import { siguienteDiaHabil } from "../_shared/fechas.mjs";
export { cipDelPerfil, leerPaginas } from "../_shared/casos.mjs";
import { esGrave } from "../_shared/casos.mjs";

export function avisoDeNota(nota, hoy, recepcion) {
  if (!nota.oficial_constato_cip) return null;
  // Archivado sin sanción: queda cerrado cuando se notifica la Resolución, no antes.
  if (nota.archivo_leve_generada_at)
    return nota.archivo_leve_notificada_at ? null : {tipo:'pasos_pendientes', clave:hoy};
  // Solo la conformidad física explícita autoriza este aviso.
  if (recepcion?.conformidad_verificada === true && fechaLima(recepcion.recibido_at) <= hoy
      && fechaLima(recepcion.recibido_at))
    return {tipo:'documento_recibido', clave:recepcion.recibido_at};
  if (nota.orden_sancion_generada_at)
    return nota.orden_notificada_at ? null : {tipo:'pasos_pendientes', clave:hoy};
  const creada = fechaLima(nota.created_at);
  const antiguedad = creada ? (Date.parse(hoy) - Date.parse(creada)) / 86400000 : Infinity;
  if (antiguedad >= 0 && antiguedad <= 1 && !nota.imputacion_generada_at && !nota.fecha_descargo)
    return {tipo:'caso_nuevo', clave:nota.created_at};
  const imputada = fechaLima(nota.imputacion_generada_at);
  if (imputada && imputada <= hoy && !nota.fecha_descargo) {
    const limite = siguienteDiaHabil(imputada);
    // Aviso, no declaración de vencimiento legal: las circunstancias particulares las evalúa el oficial.
    if (hoy >= limite || siguienteDiaHabil(hoy) === limite)
      return {tipo:'plazo_descargo', clave:limite};
  }
  if (nota.fecha_reincorporacion && !nota.imputacion_generada_at && !esGrave(nota.codigo_infraccion))
    return {tipo:'pasos_pendientes', clave:hoy};
  return null;
}

/**
 * Solo para administradores: hay expedientes subidos (orden notificada y PDF cargado)
 * que todavía no tienen recepción física con conformidad. Mismo criterio que la lista
 * «Recepción física» de la app. No lleva cifras ni nombres: basta saber que hay algo.
 */
export function avisoAdminPorRecibir(notas, recibidas, hoy) {
  const hay = notas.some(n => n.orden_notificada_at && n.archivo_orden_notificacion_path
    && recibidas.get(n.id)?.conformidad_verificada !== true);
  return hay ? {tipo:'documentos_por_recibir', clave:hoy} : null;
}

/** INVALID_ARGUMENT puede ser un error del mensaje, no prueba de token caducado. */
export function tokenNoRegistrado(cuerpo) {
  return cuerpo?.error?.details?.some(d => d['@type'] === 'type.googleapis.com/google.firebase.fcm.v1.FcmError'
    && d.errorCode === 'UNREGISTERED') === true;
}
