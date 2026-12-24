// Lógica del vigía del bot de Telegram (sin red, para probarla).
// El bot de la PC deja su "latido" en la tabla bot_latido cada 2 minutos. Si
// pasan más de MINUTOS_CAIDO sin latido, el vigía avisa al administrador una
// sola vez; cuando el latido vuelve, avisa que volvió. De noche no molesta: el
// aviso de caída espera hasta las 06:00 de Lima.

export const MINUTOS_CAIDO = 15;

const enLima = (fecha) => new Date(new Date(fecha).getTime() - 5 * 3600 * 1000).toISOString();

export function enHorasDeAviso(ahora) {
  const h = enLima(ahora).slice(11, 16);
  return h >= "06:00" && h < "22:30";
}

// «a las 09:40», y con el día si no fue hoy: lo que pasa de noche se avisa a la mañana.
function momento(fecha, ahora) {
  const cuando = enLima(fecha);
  const [, mes, dia] = cuando.slice(0, 10).split("-");
  return `${cuando.slice(0, 10) === enLima(ahora).slice(0, 10) ? "" : `el ${dia}/${mes} `}a las ${cuando.slice(11, 16)}`;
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
    return `⚠️ El bot de la oficina dejó de responder ${momento(fila.latido_at, ahora)} (hora de Lima).\n` +
      "Puede que la PC esté apagada, sin internet o que el bot se haya detenido.\n" +
      "La página web sigue funcionando. Le aviso cuando vuelva.";
  }
  // Cuánto estuvo caído no se sabe: el latido nuevo ya borró la hora del último.
  return `✅ El bot de la oficina volvió a funcionar (el aviso de la caída fue ${momento(fila.aviso_caido_at, ahora)}).`;
}
