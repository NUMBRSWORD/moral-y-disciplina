// Subir varios roles de servicio a la vez: de qué día es cada archivo y qué se hará con él.
// Funciones puras, sin pantalla ni red.
//
// Manda lo que dice el documento. Si no se deja leer, vale lo que diga la IA y, en último caso, el nombre
// del archivo; esas dos se muestran para que la persona las verifique, porque cuatro roles se guardaron
// con el mes equivocado y dos de ellos borraron el rol verdadero de ese día.
import { fechaDelNombre, periodoDelRol } from "./rolesServicio.js";

export const ORIGEN_DE_LA_FECHA = {
  documento: "leído del documento",
  ia: "leído por la IA: verifíquelo",
  nombre: "tomado del nombre del archivo: verifíquelo",
};

// Una fecha que existe y de estos años: al escribirla con el teclado pasa por «0002-12-10».
function esFecha(f) {
  const d = new Date(`${f}T00:00:00Z`);
  return String(f || "") >= "2020" && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
}
// Un rol cubre un día o unos pocos: más de un mes es una mala lectura.
const cubreHasta = (inicio, fin) => (esFecha(fin) && fin > inicio && Date.parse(fin) - Date.parse(inicio) <= 31 * 864e5 ? fin : null);

/**
 * De qué día es un archivo. `ia`: { fecha_rol_inicio, fecha_rol_fin }, solo si hubo que preguntarle.
 * Devuelve { fecha, fechaFin, origen, otroDia }: origen es "documento", "ia", "nombre" o "" (la escribe la
 * persona) y otroDia, la fecha que dice el nombre del archivo cuando no es la misma.
 */
export function fechaDelArchivo({ texto, nombre, ia, hoy }) {
  const delNombre = fechaDelNombre(nombre, hoy);
  const doc = periodoDelRol(texto);
  let leida = null;
  if (doc) leida = { fecha: doc.inicio, fechaFin: doc.fin, origen: "documento" };
  else if (esFecha(ia?.fecha_rol_inicio)) leida = { fecha: ia.fecha_rol_inicio, fechaFin: cubreHasta(ia.fecha_rol_inicio, ia.fecha_rol_fin), origen: "ia" };
  if (leida) return { ...leida, otroDia: esFecha(delNombre) && delNombre !== leida.fecha ? delNombre : null };
  return esFecha(delNombre) ? { fecha: delNombre, fechaFin: null, origen: "nombre", otroDia: null } : { fecha: null, fechaFin: null, origen: "", otroDia: null };
}

const plano = (t) => String(t || "").replace(/\s+/g, " ").trim();
const mismoRol = (a, b) => !!plano(a) && plano(a) === plano(b);

/**
 * Qué se hará con cada archivo de la lista. `filas`: { nombre, texto, fecha, error? }. `guardados`: los roles
 * que la base ya tiene para esos días. A cada fila le agrega `estado` y, si hay algo que decir, `motivo`:
 * "listo", "reemplaza" (ese día ya tiene otro), "ya_esta" (es el mismo), "repetido" (dos distintos del mismo
 * día en la lista), "sin_fecha" o "error".
 */
export function revisarLote(filas, guardados = []) {
  const guardadoEl = new Map(guardados.map((g) => [g.fecha, g]));
  const delDia = new Map();
  const quedan = filas.map((f) => {
    if (f.error) return { ...f, estado: "error", motivo: f.error };
    if (!esFecha(f.fecha)) return { ...f, estado: "sin_fecha", motivo: "No se reconoció de qué día es: escriba la fecha." };
    const guardado = guardadoEl.get(f.fecha);
    if (guardado && mismoRol(guardado.texto_extraido, f.texto)) return { ...f, estado: "ya_esta", motivo: "Este mismo rol ya está guardado: no hace falta subirlo otra vez." };
    const otros = delDia.get(f.fecha) || [];
    const igual = otros.find((o) => mismoRol(o.texto, f.texto));
    if (igual) return { ...f, estado: "ya_esta", motivo: `Es el mismo rol que «${igual.nombre}»: se guarda una sola vez.` };
    delDia.set(f.fecha, [...otros, f]);
    return guardado
      ? { ...f, estado: "reemplaza", guardado: guardado.archivo_nombre || "sin nombre", motivo: `Ese día ya tiene un rol guardado (${guardado.archivo_nombre || "sin nombre"}): se reemplazará por este.` }
      : { ...f, estado: "listo", motivo: "" };
  });
  return quedan.map((f) => (seGuarda(f) && delDia.get(f.fecha).length > 1
    ? { ...f, estado: "repetido", motivo: "En la lista hay otro archivo de ese mismo día: quite el que no corresponda." } : f));
}

export const seGuarda = (fila) => fila.estado === "listo" || fila.estado === "reemplaza";
