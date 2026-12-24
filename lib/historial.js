// El Historial en palabras: de la fila que guarda la base (tabla, acción y el antes y
// después de cada columna) a algo que se lea sin saber de tablas ni columnas.
//
// La pantalla decía «notas_informativas UPDATE» sin decir de quién era el caso, y copiaba
// enteros los textos largos (un rol o un descargo son miles de letras por fila).
import { fechaLima, horaLima } from "./fechas.js";

const TABLAS = {
  notas_informativas: "Caso",
  expedientes: "Expediente",
  efectivos: "Efectivo",
  directivas: "Directiva",
  documentos_institucionales: "Documento institucional",
  firmas_documentos: "Firma de documento",
  profiles: "Cuenta",
  "auth.users": "Acceso a la cuenta",
  roles_servicio: "Rol de servicio",
  respaldos_base: "Copia de la base",
};

const ACCIONES = { INSERT: "Creado", UPDATE: "Modificado", DELETE: "Eliminado" };

const CAMPOS = {
  grado: "Grado", nombres: "Nombres", apellidos: "Apellidos", apellidos_nombres: "Apellidos y nombres",
  cip: "CIP", dni: "DNI", investigado_cip: "CIP del investigado", investigado_dni: "DNI del investigado",
  fecha_falta: "Fecha de la falta", hora_falta: "Hora de la falta", numero_nota_falta: "N.º de nota de la falta",
  fecha_reincorporacion: "Fecha de reincorporación", hora_reincorporacion: "Hora de reincorporación",
  numero_nota_reincorporacion: "N.º de nota de reincorporación", reincorporacion_observacion: "Observación de la reincorporación",
  codigo_infraccion: "Código de infracción", oficial_constato: "Oficial que constató", oficial_constato_cip: "CIP del oficial",
  puesto_rol: "Puesto según el rol", seguimiento_faltas: "Continúan faltos",
  archivo_nota_nombre: "Archivo de la nota", archivo_reincorporacion_nombre: "Archivo de la reincorporación",
  imputacion_generada_at: "Notificación de la Imputación", fecha_descargo: "Fecha del descargo", numero_descargo: "N.º del descargo",
  archivo_descargo_nombre: "Archivo del descargo", sancion_tipo: "Tipo de sanción", sancion_dias: "Días de sanción",
  sancion_analisis: "Análisis", sancion_descargo_resumen: "Resumen del descargo",
  orden_sancion_generada_at: "Orden de Sanción generada", orden_notificada_at: "Orden notificada",
  archivo_orden_notificacion_nombre: "Expediente firmado", archivo_leve_generada_at: "Resolución de Archivo generada",
  archivo_leve_motivo: "Motivo del archivo", archivo_leve_resolucion_numero: "N.º de Resolución de Archivo",
  archivo_leve_notificada_at: "Resolución de Archivo notificada", archivo_leve_notificacion_nombre: "Cargo de la Resolución de Archivo",
  numero_oficio: "N.º de oficio", numero_ht: "N.º de Hoja de Trámite", archivo_expediente_nombre: "Archivo del expediente",
  titulo: "Título", numero_documento: "N.º de documento", contenido: "Contenido", activa: "Activa", archivo_nombre: "Archivo",
  version: "Versión", role: "Permiso", estado: "Estado", email: "Correo", fecha: "Fecha", fecha_fin: "Hasta", evento: "Movimiento",
};

// Datos internos: rutas del almacén, sellos de hora y el texto que se saca de cada rol.
const OCULTOS = /_path$|^(id|slug|created_at|created_by|updated_at|updated_by|subido_por|texto_extraido)$/;
const LARGO_MAXIMO = 80;

const fechaCorta = (iso) => iso.split("-").reverse().join("/");

function valorLegible(campo, valor) {
  if (valor === null || valor === undefined || valor === "") return "(vacío)";
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (Array.isArray(valor)) return campo === "seguimiento_faltas" ? `${valor.length} ${valor.length === 1 ? "día" : "días"}` : `${valor.length} elementos`;
  if (typeof valor === "object") return "(datos)";
  const texto = String(valor).replace(/\s+/g, " ").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return fechaCorta(texto);
  if (/^\d{4}-\d{2}-\d{2}T/.test(texto)) return `${fechaCorta(fechaLima(texto))} ${horaLima(texto)}`;
  if (/^\d{2}:\d{2}:\d{2}$/.test(texto)) return texto.slice(0, 5);
  return texto.length > LARGO_MAXIMO ? `${texto.slice(0, LARGO_MAXIMO).trimEnd()}…` : texto;
}

export function accionDelHistorial(entrada) {
  return ACCIONES[entrada?.action] || entrada?.action || "";
}

/**
 * Qué se tocó y de quién es: «Caso — PÉREZ QUISPE Juan, nota N.º 123». Sale de los datos
 * guardados en el propio historial, así también se sabe qué caso se eliminó.
 * `nombreDelCaso(id)` completa los expedientes, que solo guardan el caso al que pertenecen.
 */
export function asuntoDelHistorial(entrada, nombreDelCaso = () => "") {
  const d = { ...(entrada?.old_data || {}), ...(entrada?.new_data || {}) };
  const tipo = TABLAS[entrada?.table_name] || entrada?.table_name || "";
  const detalle = {
    notas_informativas: () => [`${d.apellidos || ""} ${d.nombres || ""}`.trim(), d.numero_nota_falta && `nota N.º ${d.numero_nota_falta}`].filter(Boolean).join(", "),
    expedientes: () => nombreDelCaso(d.nota_id),
    efectivos: () => d.apellidos_nombres,
    directivas: () => d.titulo,
    documentos_institucionales: () => d.titulo,
    firmas_documentos: () => d.firmante_nombre,
    profiles: () => (d.cip ? `CIP ${d.cip}` : d.email),
    "auth.users": () => (d.cip ? `CIP ${d.cip}` : d.email),
    roles_servicio: () => d.fecha && `del ${fechaCorta(d.fecha)}`,
    respaldos_base: () => d.evento === "copia_descargada" && "descargada a una computadora",
  }[entrada?.table_name]?.();
  return detalle ? `${tipo} — ${detalle}` : tipo;
}

/** Lista de cambios: [{ campo, antes, despues }]. Vacía al crear y al eliminar. */
export function cambiosDelHistorial(entrada) {
  if (entrada?.action !== "UPDATE") return [];
  const antes = entrada.old_data || {}, despues = entrada.new_data || {};
  return [...new Set([...Object.keys(antes), ...Object.keys(despues)])]
    .filter((c) => !OCULTOS.test(c) && JSON.stringify(antes[c] ?? null) !== JSON.stringify(despues[c] ?? null))
    .map((c) => ({ campo: CAMPOS[c] || c, antes: valorLegible(c, antes[c]), despues: valorLegible(c, despues[c]) }));
}
