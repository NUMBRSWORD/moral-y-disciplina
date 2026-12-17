// Cierre del procedimiento leve, después de la Orden o del Archivo.
//
// - La Resolución de Archivo también se notifica con cargo: hasta que se
//   registre esa notificación, el caso archivado no está cerrado.
// - El plazo para impugnar (apelar) es SOLO para la Orden de Sanción: tres (03)
//   días hábiles contados desde el día siguiente hábil de notificada. La
//   apelación se presenta ante el superior.
// - Vencido el plazo sin apelación registrada, la sanción queda firme. La app
//   no rechaza una apelación tardía: su admisibilidad la decide el superior.
//
// El cómputo lo hace el código con el calendario de lib/fechas.js (fines de
// semana y feriados), nunca la IA.
import { fechaLima, hoyLima, siguienteDiaHabil } from "./fechas.js";

export const DIAS_HABILES_APELACION = 3;

export function archivoPorNotificar(nota) {
  return !!nota?.archivo_leve_generada_at && !nota.archivo_leve_notificada_at;
}

export function fechaLimiteApelacion(nota) {
  if (!nota?.orden_notificada_at) return null;
  let dia = fechaLima(nota.orden_notificada_at);
  if (!dia) return null;
  for (let i = 0; i < DIAS_HABILES_APELACION; i++) dia = siguienteDiaHabil(dia);
  return dia;
}

// estado: "vigente" (aún puede apelar), "apelada" (hay apelación registrada)
// o "firme" (venció sin apelación registrada). null si la Orden no está
// notificada. Con apelacion, fueraDePlazo dice si se registró después del
// vencimiento.
export function estadoApelacion(nota, { apelacion = null, hoy = hoyLima() } = {}) {
  const limite = fechaLimiteApelacion(nota);
  if (!limite) return null;
  if (apelacion) {
    const presentada = fechaLima(apelacion.presentada_at) || hoy;
    return { estado: "apelada", limite, fueraDePlazo: presentada > limite };
  }
  return { estado: hoy <= limite ? "vigente" : "firme", limite, fueraDePlazo: false };
}
