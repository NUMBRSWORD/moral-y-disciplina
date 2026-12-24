// Nombre y tipo de los archivos que se suben. Funciones puras, para poder
// probarlas con `node --test`.
//
// Por qué existe: el almacén de archivos (Supabase Storage) solo admite en la RUTA
// letras sin tilde, números y unos pocos signos. Un documento como "ORDEN DE SANCION -
// S3 Ana PEÑA.docx" o "NOTA N° 45.pdf" se rechazaba con "Invalid key" y el caso
// quedaba sin su archivo, muchas veces sin decir nada. El nombre original se guarda
// aparte (columnas *_nombre): ese es el que ve la persona.

export function nombreArchivoSeguro(nombre) {
  // Se recorta por el principio: si es muy largo, la extensión tiene que quedar.
  return String(nombre || "archivo").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w.-]+/g, "_").slice(-120) || "archivo";
}

// Carpeta/instante_nombre: la única forma en que se arma la ruta de una subida.
// `prefijo` dice qué es ("descargo_", "generados/orden_sancion_"...).
export function rutaDeSubida(carpeta, nombre, { prefijo = "", ahora = Date.now() } = {}) {
  return `${carpeta}/${prefijo}${ahora}_${nombreArchivoSeguro(nombre)}`;
}

// Un tramo de ruta legible para una carpeta ("CIP 12345678", "Juan PEREZ QUISPE").
// Conserva los espacios, que el almacén sí admite, y quita lo que no.
export function segmentoRuta(texto, porDefecto = "sin-dato") {
  const limpio = String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w .()-]+/g, "-").replace(/\s+/g, " ").replace(/^[ .-]+|[ .-]+$/g, "");
  return (limpio || porDefecto).slice(0, 90).trim();
}

// ¿Es un PDF? Según el equipo o la aplicación de donde venga, el navegador a veces no
// dice el tipo (o dice "archivo genérico"): ahí decide la extensión. Antes esos PDF se
// ignoraban sin aviso.
const TIPOS_SIN_DECIR = new Set(["", "application/octet-stream", "binary/octet-stream", "application/force-download", "application/download"]);
export function esPdf(archivo) {
  if (!archivo) return false;
  const tipo = String(archivo.type || "").toLowerCase().split(";")[0].trim();
  if (tipo === "application/pdf" || tipo === "application/x-pdf") return true;
  return TIPOS_SIN_DECIR.has(tipo) && /\.pdf$/i.test(String(archivo.name || "").trim());
}

// Sube cada archivo UNA vez aunque sirva a varias personas (un PDF grupal) y dice cuáles no
// se pudieron. `subir(ruta, archivo)` devuelve el error, o nada si salió bien.
export async function subirUnaVez(archivos, carpeta, subir) {
  const subidos = new Map();
  const fallidos = [];
  for (const archivo of new Set((archivos || []).filter(Boolean))) {
    const path = rutaDeSubida(carpeta, archivo.name);
    let error;
    try { error = await subir(path, archivo); } catch (err) { error = err; }
    if (error) { console.error(error); fallidos.push(archivo.name || "archivo"); }
    else subidos.set(archivo, { path, nombre: archivo.name });
  }
  return { subidos, fallidos };
}

// Resumen para la persona cuando algunos archivos de un lote no se pudieron subir.
// Vacío si no hubo fallos. Nunca se da por guardado un PDF que no lo está.
export function avisoArchivosNoSubidos(fallidos = []) {
  if (!fallidos.length) return "";
  const nombres = fallidos.slice(0, 3).map((f) => `«${f}»`).join(", ") + (fallidos.length > 3 ? ` y ${fallidos.length - 3} más` : "");
  return fallidos.length === 1
    ? `Los datos se guardaron, pero no se pudo subir el archivo ${nombres}. Adjúntelo desde el expediente, en «Corregir o completar las notas».`
    : `Los datos se guardaron, pero no se pudieron subir ${fallidos.length} archivos: ${nombres}. Adjúntelos desde cada expediente, en «Corregir o completar las notas».`;
}
