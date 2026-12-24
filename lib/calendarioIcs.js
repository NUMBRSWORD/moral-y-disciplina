// Calendario (.ics) con los pendientes de la Agenda, para importarlo en Google Calendar,
// Outlook o el teléfono. Función pura, para poder probarla con `node --test`.
//
// - Cada pendiente lleva siempre el mismo identificador (caso + tipo): al volver a
//   importar se actualiza. Antes cambiaba en cada exportación y se duplicaban todos.
// - Va en el día en que vence; si no tiene vencimiento, hoy. Antes iba en el día en que se
//   registró la nota, o sea en el pasado, donde nadie lo ve.

const escapar = (texto) => String(texto ?? "").replace(/[\\,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
const dia = (iso) => String(iso).slice(0, 10).replaceAll("-", "");
const etiqueta = (texto) => String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// El formato admite líneas de 75 bytes como máximo; lo que sobra sigue en la línea
// siguiente, después de un espacio. Se cuenta en bytes: una «ñ» ocupa dos.
const codificador = new TextEncoder();
function doblar(linea) {
  const partes = [];
  let actual = "";
  let bytes = 0;
  for (const letra of linea) {
    const ocupa = codificador.encode(letra).length;
    if (bytes + ocupa > 75) { partes.push(actual); actual = " "; bytes = 1; }
    actual += letra;
    bytes += ocupa;
  }
  return [...partes, actual].join("\r\n");
}

/** `pendientes`: [{ id, tipo, nombre, detalle, fecha? }], con fecha "AAAA-MM-DD". */
export function calendarioIcs(pendientes, { hoy, ahora = new Date() }) {
  const sello = `${ahora.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const eventos = (pendientes || []).flatMap((p) => [
    "BEGIN:VEVENT",
    `UID:${etiqueta(p.id)}-${etiqueta(p.tipo)}@moral-y-disciplina`,
    `DTSTAMP:${sello}`,
    `DTSTART;VALUE=DATE:${dia(p.fecha || hoy)}`,
    `SUMMARY:${escapar(`${p.tipo}: ${p.nombre}`)}`,
    `DESCRIPTION:${escapar(p.detalle)}`,
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Moral y Disciplina//Agenda//ES", ...eventos, "END:VCALENDAR"]
    .map(doblar).join("\r\n") + "\r\n";
}
