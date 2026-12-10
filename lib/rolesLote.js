// Subida de roles de servicio en lote: reconocer la fecha de cada rol sin que
// el usuario la escriba. Funciones puras (sin DOM ni red), probadas con
// `node --test lib/rolesLote.test.js`.
//
// De dónde sale la fecha, en este orden:
//   1. El encabezado del rol: "DEL 10SET26 AL 11SET26 (07:00 A 07:00 HRS.)".
//      Solo se acepta un periodo "DEL ... AL ...": una fecha suelta del
//      encabezado puede ser la de la firma ("Ventanilla, 09 de setiembre") y
//      no la del servicio. Tampoco se miran las NOVEDADES del final, que traen
//      periodos de vacaciones o descansos de otras fechas.
//   2. La IA (la app la consulta solo si el paso 1 no dio fecha).
//   3. El nombre del archivo ("2026-09-10.pdf", "ROL 10SET26.pdf"...).
// Si nada funciona, la fila queda "sin fecha" y el usuario la escribe.

const MESES = {
  ENE: 1, ENERO: 1,
  FEB: 2, FEBRERO: 2,
  MAR: 3, MARZO: 3,
  ABR: 4, ABRIL: 4,
  MAY: 5, MAYO: 5,
  JUN: 6, JUNIO: 6,
  JUL: 7, JULIO: 7,
  AGO: 8, AGOSTO: 8,
  SET: 9, SEP: 9, SETIEMBRE: 9, SEPTIEMBRE: 9,
  OCT: 10, OCTUBRE: 10,
  NOV: 11, NOVIEMBRE: 11,
  DIC: 12, DICIEMBRE: 12,
};

// Cuánto texto del principio se considera "encabezado".
const LARGO_ENCABEZADO = 1500;
// Un rol cubre un día (24 h) o unos pocos; más que esto es una lectura errada.
const DIAS_MAXIMOS_ROL = 31;

const DIA_MS = 86400000;

function sinTildes(s) {
  return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// "YYYY-MM-DD" si es una fecha real de calendario (y de un año razonable).
export function fechaValida(anio, mes, dia) {
  anio = Number(anio); mes = Number(mes); dia = Number(dia);
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || !Number.isInteger(dia)) return null;
  if (anio < 100) anio += 2000;
  if (anio < 2020 || anio > 2100) return null;
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  if (d.getUTCFullYear() !== anio || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return d.toISOString().slice(0, 10);
}

export function esFechaIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  return !!m && fechaValida(m[1], m[2], m[3]) === s;
}

function mesDe(palabra) {
  // El OCR a veces cambia la O por un cero ("0CT", "N0V").
  const p = sinTildes(palabra).toUpperCase().replace(/0/g, "O");
  return MESES[p] || null;
}

// Todas las fechas de un texto, con su posición:
// "10SET26", "10 SET 2026", "10 de setiembre de 2026", "10/09/2026", "2026-09-10".
export function fechasEnTexto(texto) {
  const t = sinTildes(texto).toUpperCase();
  const halladas = [];
  const patrones = [
    // 2026-09-10 / 2026_09_10 / 20260910
    { re: /(?<!\d)(20\d{2})[-_.\/]?(\d{2})[-_.\/]?(\d{2})(?!\d)/g, f: (m) => fechaValida(m[1], m[2], m[3]) },
    // 10/09/2026, 10-09-26, 10.09.2026
    { re: /(?<!\d)(\d{1,2})[-_.\/](\d{1,2})[-_.\/](\d{4}|\d{2})(?!\d)/g, f: (m) => fechaValida(m[3], m[2], m[1]) },
    // 10SET26, 10 SET 2026, 10 DE SETIEMBRE DEL 2026, 10-SET-2026
    {
      re: /(?<!\d)(\d{1,2})[\s\-_.]*(?:DE\s+)?([A-Z0]{3,10})\.?[\s\-_.]*(?:DEL?\s+)?(\d{4}|\d{2})(?!\d)/g,
      f: (m) => { const mes = mesDe(m[2]); return mes ? fechaValida(m[3], mes, m[1]) : null; },
    },
  ];
  for (const { re, f } of patrones) {
    for (const m of t.matchAll(re)) {
      const fecha = f(m);
      if (fecha) halladas.push({ fecha, inicio: m.index, fin: m.index + m[0].length });
    }
  }
  // Ordenadas por posición; si dos patrones leen el mismo trozo, una sola vez.
  halladas.sort((a, b) => a.inicio - b.inicio);
  return halladas.filter((h, i) => i === 0 || h.inicio >= halladas[i - 1].fin);
}

function diasEntre(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DIA_MS);
}

