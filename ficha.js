// Ficha del caso dentro de Telegram (Mini App del bot). Sin sesión de la
// página: la identidad la da Telegram (initData firmado) y la comprueba la
// función ficha-telegram. Todo el texto se pinta con textContent.
import { SUPABASE_URL } from "./config.js";

const tg = window.Telegram?.WebApp;
const caja = document.getElementById("contenido");
const params = new URLSearchParams(location.search);

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined && texto !== null) e.textContent = texto;
  return e;
}
function aviso(texto) {
  caja.replaceChildren(el("p", "aviso", texto));
}

async function pedir(cuerpo) {
  const r = await fetch(`${SUPABASE_URL}/functions/v1/ficha-telegram`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ initData: tg.initData, ...cuerpo }),
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(datos.error || "No se pudo cargar la ficha.");
  return datos;
}

function pintarFicha(f, conVolver) {
  const partes = [];
  if (conVolver) {
    const b = el("button", "volver", "← Mis casos");
    b.addEventListener("click", () => cargarLista());
    partes.push(b);
  }
  const cab = el("section", "tarjeta");
  cab.append(el("h1", "", f.persona));
  cab.append(el("div", "meta", [f.cip && `CIP ${f.cip}`, f.numero && `Nota N.º ${f.numero}`].filter(Boolean).join(" · ")));
  cab.append(el("span", `estado ${f.estado.tono}`, f.estado.texto));
  partes.push(cab);

  const datos = el("section", "tarjeta datos");
  datos.append(el("h2", "", "Datos"));
  for (const [k, v] of [["Código", f.codigo], ["Constató", f.oficial], ["Sanción", f.sancion]]) {
    if (!v) continue;
    const fila = el("div");
    fila.append(el("span", "", k), el("span", "", v));
    datos.append(fila);
  }
  partes.push(datos);

  const linea = el("section", "tarjeta");
  linea.append(el("h2", "", "Trámite"));
  for (const h of f.hitos) {
    const fila = el("div", `hito${h.hecho ? "" : " pendiente"}`);
    fila.append(el("span", "punto", h.hecho ? "✅" : "⏳"), el("span", "", h.titulo + (h.detalle ? ` · ${h.detalle}` : "")),
      el("span", "fecha", h.fecha || "pendiente"));
    linea.append(fila);
  }
  partes.push(linea);

  if (f.archivos?.length) {
    const arch = el("section", "tarjeta");
    arch.append(el("h2", "", "Documentos"));
    for (const a of f.archivos) {
      const b = el("button", "archivo", `📄 ${a.titulo}${a.fecha ? ` · ${a.fecha}` : ""}`);
      b.addEventListener("click", () => tg.openLink(a.url));
      arch.append(b);
    }
    arch.append(el("p", "meta", "Los enlaces duran 10 minutos. Para cambiar algo, use el bot o la página."));
    partes.push(arch);
  }
  caja.replaceChildren(...partes);
  window.scrollTo(0, 0);
}

async function cargarFicha(id, conVolver = false) {
  aviso("Cargando…");
  try { pintarFicha((await pedir({ id })).ficha, conVolver); } catch (e) { aviso(e.message); }
}

async function cargarLista() {
  aviso("Cargando…");
  try {
    const { lista } = await pedir({});
    if (!lista.length) { aviso("✅ No tiene casos abiertos."); return; }
    const sec = el("section", "tarjeta");
    sec.append(el("h2", "", `Casos abiertos (${lista.length})`));
    for (const c of lista) {
      const b = el("button", "caso");
      b.append(el("strong", "", c.persona), el("span", "meta", `${c.fecha} · ${c.codigo || "sin código"} · ${c.estado.texto}`));
      b.addEventListener("click", () => cargarFicha(c.id, true));
      sec.append(b);
    }
    caja.replaceChildren(sec);
  } catch (e) { aviso(e.message); }
}

if (!tg?.initData) {
  aviso("Abra esta ficha desde el bot de Telegram de Moral y Disciplina.");
} else {
  tg.ready();
  tg.expand();
  const id = params.get("id");
  if (id) cargarFicha(id); else cargarLista();
}
