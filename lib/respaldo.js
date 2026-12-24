// Cómo va la copia diaria de la base en Google Drive (tabla respaldos_base), en palabras.
//
// En diciembre de 2026 falló cinco días seguidos sin que nadie lo supiera: solo se veía
// entrando a Recepción, y al lado decía «✓ Google Drive conectado». Un respaldo que no se
// hace tiene que avisar solo.
import { fechaLima, horaLima } from "./fechas.js";

const HORA_MS = 3600000;
// La función tiene pocos minutos para terminar: si pasó más, se cortó a la mitad.
const DURACION_MAXIMA_MS = HORA_MS / 4;
const SIN_COPIA_MS = 72 * HORA_MS;

/** El archivo que se descarga se llama igual que el que se guarda en Drive. */
export const nombreCopiaBase = (hoy) => `respaldo-base-${hoy}.json.gz`;

/**
 * Abre la copia recién descargada y dice qué trae: una que no se puede abrir no es una copia,
 * y conviene saberlo ahora y no el día que haga falta.
 */
export async function queTraeLaCopia(archivo) {
  const { filas } = await new Response(archivo.stream().pipeThrough(new DecompressionStream("gzip"))).json();
  const cuantos = (tabla) => Number(filas[tabla] || 0).toLocaleString("es-PE");
  return `${cuantos("notas_informativas")} casos, ${cuantos("efectivos")} efectivos y ${cuantos("audit_log")} cambios del Historial`;
}

const dia = (instante) => fechaLima(instante).split("-").reverse().join("/");
const cuando = (instante) => `${dia(instante)} ${horaLima(instante)}`;

// "bien", "mal" o "en curso".
function resultado(respaldo, ahora) {
  if (respaldo.ok === true) return "bien";
  if (respaldo.ok === false) return "mal";
  return ahora - new Date(respaldo.inicio).getTime() > DURACION_MAXIMA_MS ? "mal" : "en curso";
}

// Drive se volvió a conectar después de ese intento: lo que falló antes ya no cuenta.
const reconectadoDespues = (respaldo, conectadoAt) =>
  !!conectadoAt && new Date(conectadoAt).getTime() > new Date(respaldo.inicio).getTime();

/** Google ya no acepta el permiso guardado: solo se arregla volviendo a conectar Drive. */
export function pideReconectarDrive(respaldo, conectadoAt = null) {
  return respaldo?.ok === false && /autoriza|conectar drive/i.test(respaldo.error || "") && !reconectadoDespues(respaldo, conectadoAt);
}

// Google devuelve a la persona a la página con el resultado en el enlace (#drive-conectado).
// Son códigos y no textos: así nadie puede armar un enlace que muestre aquí lo que quiera.
const AL_VOLVER_DE_GOOGLE = {
  conectado: "Google Drive quedó conectado. En Recepción, pulse «Respaldar ahora» para guardar ya la primera copia.",
  cancelado: "No se dio el permiso, así que Google Drive no quedó conectado. Puede intentarlo otra vez desde Recepción.",
  vencido: "Pasaron más de 10 minutos y el pedido venció. Vuelva a conectar Drive desde Recepción.",
  permiso: "Google no entregó un permiso permanente. Vuelva a conectar Drive desde Recepción y acepte todo lo que pide.",
  configuracion: "No se pudo conectar Drive: falta configurar las credenciales de Google en Supabase.",
  error: "No se pudo guardar la conexión con Drive. Vuelva a intentarlo desde Recepción.",
};
export function resultadoDeDrive(hash) {
  const codigo = /^#drive-([a-z]+)$/.exec(String(hash ?? ""))?.[1] || "";
  return Object.hasOwn(AL_VOLVER_DE_GOOGLE, codigo) ? { ok: codigo === "conectado", texto: AL_VOLVER_DE_GOOGLE[codigo] } : null;
}

/** El último intento, para la pestaña Recepción. */
export function describirRespaldo(ultimo, ahora = Date.now(), conectadoAt = null) {
  if (!ultimo) return "Respaldo diario de la base: todavía no se ha hecho ninguno.";
  const estado = resultado(ultimo, ahora);
  if (estado === "bien") return `✓ Último respaldo de la base en Drive: ${cuando(ultimo.inicio)} (${Math.max(1, Math.round((ultimo.bytes || 0) / 1024))} KB). Se hace solo cada día a las 03:00.`;
  if (estado === "mal" && reconectadoDespues(ultimo, conectadoAt)) return `Drive se volvió a conectar después del último intento, que falló (${cuando(ultimo.inicio)}). El siguiente será a las 03:00.`;
  if (estado === "mal") return `⚠ Falló el último respaldo de la base (${cuando(ultimo.inicio)}): ${ultimo.error || "se cortó antes de terminar"}`;
  return `Respaldo de la base en curso (${cuando(ultimo.inicio)})…`;
}

/**
 * El aviso para el inicio del administrador, o "" si no hace falta. `respaldos`: los
 * últimos intentos, del más nuevo al más viejo. Un solo fallo no avisa: suele ser una caída
 * pasajera y al día siguiente se intenta otra vez.
 */
export function avisoDeRespaldo(respaldos, ahora = Date.now(), conectadoAt = null) {
  const intentos = (respaldos || []).filter((r) => resultado(r, ahora) !== "en curso");
  if (!intentos.length || reconectadoDespues(intentos[0], conectadoAt)) return "";
  const bueno = intentos.findIndex((r) => r.ok === true);
  if (bueno === 0) {
    return ahora - new Date(intentos[0].inicio).getTime() > SIN_COPIA_MS
      ? `La última copia de la base es del ${dia(intentos[0].inicio)}: el respaldo diario dejó de hacerse.` : "";
  }
  const fallidos = bueno < 0 ? intentos : intentos.slice(0, bueno);
  if (fallidos.length < 2) return "";
  return `La copia diaria de la base no se guarda desde el ${dia(fallidos.at(-1).inicio)}. ${pideReconectarDrive(fallidos[0])
    ? "Google dejó de aceptar la conexión: hay que volver a conectar Drive."
    : `Motivo: ${fallidos[0].error || "se corta antes de terminar"}`} Mientras tanto, guarde una en su computadora con «Descargar copia», en Recepción.`;
}
