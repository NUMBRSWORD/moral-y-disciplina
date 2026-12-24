// «Ir a este paso»: a qué parte de la ficha de un caso lleva el botón del
// recuadro «Siguiente paso» (en celular la ficha mide varias pantallas).
// Cada clave tiene una lista de selectores y vale el primero que exista en la
// ficha: algunas secciones solo las ve el administrador o aparecen en ciertas
// etapas. Si no existe ninguno, el botón no se muestra.
export const DESTINOS_PASO = Object.freeze({
  datos: ["#codigoInfraccionForm"],
  notas: ["#notasCasoForm"],
  reincorporacion: ['[data-paso="reincorporacion"]'],
  firma: ["#notificacionForm", '[data-paso="acta"]'],
  descargo: ["#descargoForm", '[data-paso="acta"]'],
  acta: ['[data-paso="acta"]'],
  evaluacion: ["#sancionForm", '[data-paso="orden"]'],
  orden: ['[data-paso="orden"]'],
  archivo: ['[data-paso="archivo"]'],
  informe: ['[data-paso="informe"]'],
  cargo: ['[data-paso="cargo"]'],
  expediente: ['[data-paso="expediente"]'],
  cierre: ['[data-paso="cierre"]', '[data-paso="expediente"]'],
  folder: ["#archivoCaso"],
});

// `raiz`: cualquier objeto con querySelector (el contenedor de la ficha).
export function buscarDestino(raiz, clave) {
  if (!raiz?.querySelector || !Object.hasOwn(DESTINOS_PASO, clave)) return null;
  for (const selector of DESTINOS_PASO[clave]) {
    const el = raiz.querySelector(selector);
    if (el) return el;
  }
  return null;
}

// Hasta dónde bajar la página para que el destino quede justo debajo de la
// barra fija de arriba (dentro de la app Android está oculta: alto 0).
export function posicionDestino({ topDestino, scrollActual, altoBarra = 0, margen = 12 }) {
  return Math.max(0, Math.round(topDestino + scrollActual - altoBarra - margen));
}
