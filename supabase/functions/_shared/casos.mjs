// Reglas que comparten los avisos del celular, las alertas de la mañana y la ficha de
// Telegram. Sin red, para poder probarlas (tests/avisos-servidor.test.mjs).

/**
 * CIP de una cuenta, como lo decide cip_actual() en la base: el guardado en el perfil o, en
 * las cuentas antiguas, el que va delante de @moralydisciplina.local. Los avisos lo buscaban
 * solo en el perfil, donde ninguna cuenta lo tiene, y no le llegaban a nadie.
 */
export function cipDelPerfil(perfil) {
  const cip = String(perfil?.cip || "").trim();
  if (cip) return cip;
  const [usuario, dominio] = String(perfil?.email || "").trim().toLowerCase().split("@");
  return dominio === "moralydisciplina.local" ? usuario : "";
}

/** G39 y MG32 no llevan Imputación: se remiten con un Informe Administrativo. */
export const esGrave = (codigo) => /^\s*M?G\s*\d/i.test(String(codigo || ""));

/** Consulta paginada y ordenada por el llamante; nunca disimula errores como lista vacía. */
export async function leerPaginas(consulta) {
  const filas = [];
  for (let desde = 0; ; desde += 100) {
    const { data, error } = await consulta(desde, desde + 99);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("Respuesta de consulta inválida");
    filas.push(...data);
    if (data.length < 100) return filas;
  }
}
