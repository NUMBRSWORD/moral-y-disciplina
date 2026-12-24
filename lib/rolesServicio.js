// Rol de servicio que corresponde a una fecha. Funciones puras.
//
// El rol de la comisaría es un servicio de 24 horas: «DEL 10SET26 AL 11SET26 (07:00 A
// 07:00 HRS.)» es el servicio del día 10; el 11 a las 07:00 ya manda el rol siguiente.
// Dos errores que esto evita:
//  - tomar el puesto del día anterior porque su rol "llegaba" hasta esa fecha;
//  - usar un rol guardado con el mes equivocado. Pasó cuatro veces: el de octubre se
//    subió con fecha de enero y para la web "cubría" nueve meses. Por eso lo que dice
//    el propio documento pesa más que la fecha que se escribió al subirlo.

const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SET", "OCT", "NOV", "DIC"];
const PERIODO = /DEL\s*(\d{1,2})\s*([A-Z]{3})[A-Z]*\s*(\d{4}|\d{2})\s*AL\s*(\d{1,2})\s*([A-Z]{3})[A-Z]*\s*(\d{4}|\d{2})/g;

function fechaIso(dia, mes, anio) {
  const m = MESES.indexOf(mes === "SEP" ? "SET" : mes);
  if (m < 0) return null;
  const a = Number(anio) < 100 ? 2000 + Number(anio) : Number(anio);
  const f = new Date(Date.UTC(a, m, Number(dia)));
  // «31FEB» no existe: mejor sin dato que una fecha corrida.
  return f.getUTCDate() === Number(dia) && f.getUTCMonth() === m ? f.toISOString().slice(0, 10) : null;
}
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

// Periodo que dice el encabezado del rol: { inicio, fin } o null si no se lee. El
// documento trae otros periodos (vacaciones, descansos médicos), así que solo vale el
// que va seguido del horario del servicio o, en su defecto, uno de un día para otro.
export function periodoDelRol(texto) {
  const limpio = String(texto || "").toUpperCase().replace(/\s+/g, " ");
  let respaldo = null;
  for (const m of limpio.matchAll(PERIODO)) {
    const inicio = fechaIso(m[1], m[2], m[3]);
    const fin = fechaIso(m[4], m[5], m[6]);
    if (!inicio || !fin || fin < inicio) continue;
    const horario = /^\W{0,3}0?7:00\s*A\s*0?7:00/.test(limpio.slice(m.index + m[0].length, m.index + m[0].length + 24));
    if (horario) return { inicio, fin };
    if (!respaldo && diasEntre(inicio, fin) <= 1) respaldo = { inicio, fin };
  }
  return respaldo;
}

// El día que lleva el nombre del archivo, para cuando el documento no se deja leer: «19- ROL DE SERVICIO DEL
// 19 DE SET … .pdf», «04- 2026-12-04 ROL.pdf», «ROL_DE_SERVICIO_02DIC26.pdf». Casi nunca trae el año: se
// toma el último 19 de setiembre que no esté a más de un mes (el rol se prepara con pocos días).
const DIA_CON_LETRAS = new RegExp("(?:^|\\D)(\\d{1,2})[\\s.-]*(?:DE\\s+)?(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|SET|OCT|NOV|DIC)"
  + "(?:RO|RERO|ZO|IL|O|IO|STO|TIEMBRE|IEMBRE|UBRE)?\\.?(?![A-Z])(?:[\\s.-]*(?:DEL?\\s+)?(20\\d\\d|\\d\\d)(?!\\d))?");
