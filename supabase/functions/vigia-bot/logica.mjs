// Lógica del vigía del bot de Telegram (sin red, para probarla).
// El bot de la PC deja su "latido" en la tabla bot_latido cada 2 minutos. Si
// pasan más de MINUTOS_CAIDO sin latido, el vigía avisa al administrador una
// sola vez; cuando el latido vuelve, avisa que volvió. De noche no molesta: el
// aviso de caída espera hasta las 06:00 de Lima.

export const MINUTOS_CAIDO = 15;

const horaLimaDe = (d) => new Date(d.getTime() - 5 * 3600 * 1000).toISOString().slice(11, 16);
export const horaLima = horaLimaDe;

export function enHorasDeAviso(ahora) {
  const h = horaLimaDe(ahora);
  return h >= "06:00" && h < "22:30";
}

// fila: { latido_at, aviso_caido_at } · devuelve "caido", "volvio" o null.
export function decidir(fila, ahora = new Date()) {
  if (!fila?.latido_at) return null;
  const minutos = (ahora.getTime() - new Date(fila.latido_at).getTime()) / 60000;
  const caido = minutos > MINUTOS_CAIDO;
  if (caido && !fila.aviso_caido_at && enHorasDeAviso(ahora)) return "caido";
  if (!caido && fila.aviso_caido_at) return "volvio";
  return null;
}

export function mensaje(tipo, fila, ahora = new Date()) {
  if (tipo === "caido") {
    return "⚠️ El bot de la oficina no responde desde las " + horaLimaDe(new Date(fila.latido_at)) + " (hora de Lima).\n" +
      "Puede que la PC esté apagada, sin internet o que el bot se haya detenido.\n" +
      "La página web sigue funcionando. Le aviso cuando vuelva.";
  }
  const min = Math.max(1, Math.round((new Date(fila.latido_at).getTime() - new Date(fila.aviso_caido_at).getTime()) / 60000) + MINUTOS_CAIDO);
  return `✅ El bot de la oficina volvió a funcionar (estuvo sin responder unos ${min} min).`;
}
