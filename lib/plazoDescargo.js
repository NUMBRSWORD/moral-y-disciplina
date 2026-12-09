import { fechaLima } from "./fechas.js";
import { fechaLimiteDescargo } from "./utils.js";

// El cómputo del plazo lo hace el código, nunca la IA. En la prueba con un
// descargo real el modelo escribió "dentro del plazo legal" sin hacer la
// cuenta, cuando estaba presentado un día tarde: una afirmación falsa a favor
// del investigado, dentro de la Orden. Aquí se resuelve con las fechas que ya
// están en el caso y se le entrega la frase hecha.

function ddmmaaaa(fechaISO) {
  const partes = String(fechaISO || "").slice(0, 10).split("-");
  return partes.length === 3 ? partes[2] + "/" + partes[1] + "/" + partes[0] : "";
}

// Días de calendario entre dos fechas ISO, leídas en UTC para que el huso no
// mueva el resultado.
function diasEntre(desdeISO, hastaISO) {
  const a = Date.parse(desdeISO + "T00:00:00Z");
  const b = Date.parse(hastaISO + "T00:00:00Z");
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((b - a) / 86400000);
}

// Devuelve la frase con el cómputo ya resuelto, o null si falta la fecha de
// notificación: sin ella no se afirma nada sobre el plazo.
export function textoComputoPlazo(nota) {
  const limite = fechaLimiteDescargo(nota || {});
  if (!limite) return null;
  const notificada = fechaLima(nota.imputacion_generada_at);
  const base =
    "La imputación fue notificada el " + ddmmaaaa(notificada) + ". " +
    "El plazo de un (01) día hábil, contado desde las 08:00 horas del día siguiente hábil de notificado, venció el " + ddmmaaaa(limite) + ".";
  if (!nota.fecha_descargo) return base + " No consta descargo presentado dentro del plazo.";
  const retraso = diasEntre(limite, String(nota.fecha_descargo).slice(0, 10));
  const presentado = " El descargo fue presentado el " + ddmmaaaa(nota.fecha_descargo) + ", ";
  if (retraso === null) return base;
  if (retraso <= 0) return base + presentado + "es decir DENTRO DEL PLAZO.";
  return base + presentado + "es decir FUERA DEL PLAZO, " +
    retraso + (retraso === 1 ? " día" : " días") + " después del vencimiento.";
}