// Periodo del encabezado del rol: { inicio, fin } o null.
// fin es null cuando el rol es de un solo día.
export function periodoDelEncabezado(texto) {
  const cabeza = String(texto || "").slice(0, LARGO_ENCABEZADO);
  const t = sinTildes(cabeza).toUpperCase();
  const fechas = fechasEnTexto(cabeza);
  for (let i = 0; i + 1 < fechas.length; i++) {
    const a = fechas[i];
    const b = fechas[i + 1];
    const antes = t.slice(Math.max(0, a.inicio - 12), a.inicio);
    const entre = t.slice(a.fin, b.inicio);
    if (!/\b(DEL|DESDE|DE)\s*$/.test(antes)) continue;
    if (!/^\s*(AL|A|HASTA|-)\s*$/.test(entre)) continue;
    // Un periodo de vacaciones, descanso o permiso no es el del rol.
    const alrededor = t.slice(Math.max(0, a.inicio - 60), b.fin + 60);
    if (/VACACION|DESCANSO|PERMISO|LICENCIA|SUSPENSION|FRANCO|\bDIAS?\b/.test(alrededor)) continue;
    const dias = diasEntre(a.fecha, b.fecha);
    if (dias < 0 || dias > DIAS_MAXIMOS_ROL) continue;
    return { inicio: a.fecha, fin: dias === 0 ? null : b.fecha };
  }
  return null;
}

// Fecha escrita en el nombre del archivo, o null.
export function fechaDelNombre(nombre) {
  const base = String(nombre || "").replace(/\.[a-z0-9]{2,5}$/i, "");
  const fechas = fechasEnTexto(base);
  return fechas.length ? fechas[0].fecha : null;
}

// Decide la fecha de un rol. `ia` es la respuesta de la IA
// ({ fecha_rol_inicio, fecha_rol_fin }) o null si no se consultó o falló.
// Devuelve { fecha, fechaFin, origen } con origen "encabezado" | "ia" |
// "nombre" | null (sin fecha: la escribe el usuario).
export function detectarFechaRol({ texto, nombre, ia } = {}) {
  const enc = periodoDelEncabezado(texto);
  if (enc) return { fecha: enc.inicio, fechaFin: enc.fin, origen: "encabezado" };

  const iaIni = ia?.fecha_rol_inicio;
  if (esFechaIso(iaIni)) {
    let fin = esFechaIso(ia?.fecha_rol_fin) ? ia.fecha_rol_fin : null;
    if (fin) {
      const dias = diasEntre(iaIni, fin);
      if (dias <= 0 || dias > DIAS_MAXIMOS_ROL) fin = null;
    }
    return { fecha: iaIni, fechaFin: fin, origen: "ia" };
  }

  const delNombre = fechaDelNombre(nombre);
  if (delNombre) return { fecha: delNombre, fechaFin: null, origen: "nombre" };

  return { fecha: null, fechaFin: null, origen: null };
}

// Si hace falta preguntarle a la IA (el encabezado no dio fecha).
export function necesitaIA(texto) {
  return !periodoDelEncabezado(texto);
}

export const TEXTO_ORIGEN = {
  encabezado: "leída del encabezado del rol",
  ia: "leída por la IA del encabezado",
  nombre: "tomada del nombre del archivo — verifíquela",
};

// Revisa el lote antes de guardar. Cada fila: { nombre, fecha, error? }.
// `fechasGuardadas` son las fechas que ya tienen rol en la biblioteca.
// Devuelve filas nuevas con `estado`: "listo" | "reemplaza" | "sin_fecha" |
// "repetido" | "error", y `motivo` en palabras sencillas.
export function revisarLote(filas, fechasGuardadas = []) {
  const guardadas = new Set(fechasGuardadas);
  const cuenta = new Map();
  for (const f of filas) if (!f.error && esFechaIso(f.fecha)) cuenta.set(f.fecha, (cuenta.get(f.fecha) || 0) + 1);
  return filas.map((f) => {
    if (f.error) return { ...f, estado: "error", motivo: f.error };
    if (!esFechaIso(f.fecha)) return { ...f, estado: "sin_fecha", motivo: "No se reconoció la fecha: escríbala." };
    if (cuenta.get(f.fecha) > 1) return { ...f, estado: "repetido", motivo: "Hay otro archivo con la misma fecha en este lote: quite uno o corrija la fecha." };
    if (guardadas.has(f.fecha)) return { ...f, estado: "reemplaza", motivo: "Ya hay un rol guardado para esa fecha: se reemplazará." };
    return { ...f, estado: "listo", motivo: "" };
  });
}

// Filas que se pueden guardar.
export function filasParaGuardar(revisadas) {
  return revisadas.filter((f) => f.estado === "listo" || f.estado === "reemplaza");
}
