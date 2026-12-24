// Ficha del caso dentro de Telegram (Mini App del bot). Sin sesión de la
// página: la identidad la da Telegram (initData firmado) y la comprueba la
// función ficha-telegram. Todo el texto se pinta con textContent.
import { SUPABASE_URL } from "./config.js";
import { TONOS, contarTonos, filtrarCasos, ordenarPorUrgencia, textoConteo, tonoDe } from "./lib/fichaLista.js";

const tg = window.Telegram?.WebApp;
const caja = document.getElementById("contenido");
const params = new URLSearchParams(location.search);
// El servidor firma los enlaces de los documentos por 10 minutos: pasado este
// tiempo, al tocar un documento se piden enlaces nuevos antes de abrirlo.
const VIDA_ENLACES_MS = 9 * 60 * 1000;
const soporta = (version) => !!tg?.isVersionAtLeast?.(version);

// Lo que se recuerda entre pantallas: la lista (con su búsqueda y su posición)
// y la ficha abierta. «turno» descarta respuestas que llegan tarde.
const lista = { casos: null, admin: false, texto: "", tono: "", scroll: 0 };
let fichaAbierta = null;
let turno = 0;

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined && texto !== null) e.textContent = texto;
  return e;
}
function boton(clase, texto, accion) {
  const b = el("button", clase, texto);
  b.type = "button";
  if (accion) b.addEventListener("click", accion);
  return b;
}
function decorativo(e) {
  e.setAttribute("aria-hidden", "true");
  return e;
}

function vibrar(tipo) {
  if (!soporta("6.1")) return;
  try {
    if (tipo) tg.HapticFeedback.notificationOccurred(tipo);
    else tg.HapticFeedback.selectionChanged();
  } catch { /* sin vibración */ }
}

// Botón «atrás» de Telegram (arriba, junto al título). En versiones viejas de
// Telegram que no lo tienen, devuelve uno para poner en la página.
let alVolver = null;
function atras(accion) {
  if (soporta("6.1")) {
    if (alVolver) tg.BackButton.offClick(alVolver);
    alVolver = accion;
    if (accion) { tg.BackButton.onClick(accion); tg.BackButton.show(); } else tg.BackButton.hide();
    return null;
  }
  return accion ? boton("volver", "← Lista de casos", accion) : null;
}

let ocultarFlotante = null;
function avisar(texto) {
  let f = document.getElementById("avisoFlotante");
  if (!f) {
    f = el("div", "flotante");
    f.id = "avisoFlotante";
    f.setAttribute("role", "status");
    document.body.append(f);
  }
  f.textContent = texto;
  f.hidden = false;
  clearTimeout(ocultarFlotante);
  ocultarFlotante = setTimeout(() => { f.hidden = true; }, 3500);
}

function cargando() {
  const bloques = [];
  for (let i = 0; i < 5; i++) bloques.push(decorativo(el("div", "esqueleto")));
  caja.setAttribute("aria-busy", "true");
  caja.replaceChildren(...bloques);
}
function aviso(icono, texto, acciones = []) {
  caja.removeAttribute("aria-busy");
  const a = el("div", "aviso");
  if (icono) a.append(decorativo(el("span", "grande", icono)));
  a.append(el("p", "", texto));
  if (acciones.length) {
    const fila = el("div", "acciones-aviso");
    fila.append(...acciones);
    a.append(fila);
  }
  caja.replaceChildren(a);
}
function fallo(error, reintentar, volver) {
  vibrar("error");
  const acciones = [boton("boton", "Reintentar", () => { vibrar(); reintentar(); })];
  if (volver) acciones.push(boton("boton secundario", "Lista de casos", volver));
  else if (tg?.close) acciones.push(boton("boton secundario", "Cerrar", () => tg.close()));
  aviso("⚠️", error.message, acciones);
}

