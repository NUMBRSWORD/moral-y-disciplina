// Sin red, para poder probarla (tests/testigo-acta.test.mjs).

/**
 * El testigo: el administrador más antiguo que figure en el padrón.
 * `cips`: los de los administradores, del más antiguo al más nuevo. `padron`: sus fichas, en cualquier orden.
 */
export function elegirTestigo(cips, padron) {
  for (const cip of cips) {
    const ficha = (padron || []).find((e) => String(e.cip ?? "").trim() === cip);
    if (ficha) return ficha;
  }
  return null;
}