export function fechaDelNombre(nombre, hoy) {
  const texto = String(nombre || "").toUpperCase().replace(/_/g, " ");
  const ordenada = texto.match(/(?:^|\D)(20\d\d)-(\d\d)-(\d\d)(?!\d)/);
  if (ordenada) return fechaIso(ordenada[3], MESES[ordenada[2] - 1], ordenada[1]);
  const conNumeros = texto.match(/(?:^|\D)(\d{1,2})[-./](\d{1,2})[-./](20\d\d|\d\d)(?!\d)/);
  if (conNumeros) return fechaIso(conNumeros[1], MESES[conNumeros[2] - 1], conNumeros[3]);
  const conLetras = texto.match(DIA_CON_LETRAS);
  if (!conLetras) return null;
  const [, dia, mes, anio] = conLetras;
  if (anio) return fechaIso(dia, mes, anio);
  const este = Number(hoy.slice(0, 4));
  for (const posible of [este + 1, este, este - 1]) {
    const fecha = fechaIso(dia, mes, posible);
    if (fecha && diasEntre(hoy, fecha) <= 31) return fecha;
  }
  return null;
}

// Leer el encabezado cuesta poco, pero se consulta por cada día y cada rol.
const leidos = new WeakMap();
function periodoDeDocumento(rol) {
  if (!leidos.has(rol)) leidos.set(rol, periodoDelRol(rol.texto_extraido));
  return leidos.get(rol);
}

// ¿Este rol es el del servicio en que ocurrió la falta? El último día solo cuenta para
// la madrugada, antes del relevo de las 07:00.
export function rolCorrespondeA(rol, fecha, hora = "") {
  if (!rol?.fecha || !fecha) return false;
  const { inicio, fin } = periodoDeDocumento(rol) || { inicio: rol.fecha, fin: rol.fecha_fin || rol.fecha };
  if (fecha === inicio) return !(hora && hora < "06:00" && fin > inicio);
  if (fecha > inicio && fecha < fin) return true;
  return fecha === fin && !!hora && hora < "06:00";
}

export function rolParaFecha(roles, fecha, hora = "") {
  const sirven = (roles || []).filter((r) => rolCorrespondeA(r, fecha, hora));
  // Si el mismo rol está dos veces (una con la fecha mal escrita), el bien fechado.
  return sirven.find((r) => r.fecha === fecha) || sirven[0] || null;
}

// Fecha que dice el documento cuando no es la que se guardó; null si coinciden o no se
// puede leer. Es lo que se avisa en la pestaña Roles.
export function fechaCorrectaDelRol(rol) {
  const doc = rol && periodoDeDocumento(rol);
  return doc && doc.inicio !== rol.fecha ? doc.inicio : null;
}

// Cómo figura una persona en el rol, leyendo lo que sigue a sus apellidos hasta la
// fila siguiente: "falto" (el rubro de faltos anota «FALTO DESDE EL...» o la nota
// informativa), "otro" (tiene un puesto u otra novedad), "no_figura" o "sin_texto".
// El Informe Administrativo solo puede afirmar que el rol la consigna como falta si
// el rol lo dice.
const FILA_SIGUIENTE = /\s\d{1,3}\s+(?:S[1-3SB]|ST[1-3]|ALFZ|TNTE|CAP|MAY|CMDTE|CRNL)\.?\s+PNP\b/;
export function comoFiguraEnRol(rol, apellidos) {
  const texto = textoPlano(rol?.texto_extraido);
  const buscado = textoPlano(apellidos);
  if (!texto) return "sin_texto";
  if (!buscado) return "no_figura";
  let encontrado = false;
  for (let i = texto.indexOf(buscado); i >= 0; i = texto.indexOf(buscado, i + 1)) {
    encontrado = true;
    const resto = texto.slice(i + buscado.length, i + buscado.length + 400);
    const corte = resto.search(FILA_SIGUIENTE);
    const tramo = (corte < 0 ? resto : resto.slice(0, corte)).split(/MOTOCICLETAS INOP|VEHICULOS? INOP/)[0];
    if (/\bFALT[OA]\b|\bNOTA INFORMATIVA\b/.test(tramo)) return "falto";
  }
  return encontrado ? "otro" : "no_figura";
}
function textoPlano(texto) {
  return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
}
