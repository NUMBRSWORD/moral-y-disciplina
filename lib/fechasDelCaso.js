// Las fechas de un caso van en orden: la falta, la reincorporación, la firma de la
// Imputación, el descargo y la Orden. Una mal escrita no salta a la vista y mueve los
// plazos: hubo firmas guardadas con el año 0026, o dos meses antes de la propia falta.
// Funciones puras, para poder probarlas con `node --test`.

import { fechaLima, hoyLima } from "./fechas.js";
import { fechaCorta, horaCorta } from "./utils.js";

// `despuesDe`: las que no pueden ser posteriores a esta. `paso`: la sección de la ficha
// donde se corrige (lib/irAPaso.js).
const FECHAS = {
  fecha_falta: { nombre: "La falta", hora: "hora_falta", paso: "notas", despuesDe: [] },
  fecha_reincorporacion: { nombre: "La reincorporación", hora: "hora_reincorporacion", paso: "notas", despuesDe: ["fecha_falta"] },
  imputacion_generada_at: { nombre: "La firma de la Imputación", paso: "firma", despuesDe: ["fecha_falta", "fecha_reincorporacion"] },
  fecha_descargo: { nombre: "El descargo", paso: "descargo", despuesDe: ["imputacion_generada_at"] },
  orden_sancion_generada_at: { nombre: "La Orden de Sanción", paso: "firma", despuesDe: ["imputacion_generada_at"] },
  orden_notificada_at: { nombre: "La notificación de la Orden", paso: "cargo", despuesDe: ["imputacion_generada_at"] },
  archivo_leve_generada_at: { nombre: "La Resolución de Archivo", paso: "firma", despuesDe: ["imputacion_generada_at"] },
  archivo_leve_notificada_at: { nombre: "La notificación de la Resolución de Archivo", paso: "archivo", despuesDe: ["archivo_leve_generada_at"] },
};

/** Lo que no puede ser en las fechas del caso: [{ campo, paso, texto }]. Vacía si están en orden. */
export function problemasDeFechas(nota, hoy = hoyLima()) {
  const dia = (campo) => (nota?.[campo] ? fechaLima(nota[campo]) : "");
  const hora = (campo) => horaCorta(nota?.[FECHAS[campo].hora]);
  const escrita = (campo) => [fechaCorta(dia(campo)), hora(campo)].filter(Boolean).join(" ");
  const anterior = (a, b) => dia(a) < dia(b) || (dia(a) === dia(b) && !!hora(a) && !!hora(b) && hora(a) < hora(b));

  return Object.entries(FECHAS).flatMap(([campo, { nombre, paso, despuesDe }]) => {
    if (!dia(campo)) return [];
    const como = `${nombre} (${escrita(campo)})`;
    if (dia(campo) > hoy) return [{ campo, paso, texto: `${como} tiene una fecha posterior a hoy.` }];
    if (!despuesDe.length && Number(hoy.slice(0, 4)) - Number(dia(campo).slice(0, 4)) > 5) {
      return [{ campo, paso, texto: `${como} tiene un año que no puede ser.` }];
    }
    const previa = despuesDe.find((otra) => dia(otra) && anterior(campo, otra));
    if (!previa) return [];
    const cual = FECHAS[previa].nombre;
    return [{ campo, paso, texto: `${como} es anterior a ${cual[0].toLowerCase()}${cual.slice(1)} (${escrita(previa)}).` }];
  });
}

/** Lo que quedaría mal si se guardan esos cambios, sin contar lo que ya estaba mal; "" si nada. */
export function problemaAlCambiar(nota, cambios, hoy = hoyLima()) {
  const deAntes = new Set(problemasDeFechas(nota, hoy).map((p) => p.texto));
  return problemasDeFechas({ ...nota, ...cambios }, hoy).find((p) => !deAntes.has(p.texto))?.texto || "";
}

const DATOS = [
  ["fecha_falta", "Fecha de la falta", fechaCorta],
  ["hora_falta", "Hora de la falta", horaCorta],
  ["numero_nota_falta", "N.º de nota de la falta", String],
  ["fecha_reincorporacion", "Fecha de reincorporación", fechaCorta],
  ["hora_reincorporacion", "Hora de reincorporación", horaCorta],
  ["numero_nota_reincorporacion", "N.º de nota de reincorporación", String],
];

/**
 * Lo que cambia de verdad al corregir las notas: `cambios` es lo que hay que guardar y
 * `frases` lo mismo para confirmarlo ("Hora de la falta: 07:00 → 08:00").
 */
export function cambiosDeLasNotas(nota, valores) {
  const cambios = {};
  const frases = [];
  for (const [campo, nombre, escribir] of DATOS) {
    if (!(campo in valores)) continue;
    const [antes, despues] = [nota?.[campo], valores[campo]].map((v) => (v ? escribir(v) : ""));
    if (antes === despues) continue;
    cambios[campo] = valores[campo] || null;
    frases.push(`${nombre}: ${antes || "sin registrar"} → ${despues || "sin registrar"}`);
  }
  return { cambios, frases };
}

/** Por qué no puede ser la fecha de un «Continúa faltando»; "" si está bien. */
export function problemaDeContinuacion(nota, fecha, hoy = hoyLima()) {
  if (fecha > hoy) return `El día en que continuó falto (${fechaCorta(fecha)}) es posterior a hoy.`;
  if (nota?.fecha_falta && fecha < nota.fecha_falta) return `El día en que continuó falto (${fechaCorta(fecha)}) es anterior a su falta (${fechaCorta(nota.fecha_falta)}).`;
  return "";
}
