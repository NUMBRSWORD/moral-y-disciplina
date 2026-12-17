// Estadísticas del tablero y del reporte mensual. Funciones puras (sin DOM ni
// red): reciben las notas y, cuando hace falta, la función que da el estado.
import { fechaLima, hoyLima, siguienteDiaHabil } from "./fechas.js";
import { fechaLimiteDescargo } from "./utils.js";
import { estadoApelacion, archivoPorNotificar } from "./cierre.js";

const dia = (iso) => Date.parse(String(iso).slice(0, 10) + "T12:00:00Z");
export const diasEntre = (desde, hasta) => Math.round((dia(hasta) - dia(desde)) / 86400000);

export function concluido(n) {
  return !!n.orden_notificada_at || (!!n.archivo_leve_generada_at && !archivoPorNotificar(n));
}
// Fecha (Lima) en que el caso quedó cerrado, o null.
export function fechaCierre(n) {
  if (n.orden_notificada_at) return fechaLima(n.orden_notificada_at);
  if (n.archivo_leve_generada_at && n.archivo_leve_notificada_at) return fechaLima(n.archivo_leve_notificada_at);
  return null;
}

const instructorDe = (n) => (n.oficial_constato || "").trim() || "Sin instructor";

// [{ instructor, total, abiertos, concluidos }] de más a menos casos.
export function porInstructor(notas) {
  const m = new Map();
  for (const n of notas) {
    const k = instructorDe(n);
    const f = m.get(k) || { instructor: k, total: 0, abiertos: 0, concluidos: 0 };
    f.total++;
    if (concluido(n)) f.concluidos++; else f.abiertos++;
    m.set(k, f);
  }
  return [...m.values()].sort((a, b) => b.total - a.total || a.instructor.localeCompare(b.instructor));
}

export function contar(notas, clave) {
  const m = {};
  for (const n of notas) { const k = clave(n); m[k] = (m[k] || 0) + 1; }
  return Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// Plazos que vencen hoy o en los próximos `habiles` días hábiles: descargo
// (imputación firmada, sin descargo ni Orden) y apelación de la Orden.
export function plazosPorVencer(notas, { hoy = hoyLima(), habiles = 3 } = {}) {
  let tope = hoy;
  for (let i = 0; i < habiles; i++) tope = siguienteDiaHabil(tope);
  const lista = [];
  for (const n of notas) {
    if (n.imputacion_generada_at && !n.fecha_descargo && !n.orden_sancion_generada_at && !n.archivo_leve_generada_at) {
      const vence = fechaLimiteDescargo(n);
      if (vence && vence >= hoy && vence <= tope) lista.push({ nota: n, tipo: "Descargo", vence });
    }
    const apel = estadoApelacion(n, { hoy });
    if (apel?.estado === "vigente" && apel.limite <= tope) lista.push({ nota: n, tipo: "Apelación de la Orden", vence: apel.limite });
  }
  return lista.sort((a, b) => a.vence.localeCompare(b.vence));
}

// Promedios en días de calendario: { etiqueta, dias (redondeado a 1 decimal), casos }.
export function tiemposPromedio(notas) {
  const tramos = [
    ["De la falta a la notificación de la Imputación", (n) => n.fecha_falta && n.imputacion_generada_at ? diasEntre(n.fecha_falta, fechaLima(n.imputacion_generada_at)) : null],
    ["De la notificación a la Orden de Sanción", (n) => n.imputacion_generada_at && n.orden_sancion_generada_at ? diasEntre(fechaLima(n.imputacion_generada_at), fechaLima(n.orden_sancion_generada_at)) : null],
    ["De la falta al cierre del caso", (n) => { const c = fechaCierre(n); return n.fecha_falta && c ? diasEntre(n.fecha_falta, c) : null; }],
  ];
  return tramos.map(([etiqueta, f]) => {
    const v = notas.map(f).filter((x) => Number.isFinite(x) && x >= 0);
    return { etiqueta, casos: v.length, dias: v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null };
  });
}

// Datos del reporte mensual (mes "AAAA-MM"). estadoDe: (nota) => texto.
export function reporteMensual(notas, mes, estadoDe, hoy = hoyLima()) {
  const enMes = (iso) => !!iso && fechaLima(iso).slice(0, 7) === mes;
  const delMes = notas.filter((n) => String(n.fecha_falta || "").slice(0, 7) === mes);
  const ordenes = notas.filter((n) => enMes(n.orden_sancion_generada_at));
  const archivos = notas.filter((n) => enMes(n.archivo_leve_generada_at));
  const cerrados = notas.filter((n) => { const c = fechaCierre(n); return c && c.slice(0, 7) === mes; });
  const sancion = (n) => n.sancion_tipo === "amonestacion" ? "Amonestación" : n.sancion_dias ? `${n.sancion_dias} día(s) de sanción simple` : "Sanción";
  return {
    mes,
    resumen: [
      ["Faltas registradas en el mes", delMes.length],
      ["Órdenes de Sanción generadas en el mes", ordenes.length],
      ["Resoluciones de Archivo generadas en el mes", archivos.length],
      ["Casos cerrados (notificados) en el mes", cerrados.length],
      ["Casos abiertos a la fecha del reporte", notas.filter((n) => !concluido(n)).length],
      ["Plazos por vencer (3 días hábiles)", plazosPorVencer(notas, { hoy }).length],
    ],
    porCodigo: contar(delMes, (n) => (n.codigo_infraccion || "").trim().toUpperCase() || "Sin código"),
    porEstado: contar(delMes, estadoDe),
    porInstructor: porInstructor(delMes),
    sanciones: contar(ordenes, sancion),
    tiempos: tiemposPromedio(cerrados.length ? cerrados : delMes),
    casos: delMes.sort((a, b) => String(a.fecha_falta).localeCompare(String(b.fecha_falta))),
  };
}