async function pedir(cuerpo) {
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/ficha-telegram`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: tg.initData, ...cuerpo }),
    });
  } catch {
    throw new Error("No hay conexión. Revise su internet y vuelva a intentar.");
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(datos.error || "No se pudo cargar la ficha.");
  return datos;
}

// ---------- Lista de casos ----------

function filaCaso(c) {
  const b = boton(`caso tono-${tonoDe(c)}`, "", () => {
    vibrar();
    lista.scroll = window.scrollY;
    cargarFicha(c.id, true);
  });
  const cuerpo = el("span", "cuerpo");
  cuerpo.append(el("strong", "", c.persona),
    el("span", "meta", [c.fecha && `Falta del ${c.fecha}`, c.codigo || "sin código"].filter(Boolean).join(" · ")),
    el("span", "estado-texto", c.estado?.texto || ""));
  b.append(decorativo(el("span", "barra")), cuerpo, decorativo(el("span", "flecha", "›")));
  return b;
}

function pintarLista() {
  atras(null);
  caja.removeAttribute("aria-busy");
  const casos = lista.casos || [];
  const cabecera = el("div", "cabecera-lista");
  cabecera.append(el("h1", "", lista.admin ? "Casos abiertos" : "Mis casos abiertos"),
    boton("actualizar", "↻ Actualizar", () => { vibrar(); cargarLista(); }));
  if (!casos.length) {
    const vacio = el("div", "aviso");
    vacio.append(decorativo(el("span", "grande", "✅")), el("p", "", lista.admin ? "No hay casos abiertos." : "No tiene casos abiertos."));
    caja.replaceChildren(cabecera, vacio);
    return;
  }

  const cuenta = contarTonos(casos);
  const contadores = el("div", "contadores");
  contadores.setAttribute("role", "group");
  contadores.setAttribute("aria-label", "Ver por estado");
  const opciones = [{ tono: "", etiqueta: "Todos", n: casos.length },
    ...TONOS.filter((t) => cuenta[t.tono]).map((t) => ({ ...t, n: cuenta[t.tono] }))];
  if (lista.tono && !cuenta[lista.tono]) lista.tono = "";
  for (const o of opciones) {
    const chip = boton(`chip${o.tono ? ` tono-${o.tono}` : ""}`, "", () => {
      vibrar();
      lista.tono = o.tono;
      refrescar();
    });
    chip.dataset.tono = o.tono;
    chip.append(el("span", "", o.etiqueta), el("b", "", String(o.n)));
    contadores.append(chip);
  }

  const buscar = el("label", "buscar");
  const entrada = el("input");
  entrada.type = "search";
  entrada.placeholder = "Buscar por nombre, código o fecha";
  entrada.autocomplete = "off";
  entrada.spellcheck = false;
  entrada.enterKeyHint = "search";
  entrada.setAttribute("aria-label", "Buscar un caso");
  entrada.value = lista.texto;
  entrada.addEventListener("input", () => { lista.texto = entrada.value; refrescar(); });
  // «Buscar» en el teclado del celular lo cierra para ver los resultados.
  entrada.addEventListener("keydown", (e) => { if (e.key === "Enter") entrada.blur(); });
  buscar.append(entrada);

  const conteo = el("p", "conteo");
  conteo.setAttribute("aria-live", "polite");
  const contenedor = el("div", "lista");

  function refrescar() {
    const visibles = ordenarPorUrgencia(filtrarCasos(casos, lista));
    for (const chip of contadores.children) chip.setAttribute("aria-pressed", String(chip.dataset.tono === lista.tono));
    conteo.textContent = textoConteo(visibles.length, casos.length);
    if (visibles.length) {
      contenedor.replaceChildren(...visibles.map(filaCaso));
      return;
    }
    const vacio = el("p", "vacio-lista", "Ningún caso coincide con la búsqueda.");
    vacio.append(boton("boton secundario", "Ver todos", () => {
      vibrar();
      lista.texto = "";
      lista.tono = "";
      entrada.value = "";
      refrescar();
    }));
    contenedor.replaceChildren(vacio);
  }
  refrescar();

  const partes = [cabecera, contadores, buscar, conteo, contenedor];
  partes.push(el("p", "meta pie", casos.length >= 40
    ? "Se muestran los 40 casos abiertos más recientes, primero los que hay que atender."
    : "Primero los casos que hay que atender."));
  caja.replaceChildren(...partes);
}

async function cargarLista() {
  const mio = ++turno;
  fichaAbierta = null;
  atras(null);
  cargando();
  try {
    const datos = await pedir({});
    if (mio !== turno) return;
    lista.casos = datos.lista || [];
    lista.admin = !!datos.admin;
    pintarLista();
  } catch (e) {
    if (mio === turno) fallo(e, cargarLista);
  }
}

// Volver de una ficha a la lista: si ya estaba cargada se muestra al instante,
// donde se había quedado; «Actualizar» la pide de nuevo.
function volverALista() {
  vibrar();
  if (!lista.casos) { cargarLista(); return; }
  ++turno;
  fichaAbierta = null;
  pintarLista();
  window.scrollTo(0, lista.scroll);
}

// ---------- Ficha del caso ----------

function lineaDeTiempo(hitos, tono) {
  const ol = el("ol", "linea-tiempo");
  // El paso que sigue es el primero sin fecha después del último hecho; los que
  // quedaron atrás sin fecha (un descargo que no llegó) no se marcan pendientes.
  let ultimoHecho = -1;
  hitos.forEach((h, i) => { if (h.hecho) ultimoHecho = i; });
  const siguiente = hitos[ultimoHecho + 1] && !hitos[ultimoHecho + 1].hecho ? ultimoHecho + 1 : -1;
  hitos.forEach((h, i) => {
    const clase = h.hecho ? "hecho" : i === siguiente ? `pendiente actual tono-${tono}` : "pendiente";
    const li = el("li", `hito ${clase}`);
    const texto = el("span", "");
    texto.append(el("span", "titulo", h.titulo));
    if (h.detalle) texto.append(el("span", "detalle", h.detalle));
    const fecha = h.fecha || (i === siguiente ? "siguiente" : i < ultimoHecho ? "—" : "pendiente");
    li.append(decorativo(el("span", "marca", h.hecho ? "✓" : "")), texto, el("span", "fecha", fecha));
    ol.append(li);
  });
  return ol;
}

function pintarFicha(f, conVolver) {
  caja.removeAttribute("aria-busy");
  const tono = tonoDe(f);
  const partes = [];
  const volver = atras(conVolver ? volverALista : null);
  if (volver) partes.push(volver);

  const cabecera = el("section", "tarjeta cabecera-ficha");
  cabecera.append(el("span", `estado tono-${tono}`, f.estado?.texto || ""), el("h1", "", f.persona));
  if (f.cip || f.numero) {
    // Los números se seleccionan enteros con un toque largo, para copiarlos.
    const meta = el("p", "meta");
    if (f.cip) meta.append("CIP ", el("span", "copiable", f.cip));
    if (f.cip && f.numero) meta.append(" · ");
    if (f.numero) meta.append("Nota N.º ", el("span", "copiable", f.numero));
    cabecera.append(meta);
  }
  partes.push(cabecera);

  const tramite = el("section", "tarjeta");
  tramite.append(el("h2", "", "Trámite"), lineaDeTiempo(f.hitos || [], tono));
  partes.push(tramite);

  const filas = [["Código", f.codigo], ["Constató", f.oficial], ["Sanción", f.sancion]].filter(([, v]) => v);
  if (filas.length) {
    const datos = el("section", "tarjeta");
    const dl = el("dl", "datos");
    for (const [k, v] of filas) dl.append(el("dt", "", k), el("dd", "", v));
    datos.append(el("h2", "", "Datos"), dl);
    partes.push(datos);
  }

  if (f.archivos?.length) {
    const docs = el("section", "tarjeta");
    docs.append(el("h2", "", `Documentos (${f.archivos.length})`));
    f.archivos.forEach((a, i) => {
      const b = boton("doc", "", () => abrirDocumento(i, a.titulo));
      const cuerpo = el("span", "cuerpo");
      cuerpo.append(el("span", "titulo", a.titulo));
      if (a.fecha) cuerpo.append(el("span", "meta", a.fecha));
      b.append(decorativo(el("span", "icono", "📄")), cuerpo, el("span", "abrir", "Abrir"));
      docs.append(b);
    });
    docs.append(el("p", "meta pie", "Para cambiar algo del caso, use el bot o la página."));
    partes.push(docs);
  }

  if (!conVolver) partes.push(boton("enlace-lista", "Ver la lista de casos ›", () => { vibrar(); cargarLista(); }));
  caja.replaceChildren(...partes);
}

async function cargarFicha(id, conVolver = false) {
  const mio = ++turno;
  atras(conVolver ? volverALista : null);
  cargando();
  window.scrollTo(0, 0);
  try {
    const { ficha } = await pedir({ id });
    if (mio !== turno) return;
    fichaAbierta = { id, archivos: ficha.archivos || [], cargadaEn: Date.now() };
    pintarFicha(ficha, conVolver);
  } catch (e) {
    if (mio === turno) fallo(e, () => cargarFicha(id, conVolver), conVolver ? volverALista : null);
  }
}

async function abrirDocumento(i, titulo) {
  vibrar();
  const abierta = fichaAbierta;
  if (!abierta) return;
  if (Date.now() - abierta.cargadaEn > VIDA_ENLACES_MS) {
    avisar("Renovando el enlace…");
    try {
      const { ficha } = await pedir({ id: abierta.id });
      if (fichaAbierta !== abierta) return;
      abierta.archivos = ficha.archivos || [];
      abierta.cargadaEn = Date.now();
    } catch (e) {
      avisar(e.message);
      return;
    }
  }
  const a = abierta.archivos.find((x, j) => j === i && x.titulo === titulo) || abierta.archivos.find((x) => x.titulo === titulo);
  if (!a) { avisar("Ese documento ya no está disponible."); return; }
  tg.openLink(a.url);
}

// ---------- Inicio ----------

if (!tg?.initData) {
  aviso("🤖", "Abra esta ficha desde el bot de Telegram de Moral y Disciplina.");
} else {
  tg.ready();
  tg.expand();
  if (soporta("6.1")) {
    try { tg.setHeaderColor("secondary_bg_color"); tg.setBackgroundColor("secondary_bg_color"); } catch { /* colores por defecto */ }
  }
  const id = params.get("id");
  if (id) cargarFicha(id); else cargarLista();
}
