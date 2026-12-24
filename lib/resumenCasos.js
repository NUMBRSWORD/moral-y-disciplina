// Lo que se le da a la IA para el «Resumen ejecutivo». Las cuentas las hace la web: la IA se
// equivoca al contar cientos de casos, y mandarle la lista entera costaba más, tardaba más y
// sacaba del país más datos de los necesarios. Ella solo redacta. Funciones puras.

// Con más casos nombrados deja de ser un resumen, y no cabe en el modelo de la oficina.
export const MAXIMO_URGENTES = 25;

function contar(valores, clave) {
  const cuentas = new Map();
  for (const valor of valores) cuentas.set(valor, (cuentas.get(valor) || 0) + 1);
  return [...cuentas].map(([valor, casos]) => ({ [clave]: valor, casos })).sort((a, b) => b.casos - a.casos);
}

/**
 * `etapas`: la etapa de cada caso, una por caso. `pendientes`: lo que hay que hacer, ya en
 * orden de urgencia ({ investigado, accion, codigo, fecha_falta, vence }).
 */
export function datosDelResumen(etapas = [], pendientes = [], maximo = MAXIMO_URGENTES) {
  return {
    total: etapas.length,
    por_etapa: contar(etapas, "etapa"),
    pendientes_total: pendientes.length,
    por_accion: contar(pendientes.map((p) => p.accion), "accion"),
    urgentes: pendientes.slice(0, maximo),
  };
}
