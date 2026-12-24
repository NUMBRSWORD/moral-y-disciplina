// Lógica del respaldo diario (sin red), compartida con las pruebas.

// Tablas que se copian, con su clave (una o más columnas) para paginar en orden estable.
export const TABLAS = [
  ["notas_informativas", "id"], ["expedientes", "id"], ["expedientes_remitidos", "id"],
  ["documentos_generados", "id"], ["efectivos", "id"], ["profiles", "id"],
  ["control_entregas", "nota_id"], ["recepciones_fisicas", "nota_id"], ["apelaciones_expediente", "nota_id"],
  ["archivo_expedientes", "id"], ["contadores_documentos", "tipo,anio"], ["directivas", "id"],
  ["documentos_institucionales", "id"], ["firmas_documentos", "id"], ["roles_servicio", "id"],
  ["solicitudes_acceso", "id"], ["solicitudes_eliminacion", "id"], ["aceptaciones_terminos", "id"],
  ["audit_log", "id"], ["errores_app", "id"], ["alertas_movil_enviadas", "id"], ["entregas_android", "clave"],
  ["dias_no_laborables", "fecha"], ["respaldos_base", "id"], ["bot_usuarios", "chat_id"], ["textos_escaneos", "nota_id,path"],
];

// Nunca se copian: llaves y códigos de acceso (restaurarlos no sirve y en una copia fuera
// de Supabase serían un riesgo) ni contadores del momento.
export const EXCLUIDAS = [
  "google_drive_conexion", "google_drive_oauth_estados", "codigos_recuperacion_token",
  "intentos_recuperacion_token", "cambios_clave_pendientes", "dispositivos_android",
  "suscripciones_movil", "uso_ia", "bot_latido",
];

export const CONSERVAR = 60; // días de respaldos que se guardan en Drive
export const CARPETA = "Respaldos de la base de datos";

export const nombreRespaldo = (fechaLima) => `respaldo-base-${fechaLima}.json.gz`;

// Respaldos sobrantes (los más viejos) a la papelera. archivos: más nuevo primero.
export function sobrantes(archivos, conservar = CONSERVAR) {
  return archivos.filter((a) => /^respaldo-base-\d{4}-\d{2}-\d{2}\.json\.gz$/.test(a.name)).slice(conservar);
}
