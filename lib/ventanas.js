// Comportamiento común de las ventanas que se abren sobre la página: Escape las cierra,
// el tabulador no se sale de ellas y, al cerrarlas, se vuelve al botón que las abrió.
// Antes Escape solo servía en una de las quince y el tabulador seguía por la página de atrás.
//
// Cerrar es siempre pulsar su ✕: cada ventana ya sabe qué limpiar, y si la ✕ está apagada
// (se está guardando) o escondida (el cambio de clave obligatorio), la ventana no se cierra.

const ENFOCABLES = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex="0"]';
export const AVISO_AL_CERRAR = "¿Cerrar esta ventana? Lo que no haya guardado se perderá.";

/** Adónde llevar el foco con el tabulador; null si el navegador puede seguir por su cuenta. */
export function siguienteFoco(elementos, actual, haciaAtras = false) {
  if (!elementos.length) return null;
  const primero = elementos[0], ultimo = elementos[elementos.length - 1];
  const i = elementos.indexOf(actual);
  if (haciaAtras) return i <= 0 ? ultimo : null;
  return i < 0 || i === elementos.length - 1 ? primero : null;
}

const seVe = (el) => !!el?.isConnected && el.getClientRects().length > 0;

/**
 * Se llama una vez, con la página ya cargada. `confirmar(texto)` pregunta antes de cerrar
 * con Escape una ventana en la que la persona ya escribió o eligió algo.
 */
export function prepararVentanas(documento, confirmar) {
  const ventanas = [...documento.querySelectorAll(".modal-overlay")].filter((v) => v.querySelector(".modal"));
  const abierta = new Set();
  const conDatos = new Set();
  let ultimoFuera = null; // lo último que tuvo el foco en la página, casi siempre el botón que la abrió

  const deArriba = () => ventanas.filter((v) => !v.classList.contains("hidden")).at(-1) || null;

  for (const ventana of ventanas) {
    const caja = ventana.querySelector(".modal"), titulo = caja.querySelector("h2, h3");
    caja.tabIndex = -1; // recibe el foco al abrir, y no una casilla: en el celular saldría el teclado
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-modal", "true");
    if (titulo && !caja.hasAttribute("aria-labelledby")) {
      titulo.id ||= `${ventana.id}Titulo`;
      caja.setAttribute("aria-labelledby", titulo.id);
    }
    // «isTrusted»: lo que rellena la propia página no cuenta como escrito por la persona.
    const anotar = (e) => { if (e.isTrusted) conDatos.add(ventana); };
    ventana.addEventListener("input", anotar);
    ventana.addEventListener("change", anotar);
  }

  const alCambiar = (ventana) => {
    const visible = !ventana.classList.contains("hidden");
    if (visible === abierta.has(ventana)) return;
    if (visible) {
      abierta.add(ventana);
      conDatos.delete(ventana);
      if (!ventana.contains(documento.activeElement)) ventana.querySelector(".modal").focus({ preventScroll: true });
      return;
    }
    abierta.delete(ventana);
    const activo = documento.activeElement;
    if (activo && activo !== documento.body && !ventana.contains(activo)) return; // ya está en otra cosa
    const debajo = deArriba()?.querySelector(".modal");
    const menu = ultimoFuera?.closest("details")?.querySelector("summary");
    (debajo || [ultimoFuera, menu].find(seVe))?.focus({ preventScroll: true });
  };
  const observador = new MutationObserver((cambios) => new Set(cambios.map((c) => c.target)).forEach(alCambiar));
  ventanas.forEach((v) => { alCambiar(v); observador.observe(v, { attributes: true, attributeFilter: ["class"] }); });

  documento.addEventListener("focusin", (e) => {
    if (!e.target.closest?.(".modal-overlay")) ultimoFuera = e.target;
  });

  // Antes que los demás (true): si encima está abierto el buscador, Escape cierra solo ese.
  documento.addEventListener("keydown", (e) => {
    if ((e.key !== "Escape" && e.key !== "Tab") || e.isComposing) return;
    if (documento.querySelector(".palette-overlay:not(.hidden)")) return;
    const ventana = deArriba();
    if (!ventana) return;
    if (e.key === "Tab") {
      const elementos = [...ventana.querySelectorAll(ENFOCABLES)].filter((el) => !el.disabled && seVe(el));
      const destino = siguienteFoco(elementos, documento.activeElement, e.shiftKey);
      if (destino) { e.preventDefault(); destino.focus(); }
      return;
    }
    const cerrar = ventana.querySelector(".modal-header button");
    if (!cerrar || cerrar.disabled || !seVe(cerrar)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!conDatos.has(ventana) || confirmar(AVISO_AL_CERRAR)) cerrar.click();
  }, true);
}
