// Archivos escaneados de un caso y su texto, para el buscador. Sin red ni DOM.

// Cada archivo del caso con el tipo que se guarda en textos_escaneos.
export function archivosDelCaso(nota) {
  const lista = [
    [nota?.archivo_nota_path, "nota"],
    [nota?.archivo_reincorporacion_path, "reincorporacion"],
    [nota?.archivo_descargo_path, "descargo"],
    [nota?.archivo_orden_notificacion_path, "expediente"],
    [nota?.archivo_leve_notificacion_path, "cargo_archivo"],
  ];
  const vistos = new Set();
  return lista.filter(([path]) => path && !vistos.has(path) && vistos.add(path)).map(([path, tipo]) => ({ path, tipo }));
}

export function pendientesDeLeer(nota, leidos) {
  return archivosDelCaso(nota).filter((a) => !leidos.has(a.path));
}

export const MAX_TEXTO = 300000;
export function textoParaGuardar(partes) {
  const texto = (Array.isArray(partes) ? partes : [partes]).map((p) => String(p ?? "")).join("\n\n")
    .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return texto.slice(0, MAX_TEXTO);
}

// ¿Vale la pena guardar? Un escaneo sin capa de texto da casi nada.
export const textoUtil = (texto) => String(texto || "").replace(/\s+/g, "").length >= 40;

// Texto de los campos del caso en los que busca la paleta (además de los escaneos).
export function textoBuscableDelCaso(n) {
  return [
    n.apellidos, n.nombres, n.grado, n.codigo_infraccion, n.numero_nota_falta, n.numero_nota_reincorporacion,
    n.investigado_cip, n.investigado_dni, n.oficial_constato, n.puesto_rol, n.reincorporacion_observacion,
    n.sancion_descargo_resumen, n.sancion_analisis, n.archivo_leve_motivo, n.archivo_leve_resolucion_numero,
  ].filter(Boolean).join(" ");
}

export const NOMBRE_TIPO = {
  nota: "Nota informativa", reincorporacion: "Reincorporación", descargo: "Descargo",
  expediente: "Expediente firmado", cargo_archivo: "Cargo del archivo", otro: "Escaneo",
};
