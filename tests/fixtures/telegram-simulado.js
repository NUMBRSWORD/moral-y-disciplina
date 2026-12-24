// Telegram simulado para ver ficha.html fuera de Telegram (scripts/preview-ficha.mjs).
// Imita lo que usa la ficha: el tema, el botón «atrás», abrir enlaces y la
// función ficha-telegram. Todo inventado: ni Telegram, ni Supabase, ni personas reales.
// Opciones en la dirección: ?id=c3  &tema=oscuro  &version=6.0  &vacio=1  &error=1  &admin=0  &lento=2000
(() => {
  const q = new URLSearchParams(location.search);
  const TEMAS = {
    claro: { "bg-color": "#ffffff", "secondary-bg-color": "#efeff4", "section-bg-color": "#ffffff", "text-color": "#000000",
      "hint-color": "#8e8e93", "link-color": "#2481cc", "button-color": "#2481cc", "button-text-color": "#ffffff",
      "section-header-text-color": "#6d6d72", "header-bg-color": "#efeff4" },
    oscuro: { "bg-color": "#212d3b", "secondary-bg-color": "#151e27", "section-bg-color": "#1d2733", "text-color": "#ffffff",
      "hint-color": "#7d8b99", "link-color": "#62bcf9", "button-color": "#50a8eb", "button-text-color": "#ffffff",
      "section-header-text-color": "#64b5ef", "header-bg-color": "#151e27" },
  };
  const tema = TEMAS[q.get("tema") === "oscuro" ? "oscuro" : "claro"];
  for (const [k, v] of Object.entries(tema)) document.documentElement.style.setProperty(`--tg-theme-${k}`, v);

  const hito = (titulo, fecha, detalle = "") => ({ titulo, fecha, detalle, hecho: !!fecha });
  const doc = (titulo, fecha = "") => ({ titulo, fecha, url: `https://ejemplo.invalid/${encodeURIComponent(titulo)}.pdf` });
  const caso = (id, persona, fecha, codigo, tono, texto) => ({ id, persona, fecha, codigo, estado: { texto, tono } });
  const CASOS = [
    caso("c1", "S3 PRUEBA UNO Ana", "18/12/2026", "L-12", "espera", "Plazo de descargo hasta el 23/12/2026"),
    caso("c2", "S2 EJEMPLO DOS Luis", "15/12/2026", "L-07", "alerta", "Falta generar la Imputación"),
    caso("c3", "S1 MUESTRA TRES Rosa", "10/12/2026", "", "espera", "Orden de Sanción por notificar"),
    caso("c4", "SB DEMOSTRACIÓN CUATRO Raúl", "02/11/2026", "L-12", "alerta", "Sin reincorporación registrada"),
    caso("c5", "S3 PRUEBA CINCO Carmen", "28/10/2026", "L-03", "espera", "Orden notificada: puede apelar hasta el 24/12/2026"),
    caso("c6", "S2 EJEMPLO SEIS Jorge", "20/10/2026", "L-05", "alerta", "Plazo de descargo vencido: falta el Acta y la Orden"),
  ];
  const base = (c, cip, numero) => ({ id: c.id, persona: c.persona, cip, numero, codigo: c.codigo, oficial: "ALFZ EJEMPLO OFICIAL Marco",
    sancion: "", estado: c.estado });
  const FICHAS = {
    c1: { ...base(CASOS[0], "12345671", "202612000041"),
      hitos: [hito("Falta", "18/12/2026", "07:30"), hito("Reincorporación", "19/12/2026", "N.º 202612000042"),
        hito("Imputación notificada (firma)", "22/12/2026"), hito("Descargo", "")],
      archivos: [doc("Nota informativa"), doc("Nota de reincorporación"), doc("Imputación", "22/12/2026")] },
    c2: { ...base(CASOS[1], "12345672", "202612000031"),
      hitos: [hito("Falta", "15/12/2026", "06:00"), hito("Reincorporación", "16/12/2026", "N.º 202612000033"),
        hito("Imputación notificada (firma)", ""), hito("Descargo", "")],
      archivos: [doc("Nota informativa")] },
    c3: { ...base(CASOS[2], "12345673", "202612000020"), sancion: "3 días de Sanción Simple",
      hitos: [hito("Falta", "10/12/2026", "08:15"), hito("Reincorporación", "11/12/2026", "N.º 202612000022"),
        hito("Imputación notificada (firma)", "12/12/2026"), hito("Descargo", ""), hito("Orden de Sanción generada", "16/12/2026")],
      archivos: [doc("Nota informativa"), doc("Nota de reincorporación"), doc("Imputación", "12/12/2026"),
        doc("Acta de No Descargo", "15/12/2026"), doc("Orden de Sanción", "16/12/2026")] },
    c4: { ...base(CASOS[3], "12345674", "202611000007"),
      hitos: [hito("Falta", "02/11/2026", "07:00"), hito("Reincorporación", ""), hito("Imputación notificada (firma)", ""), hito("Descargo", "")],
      archivos: [] },
  };
  for (const c of CASOS) FICHAS[c.id] ||= { ...FICHAS.c1, ...base(c, "12345679", "202610000099") };

  // Barra que hace de cabecera de Telegram, con su botón «atrás».
  const barra = document.createElement("div");
  Object.assign(barra.style, { position: "fixed", top: "0", left: "0", right: "0", height: "48px", display: "flex", alignItems: "center",
    gap: "12px", padding: "0 12px", background: tema["header-bg-color"], color: tema["text-color"], zIndex: "9",
    font: "600 15px system-ui, sans-serif", boxShadow: "0 1px 0 rgba(127,127,127,.25)" });
  const atras = document.createElement("button");
  atras.type = "button";
  atras.textContent = "← Atrás";
  const cerrar = document.createElement("span");
  cerrar.textContent = "✕ Cerrar";
  for (const b of [atras, cerrar]) Object.assign(b.style, { border: "0", background: "none", color: tema["link-color"], font: "inherit", padding: "0" });
  atras.hidden = true;
  const titulo = document.createElement("span");
  titulo.textContent = "Faltos (Telegram simulado)";
  barra.append(atras, cerrar, titulo);
  document.addEventListener("DOMContentLoaded", () => {
    document.body.prepend(barra);
    document.body.style.paddingTop = "60px";
  });

  let alVolver = null;
  atras.addEventListener("click", () => alVolver?.());
  const version = q.get("version") || "8.0";
  const enOrden = (a, b) => {
    const x = a.split(".").map(Number), y = String(b).split(".").map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return true;
  };
  window.__enlacesAbiertos = [];
  window.Telegram = { WebApp: {
    initData: "simulado", version, platform: "android",
    isVersionAtLeast: (v) => enOrden(version, v),
    ready() {}, expand() {}, close() { titulo.textContent = "(se cerraría la ficha)"; },
    setHeaderColor() {}, setBackgroundColor() {},
    HapticFeedback: { selectionChanged() {}, notificationOccurred() {}, impactOccurred() {} },
    BackButton: {
      isVisible: false,
      show() { this.isVisible = true; atras.hidden = false; cerrar.hidden = true; },
      hide() { this.isVisible = false; atras.hidden = true; cerrar.hidden = false; },
      onClick(f) { alVolver = f; },
      offClick(f) { if (alVolver === f) alVolver = null; },
    },
    openLink(url) { window.__enlacesAbiertos.push(url); titulo.textContent = `Abriría: ${decodeURIComponent(url.split("/").pop())}`; },
  } };

  const responder = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
  const fetchReal = window.fetch.bind(window);
  window.fetch = async (url, opciones = {}) => {
    if (!String(url).includes("/functions/v1/ficha-telegram")) return fetchReal(url, opciones);
    const { id } = JSON.parse(opciones.body || "{}");
    await new Promise((r) => setTimeout(r, Number(q.get("lento") || 500)));
    if (q.get("error")) return responder({ error: "La ficha caducó: ciérrela y ábrala de nuevo desde el bot." }, 401);
    if (!id) return responder({ lista: q.get("vacio") ? [] : CASOS, admin: q.get("admin") !== "0" });
    return FICHAS[id] ? responder({ ficha: FICHAS[id] }) : responder({ error: "No encontré ese caso entre los suyos." }, 404);
  };
})();
