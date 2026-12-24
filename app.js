import { recorrerDocumento, mostrarCampos, confirmarDescargo } from "./lib/lectorComparado.js";
import { prepararConsultas, comprobarPuntos, textoDelBorrador } from "./lib/revisionDescargo.js";
import { pasoTrasDescargo, pasoAlAbrirConDescargo, resumenDescargoInsuficiente } from "./lib/encadenado.js";
import { revisarCoherencia } from "./lib/coherenciaSancion.js";
import { limpiarDatosDeAnexos, contarDatosDeAnexos } from "./lib/datosAnexos.js";
import { textoComputoPlazo } from "./lib/plazoDescargo.js";
import { antecedentesDelInvestigado } from "./lib/antecedentes.js";
import { archivoPorNotificar, estadoApelacion } from "./lib/cierre.js";
import { transporteIA } from "./lib/iaOficina.js";
import { textoEspera } from "./lib/esperaIA.js";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.116.0";
import * as pdfjsLib from "https://esm.sh/pdfjs-dist@4.6.82/build/pdf.mjs";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "./config.js";
import saveAs from "https://esm.sh/file-saver@2.0.5";
import { renderizarImputacionDocx, construirDatosImputacion, puedeGenerarImputacion, buscarOficialConstato, tokens } from "./lib/imputacion.js";
import { renderizarActaNoDescargoDocx, construirDatosActaNoDescargo, puedeGenerarActaNoDescargo, plazoDescargoVencido, fechaLimiteDescargo, testigoPorCompletar } from "./lib/actaNoDescargo.js";
import { renderizarOrdenSancionDocx, construirDatosOrdenSancion, puedeGenerarOrdenSancion, faltaParaOrdenSancion, opcionesTercio, opcionSugerida, analisisConPrincipios, buildCasoConcreto, analisisSinDescargoDefault, ordenSinDescargoDesactualizada, textoInicialSancion } from "./lib/ordenSancion.js";
import { renderizarArchivoLeveDocx, puedeGenerarArchivoLeve } from "./lib/archivoLeve.js";
import { renderizarInformeAdministrativoDocx, puedeGenerarInformeAdministrativo, diasDeAusencia, INFRACCIONES_GRAVES } from "./lib/informeAdministrativo.js";
import { cargarDocxDeps } from "./lib/docxDeps.js";
import { getInfraccion, normalizarCodigoInfraccion } from "./lib/anexoI.js";
import { listarDirectivas, directivasParaIA, guardarDirectiva, eliminarDirectiva, subirArchivoDirectiva } from "./lib/directivas.js";
import { listarDocumentosInstitucionales, listarFirmasDocumentos, firmarDocumento, actualizarContenidoDocumentoInstitucional } from "./lib/cumplimiento.js";
import { horasAusente, sugerirCodigoInfraccion, nombreCompletoVisible, limpiarNombreVisible, claveNombre, contieneTexto, oficialDelCaso, splitApellidosNombres } from "./lib/utils.js";
import { ubicarInvestigado, avisoDelPadron, datosDelPadron, fichaDeEfectivo, problemaDeFicha } from "./lib/investigado.js";
import { accionDelHistorial, asuntoDelHistorial, cambiosDelHistorial } from "./lib/historial.js";
import { avisoDeRespaldo, describirRespaldo, nombreCopiaBase, pideReconectarDrive, queTraeLaCopia, resultadoDeDrive } from "./lib/respaldo.js";
import { calendarioIcs } from "./lib/calendarioIcs.js";
import { rutaDeSubida, segmentoRuta, esPdf, subirUnaVez, avisoArchivosNoSubidos } from "./lib/archivosSubida.js";
import { cambiosDeLasNotas, problemaAlCambiar, problemaDeContinuacion, problemasDeFechas } from "./lib/fechasDelCaso.js";
import { periodoDelRol, rolCorrespondeA, rolParaFecha, fechaCorrectaDelRol } from "./lib/rolesServicio.js";
import { ORIGEN_DE_LA_FECHA, fechaDelArchivo, revisarLote, seGuarda } from "./lib/rolesLote.js";
import { clasificarNotaEntrante, entradasSeguimiento, codigoSugeridoPorSeguimiento, diceQueContinua, agregarSeguimiento } from "./lib/seguimiento.js";
import { completarCandidatos, buscarReincorporada, mismoEfectivo, elegirNotaPendiente, oficialQuePasoLista, sinElOficial, reincorporadosDeLaNota, mismoNumeroNota, errorReincorporacion, faltosEnumerados } from "./lib/nombresNota.js";
import { PERIODO_ACUMULADO, agruparPersonas, buscarPersonas, formatearDuracionHoras, resumenDelMes, resumenPersona } from "./lib/personas.js";
import { restaurarNombres, seudonimizarInvestigados } from "./lib/privacidad.js";
import { datosDelResumen } from "./lib/resumenCasos.js";
import { fechaLima, hoyLima, horaLima, fijarDiasNoLaborables, listaFeriados } from "./lib/fechas.js";
import { plazosPorVencer, porInstructor, reporteMensual, tiemposPromedio } from "./lib/estadisticas.js";
import { revisarCaso } from "./lib/coherencia.js";
import { archivosDelCaso, pendientesDeLeer, textoParaGuardar, textoUtil, textoBuscableDelCaso, NOMBRE_TIPO } from "./lib/escaneos.js";
import { DIAS_MINIMOS, INDETERMINADO, INICIO_INFORME, REMUNERACION, cumpleMinimo, descuentoDeNotas, formatearSoles, textoDescuento, textoDias } from "./lib/descuento.js";
import { esClaveInicial, validarClaveNueva } from "./lib/acceso.js";
import { esCuentaCip, cipDeCuenta, vistaDeAcceso, validarSolicitud, organizarCuentas } from "./lib/cuentas.js";
import { normalizarError, crearLimitador, sinParametros } from "./lib/errores.js";
import { prepararLote, cambiarFila, casosParaElegir, terminoEnArchivo, filasGuardables, resumenDelLote, filaARegistroDeExpediente, necesitaAyudaDeIA, aplicarLecturaDeIA, marcarRepetidos } from "./lib/loteExpedientes.js";
import { estadoDeRemision, esperaOficio, esperaHojaDeTramite, pendienteDeRemision, documentosDelExpediente, expedienteYaSubido, porRegistrarEnRecepcion, resumenDeRecepcion } from "./lib/remision.js";
import { avisoNombreDelAnio, datosDelOficio, documentosRemitidos, faltaParaElOficio, nombreDelAnio, renderizarOficioRemisionDocx } from "./lib/oficioRemision.js";
import { leerFirmantesOficio } from "./lib/firmantesOficio.js";
import { piezasDelExpediente, piezasQueFaltan } from "./lib/expedienteFirmado.js";
import { leerTodasLasPaginas, cargaCompartida, puedeActualizar } from "./lib/cargaDatos.js";
import { normalizarNumeroOficio, codigoDeArchivo, listoParaArchivar, casosPorArchivar, compararCodigos, piezasDelLegajo, adjuntosFueraDelLegajo, datosDelRotulo, faltaParaArchivar } from "./lib/archivo.js";
import { contarEtapas, describirFiltro, filtrarExpedientes } from "./lib/filtroExpedientes.js";
import { buscarDestino, posicionDestino } from "./lib/irAPaso.js";
import { prepararVentanas } from "./lib/ventanas.js";
import { casoDelEnlace, vistaDelEnlace } from "./lib/vistaDelEnlace.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = "https://esm.sh/pdfjs-dist@4.6.82/build/pdf.worker.mjs";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY,
  { global: { fetch: transporteIA(SUPABASE_URL, { alEmpezar: empiezaEsperaIA, alTerminar: terminaEsperaIA }) } });

// Aviso flotante mientras la IA de la oficina trabaja (15 s a 1 min): qué hace, cuánto lleva y
// cuánto suele tardar, actualizado cada segundo. Antes se veía un texto fijo y parecía colgada.
// Solo aparece si la espera pasa de 1,5 s (las consultas rápidas no parpadean).
const esperasIA = new Map();
let avisoEsperaIA = null, relojEsperaIA = null, idEsperaIA = 0;
function empiezaEsperaIA(nombre) {
  esperasIA.set(++idEsperaIA, { nombre, inicio: Date.now() });
  relojEsperaIA ??= setInterval(pintarEsperaIA, 1000);
  setTimeout(pintarEsperaIA, 1500);
}
function terminaEsperaIA(nombre) {
  const id = [...esperasIA].find(([, e]) => e.nombre === nombre)?.[0];
  if (id !== undefined) esperasIA.delete(id);
  if (!esperasIA.size) {
    clearInterval(relojEsperaIA); relojEsperaIA = null;
    avisoEsperaIA?.remove(); avisoEsperaIA = null;
  }
}
function pintarEsperaIA() {
  const masAntigua = [...esperasIA.values()][0];
  if (!masAntigua || Date.now() - masAntigua.inicio < 1500) return;
  const cont = document.getElementById("toasts");
  if (!cont) return;
  if (!avisoEsperaIA) {
    avisoEsperaIA = document.createElement("div");
    avisoEsperaIA.className = "toast is-ia";
    avisoEsperaIA.setAttribute("role", "status");
    cont.appendChild(avisoEsperaIA);
  }
  avisoEsperaIA.textContent = textoEspera(masAntigua.nombre, (Date.now() - masAntigua.inicio) / 1000, esperasIA.size);
}
// Dentro de la app Android la página recibe su configuración antes de cargar.
// Allí el inicio, las políticas y el token son pantallas nativas: la web no los repite.
const EN_APP_ANDROID = !!window.__faltosConfig;

const state = {
  session: null,
  cuentas: { porAprobar: [], porRetirar: [], porMigrar: [], sinSolicitud: [] },
  role: null,
  email: null,
  cip: null,
  notas: [],
  efectivos: [],
  currentNotaId: null,
  directivas: [],
  cumplimientoDocs: [],
  cumplimientoFirmas: [],
  expedientesRemitidos: [],
  // Solo lo necesario para saber si a un caso le falta el oficio o la HT. Se
  // carga con los casos, porque el estado se muestra en la lista principal y
  // no solo dentro del módulo de Recepción.
  remisiones: [],
  rolesServicio: [],
  testigoActa: null,
  asistenteHistorial: [],
};

// Infracciones que este sistema tramita con Orden de Sanción (por ahora,
// solo L21 y L24): catálogo compacto que se le pasa al asistente flotante
// como contexto, junto con las directivas internas cargadas.
const CATALOGO_ASISTENTE = ["L21", "L24"]
  .map((codigo) => ({ codigo, ...(getInfraccion(codigo) || {}) }));

const $ = (id) => document.getElementById(id);

// Todo <button> sin type explícito dentro de un <form> actúa como "submit" y
// puede enviar el formulario sin querer. Los que deben enviar ya declaran
// type="submit"; al resto se le fija type="button".
document.querySelectorAll("button:not([type])").forEach((b) => b.setAttribute("type", "button"));

// ---------- Iconos SVG (trazo estilo Lucide, heredan color/tamaño del texto) ----------
const ICONOS = {
  buscar: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  ia: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
  descargar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  nube: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  firmar: '<path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"/><path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18"/><path d="m2.3 2.3 7.286 7.286"/><circle cx="11" cy="11" r="2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  flecha: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  reloj: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  estrella: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.28 21.28a.53.53 0 0 1-.77-.56l.881-5.139a2.123 2.123 0 0 0-.611-1.879L2.043 9.865a.53.53 0 0 1 .294-.904l5.166-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  calendario: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  balanza: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  credencial: '<path d="M16 10h2"/><path d="M16 14h2"/><path d="M6.17 15a3 3 0 0 1 5.66 0"/><circle cx="9" cy="11" r="2"/><rect x="2" y="5" width="20" height="14" rx="2"/>',
  carpeta: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  luna: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
};
function svgIco(nombre) {
  const d = ICONOS[nombre];
  if (!d) return "";
  return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

// ---------- PWA: instalable en el celular ----------
// Registra el service worker para que la app se pueda "Agregar a pantalla de
// inicio" y abra como aplicación, tolerando conexión intermitente. No cambia
// nada del flujo web normal.
if ("serviceWorker" in navigator) {
  // Una pestaña abierta NO recarga sola el código nuevo: seguía corriendo la
  // versión con la que se abrió, aunque ya se hubiera publicado un arreglo
  // (así se veía "todo igual" tras una actualización). Cuando un service worker
  // nuevo toma el control de una pestaña que YA lo tenía, se avisa que hay que
  // recargar. En la primera visita (sin controlador previo) no se avisa nada.
  const teniaControlador = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (teniaControlador) toast("Hay una versión nueva de la aplicación. Guarde lo que esté haciendo y pulse «Actualizar».", "info", 120000,
      { boton: '<button type="button" class="btn-secondary">Actualizar</button>', alPulsar: () => location.reload() });
  });
  // Se tocó una notificación con la página ya abierta: el service worker dice qué abrir.
  navigator.serviceWorker.addEventListener("message", (e) => {
    if (/^#[\w-]+$/.test(e.data?.abrir || "")) location.hash = e.data.abrir;
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .catch((e) => console.warn("No se pudo registrar el service worker:", e));
  });
}

// ---------- Alertas push al celular ----------
// El oficial que constató la falta (el que tramita el expediente) puede
// activar avisos en su celular. Se envían al generarse la Orden de Sanción
// (y, cuando se configure el cron, también un repaso diario). Cada
// suscripción queda atada a su CIP, así solo recibe SUS expedientes.
let avisoInstalacionDiferido = null;
let registroSW = null;

function mostrarEstadoMovil(texto) {
  const el = $("estadoAlertasMovil");
  if (el) el.textContent = texto;
}

function vapidABytes(base64) {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + relleno).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function obtenerRegistroSW() {
  if (!("serviceWorker" in navigator)) throw new Error("Este navegador no admite la aplicación instalable.");
  if (!registroSW) registroSW = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
  return registroSW;
}

// El panel de alertas se colapsa a una línea cuando no hay nada que hacer
// (alertas ya activas, o el equipo no las soporta), para que el inicio muestre
// primero el trabajo pendiente y no un aviso de configuración permanente.
function compactarPanelMovil(compacto) {
  $("panelMovil")?.classList.toggle("is-compacto", compacto);
}

async function prepararAlertasMovil() {
  const boton = $("btnActivarAlertas");
  if (!boton) return;
  if (!state.session || !state.cip) {
    boton.disabled = true;
    mostrarEstadoMovil("Ingrese con su CIP para recibir solamente sus alertas.");
    compactarPanelMovil(true);
    return;
  }
  if (!("PushManager" in window) || !("Notification" in window)) {
    boton.disabled = true;
    mostrarEstadoMovil("Este navegador no permite alertas. Use Chrome en Android (o instale la app en iPhone 16.4+).");
    compactarPanelMovil(true);
    return;
  }
  try {
    const registro = await obtenerRegistroSW();
    if (Notification.permission === "denied") {
      boton.disabled = true;
      mostrarEstadoMovil("Las alertas están bloqueadas en este celular. Habilítelas desde los ajustes del navegador.");
      compactarPanelMovil(true);
      return;
    }
    const suscripcion = await registro.pushManager.getSubscription();
    if (suscripcion && Notification.permission === "granted") {
      boton.disabled = true;
      mostrarEstadoMovil("✓ Alertas activas para su CIP en este celular.");
      compactarPanelMovil(true);
    } else {
      boton.disabled = false;
      mostrarEstadoMovil("Instale la aplicación y active las alertas para recibir avisos de sus expedientes.");
      compactarPanelMovil(false);
    }
  } catch (error) {
    console.error(error);
    mostrarEstadoMovil("No se pudieron preparar las alertas en este dispositivo.");
    compactarPanelMovil(false);
  }
}

async function activarAlertasMovil() {
  const boton = $("btnActivarAlertas");
  if (!state.cip || !state.session) { mostrarEstadoMovil("Ingrese con su CIP para activar las alertas."); return; }
  ocuparBoton(boton, true, "Activando...");
  let exito = false;
  try {
    const permiso = await Notification.requestPermission();
    if (permiso !== "granted") { mostrarEstadoMovil("No se activaron las alertas: debe permitirlas en el navegador."); return; }
    const registro = await obtenerRegistroSW();
    const suscripcion = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapidABytes(VAPID_PUBLIC_KEY),
    });
    const datos = suscripcion.toJSON();
    const { error } = await supabase.from("suscripciones_movil").upsert({
      user_id: state.session.user.id,
      cip: state.cip,
      endpoint: datos.endpoint,
      p256dh: datos.keys?.p256dh,
      auth: datos.keys?.auth,
      updated_at: new Date().toISOString(),
    }, { onConflict: "endpoint" });
    if (error) throw error;
    mostrarEstadoMovil("✓ Alertas activas para su CIP en este celular.");
    exito = true;
  } catch (error) {
    console.error(error);
    mostrarEstadoMovil("No se pudieron activar las alertas. Intente de nuevo en unos minutos.");
  } finally {
    ocuparBoton(boton, false);
    if (exito) { boton.disabled = true; compactarPanelMovil(true); }
  }
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  avisoInstalacionDiferido = event;
  $("btnInstalarApp")?.classList.remove("hidden");
});
$("btnInstalarApp")?.addEventListener("click", async () => {
  if (!avisoInstalacionDiferido) return;
  avisoInstalacionDiferido.prompt();
  await avisoInstalacionDiferido.userChoice;
  avisoInstalacionDiferido = null;
  $("btnInstalarApp")?.classList.add("hidden");
});
$("btnActivarAlertas")?.addEventListener("click", activarAlertasMovil);

// Dispara la alerta al oficial cuando se acaba de generar la Orden de Sanción.
async function enviarAlertaSancionPendiente(notaId) {
  try {
    const { error } = await supabase.functions.invoke("notificar-sancion-pendiente", { body: { notaId } });
    if (error) throw error;
  } catch (error) {
    console.warn("No se pudo enviar la alerta móvil:", error);
  }
}

// ---------- Avisos flotantes ----------
// Reemplaza los `console.error(...)` mudos de las cargas: si algo falla (red,
// permisos, sesión vencida) el oficial ve un aviso en pantalla en vez de creer
// que simplemente "no hay casos".
// ---------- Registro de errores ----------
// Lo que falla en el navegador de un usuario llega a errores_app (lo ve el
// administrador en Historial). Sin sesión se guarda en cola hasta que entre.
const pasaError = crearLimitador(20);
const erroresPendientes = [];
const VERSION_APP = EN_APP_ANDROID ? `android ${window.__faltosConfig?.version || ""}`.trim() : "web";
function reportarError(tipo, datos) {
  const fila = normalizarError(tipo, datos);
  if (!pasaError(fila)) return;
  erroresPendientes.push(fila);
  void enviarErrores();
}
async function enviarErrores() {
  if (!state.session) return;
  while (erroresPendientes.length) {
    const f = erroresPendientes.shift();
    try {
      await supabase.rpc("registrar_error_app", {
        p_tipo: f.tipo, p_mensaje: f.mensaje, p_origen: f.origen,
        p_ruta: sinParametros(location.href), p_version: VERSION_APP, p_agente: navigator.userAgent,
      });
    } catch (_) { /* sin red: no se insiste, para no generar más errores */ }
  }
}
window.addEventListener("error", (e) => reportarError("error", { mensaje: e.message, archivo: e.filename, linea: e.lineno, columna: e.colno }));
window.addEventListener("unhandledrejection", (e) => {
  const r = e.reason;
  reportarError("promesa", { mensaje: r?.message || String(r ?? ""), pila: r?.stack });
});
document.addEventListener("securitypolicyviolation", (e) => reportarError("csp", {
  mensaje: `${e.effectiveDirective || e.violatedDirective} bloqueó ${sinParametros(e.blockedURI) || "código en línea"}`,
  archivo: e.sourceFile, linea: e.lineNumber,
}));

// Un aviso largo se queda más tiempo (para que se alcance a leer) y se cierra tocándolo.
// `accion` = { boton, alPulsar }: el botón va escrito como HTML fijo de este archivo.
function toast(mensaje, tipo = "error", ms = Math.min(20000, Math.max(6000, String(mensaje).length * 70)), accion = null) {
  if (tipo === "error") reportarError("aviso", { mensaje });
  const cont = $("toasts");
  if (!cont) { console[tipo === "error" ? "error" : "log"](mensaje); return; }
  const clase = `toast is-${tipo === "ok" ? "ok" : tipo === "info" ? "info" : "error"}`;
  // El mismo aviso no se apila (sin conexión se repetía cada minuto): se renueva.
  [...cont.children].find((t) => t.className === clase && t.dataset.mensaje === mensaje)?.remove();
  const el = document.createElement("div");
  el.className = clase;
  el.dataset.mensaje = mensaje;
  el.textContent = mensaje;
  const cerrar = () => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 220);
  };
  el.addEventListener("click", cerrar);
  if (accion) {
    el.insertAdjacentHTML("beforeend", accion.boton);
    el.lastElementChild.addEventListener("click", accion.alPulsar);
  }
  cont.appendChild(el);
  setTimeout(cerrar, ms);
}

// Línea fina en movimiento arriba de la página mientras se abre algo que tarda. Con una
// conexión lenta parecía que el toque no había hecho nada y se volvía a tocar.
let cargasEnCurso = 0;
function empezarCarga() {
  let visible = false;
  const espera = setTimeout(() => { visible = true; cargasEnCurso++; document.body.classList.add("cargando"); }, 200);
  return () => {
    clearTimeout(espera);
    if (visible && --cargasEnCurso === 0) document.body.classList.remove("cargando");
  };
}

// Estado "trabajando" uniforme para cualquier botón: lo deshabilita, le pone el
// spinner (.is-busy) y opcionalmente cambia el texto, recordando el original.
function ocuparBoton(btn, ocupado, textoOcupado) {
  if (!btn) return;
  if (ocupado) {
    if (btn.dataset.htmlPrevio === undefined) btn.dataset.htmlPrevio = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add("is-busy");
    if (textoOcupado) btn.textContent = textoOcupado;
  } else {
    btn.disabled = false;
    btn.classList.remove("is-busy");
    if (btn.dataset.htmlPrevio !== undefined) { btn.innerHTML = btn.dataset.htmlPrevio; delete btn.dataset.htmlPrevio; }
  }
}

// Cuando una Edge Function responde con un status no-2xx, supabase-js entrega
// un FunctionsHttpError genérico ("non-2xx status code") y deja el detalle real
// en el cuerpo de la respuesta (error.context). Esto lo extrae para mostrarlo.
async function mensajeErrorFuncion(error) {
  const generico = error?.message || String(error || "error desconocido");
  try {
    const resp = error?.context;
    if (resp && typeof resp.clone === "function") {
      const cuerpo = await resp.clone().json();
      if (cuerpo?.error) return String(cuerpo.error);
    }
  } catch (_) { /* el cuerpo no era JSON legible */ }
  return generico;
}

// ---------- Borradores locales (autoguardado) ----------
// Los textos largos de la Orden de Sanción (análisis y resumen del descargo)
// se guardan en el navegador mientras se escriben, para no perderlos si se
// navega, se recarga o expira la sesión antes de "Guardar y descargar". Es
// solo del navegador de quien redacta: no toca la base ni a otros usuarios.
const BORRADOR_PREFIJO = "borrador:";
function borradorKey(notaId, campo) { return `${BORRADOR_PREFIJO}${notaId}:${campo}`; }

function guardarBorrador(notaId, campo, texto) {
  try {
    localStorage.setItem(borradorKey(notaId, campo), JSON.stringify({ texto, ts: Date.now() }));
  } catch (_) { /* almacenamiento lleno o bloqueado: se ignora */ }
}
function leerBorrador(notaId, campo) {
  try {
    const raw = localStorage.getItem(borradorKey(notaId, campo));
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj.texto === "string" ? obj : null;
  } catch (_) { return null; }
}
function borrarBorrador(notaId, campo) {
  try { localStorage.removeItem(borradorKey(notaId, campo)); } catch (_) {}
}
function limpiarBorradoresNota(notaId) {
  ["analisis", "descargo"].forEach((c) => borrarBorrador(notaId, c));
}

function tiempoRelativo(ts) {
  const seg = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (seg < 10) return "hace un momento";
  if (seg < 60) return `hace ${seg} s`;
  const min = Math.round(seg / 60);
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

let debounceBorrador = {};
// Conecta el autoguardado a las dos áreas de texto de la Orden de Sanción y,
// si hay un borrador local distinto de lo que se acaba de cargar, ofrece
// restaurarlo (sin pisar nada automáticamente).
function activarAutoguardadoSancion(nota) {
  const campos = [
    { campo: "analisis", el: $("sSancionAnalisis"), etiqueta: "Análisis y evaluación" },
    { campo: "descargo", el: $("sSancionDescargo"), etiqueta: "Resumen del descargo" },
  ];
  const form = $("sancionForm");
  if (!form) return;

  for (const { campo, el, etiqueta } of campos) {
    if (!el) continue;
    const estado = document.createElement("p");
    estado.className = "campo-guardado";
    estado.id = `guardado-${campo}`;
    el.insertAdjacentElement("afterend", estado);

    el.addEventListener("input", () => {
      clearTimeout(debounceBorrador[campo]);
      debounceBorrador[campo] = setTimeout(() => {
        guardarBorrador(nota.id, campo, el.value);
        estado.textContent = `Borrador guardado ${tiempoRelativo(Date.now())}`;
      }, 700);
    });

    const b = leerBorrador(nota.id, campo);
    if (b && b.texto.trim() && b.texto.trim() !== (el.value || "").trim()) {
      const banner = document.createElement("div");
      banner.className = "borrador-banner";
      banner.innerHTML = `<span class="grow">Hay un borrador local de «${escapeHtml(etiqueta)}» sin guardar (${escapeHtml(tiempoRelativo(b.ts))}).</span>`;
      const restaurar = document.createElement("button");
      restaurar.type = "button";
      restaurar.className = "btn-secondary";
      restaurar.textContent = "Restaurar";
      restaurar.addEventListener("click", () => {
        el.value = b.texto;
        if (campo === "analisis") el.dataset.autofilled = "false";
        banner.remove();
        estado.textContent = "Borrador restaurado.";
      });
      const descartar = document.createElement("button");
      descartar.type = "button";
      descartar.className = "btn-ghost";
      descartar.textContent = "Descartar";
      descartar.addEventListener("click", () => { borrarBorrador(nota.id, campo); banner.remove(); });
      banner.append(restaurar, descartar);
      form.prepend(banner);
    }
  }
}

// ---------- Tema claro/oscuro ----------
// El oscuro sigue siendo el predeterminado (nadie ve un cambio de
// apariencia sin pedirlo); el script inline en <head> ya aplicó
// data-theme="light" antes de este punto si esa era la preferencia
// guardada, así que aquí solo hace falta sincronizar el ícono y el clic.
function actualizarIconoTema() {
  const claro = document.documentElement.getAttribute("data-theme") === "light";
  $("btnTemaToggle").innerHTML = svgIco(claro ? "sol" : "luna");
  const texto = claro ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
  $("btnTemaToggle").title = texto;
  $("btnTemaToggle").setAttribute("aria-label", texto);
}
actualizarIconoTema();
$("btnTemaToggle").addEventListener("click", () => {
  const claroAhora = document.documentElement.getAttribute("data-theme") === "light";
  if (claroAhora) {
    document.documentElement.removeAttribute("data-theme");
    localStorage.setItem("tema", "dark");
  } else {
    document.documentElement.setAttribute("data-theme", "light");
    localStorage.setItem("tema", "light");
  }
  actualizarIconoTema();
});

// ---------- View switching ----------
function showView(id) {
  // «Volver» desde un expediente regresa a Subir expediente solo si se abrió desde ahí.
  if (id !== "view-nota-detail") state.origenDetalle = null;
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  $(id).classList.remove("hidden");
  document.querySelectorAll(".tab-btn").forEach((b) => { b.classList.remove("active"); b.removeAttribute("aria-current"); });
  const map = { "view-cuentas": "cuentas", "view-dashboard": "dashboard", "view-seguimiento": "seguimiento", "view-cumplimiento": "cumplimiento", "view-efectivos": "efectivos", "view-roles": "roles", "view-directivas": "directivas", "view-agenda": "agenda", "view-documentos": "documentos", "view-recepcion": "recepcion", "view-panel": "panel", "view-historial": "historial", "view-archivo": "archivo" };
  if (map[id]) {
    const pestana = document.querySelector(`.tab-btn[data-view="${map[id]}"]`);
    pestana?.classList.add("active");
    pestana?.setAttribute("aria-current", "page");
    centrarPestana(pestana);
  }
}

// En celular las pestañas van en una fila que se desliza de lado: al cambiar de vista (también
// desde la búsqueda o un aviso), la pestaña activa se trae a la vista para saber dónde se está.
function centrarPestana(pestana) {
  const fila = pestana?.parentElement;
  if (!fila || fila.scrollWidth <= fila.clientWidth) return;
  const r = pestana.getBoundingClientRect();
  const rf = fila.getBoundingClientRect();
  // Salto directo: un desplazamiento animado no siempre termina (la fila tiene «scroll-snap»).
  fila.scrollBy({ left: (r.left + r.width / 2) - (rf.left + rf.width / 2), behavior: "auto" });
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.view;
    aperturaNota++; // un caso que aún se estuviera abriendo ya no se pone encima
    if (target === "dashboard") { showView("view-dashboard"); loadNotas(); }
    if (target === "seguimiento") { showView("view-seguimiento"); loadNotas(); }
    if (target === "cumplimiento") { showView("view-cumplimiento"); loadCumplimientoView(); }
    if (target === "efectivos") { showView("view-efectivos"); loadEfectivos(); }
    if (target === "roles") { showView("view-roles"); loadRolesServicio(); }
    if (target === "directivas") { showView("view-directivas"); loadDirectivasView(); }
    if (target === "agenda") { showView("view-agenda"); actualizarVistaCompartida(); renderCalendarioDias(); }
    if (target === "documentos") { showView("view-documentos"); loadDocumentosGenerados(); }
    if (target === "recepcion") { showView("view-recepcion"); loadNotas().then(loadExpedientesRemitidos); }
    if (target === "panel") { showView("view-panel"); actualizarVistaCompartida(); }
    if (target === "historial") { showView("view-historial"); loadHistorial(); void loadErroresApp(); }
    if (target === "archivo") { showView("view-archivo"); void abrirArchivo(); }
    if (target === "cuentas") { showView("view-cuentas"); void loadCuentasView(); }
  });
});

// Menús desplegables de la barra y del tablero (<details class="menu-desplegable">):
// se cierran al elegir una opción, al tocar fuera de ellos o con Escape.
document.addEventListener("click", (e) => {
  document.querySelectorAll("details.menu-desplegable[open]").forEach((menu) => {
    if (!menu.contains(e.target) || e.target.closest(".menu-desplegable-lista button")) menu.open = false;
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  document.querySelectorAll("details.menu-desplegable[open]").forEach((menu) => {
    menu.open = false;
    menu.querySelector("summary")?.focus();
  });
});

prepararVentanas(document, (texto) => confirm(texto)); // Escape, tabulador y foco (lib/ventanas.js)

// «Ir a este paso ↓» del recuadro «Siguiente paso» de la ficha (lib/irAPaso.js): baja
// hasta la sección donde se hace ese paso, la resalta un momento y le pasa el foco a la
// sección, no a una casilla (así no se abre el teclado del celular).
$("notaDetailContent").addEventListener("click", (e) => {
  const boton = e.target.closest("[data-ir-a]");
  if (!boton) return;
  const destino = buscarDestino($("notaDetailContent"), boton.dataset.irA);
  if (!destino) return;
  const plegable = destino.closest("details");
  if (plegable) plegable.open = true;
  const barra = $("topbar");
  const altoBarra = barra && getComputedStyle(barra).position === "sticky" ? barra.offsetHeight : 0;
  const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: posicionDestino({ topDestino: destino.getBoundingClientRect().top, scrollActual: window.scrollY, altoBarra }),
    behavior: suave ? "smooth" : "auto",
  });
  destino.classList.remove("paso-resaltado");
  void destino.offsetWidth; // si se toca dos veces, el resaltado vuelve a empezar
  destino.classList.add("paso-resaltado");
  setTimeout(() => destino.classList.remove("paso-resaltado"), 1800);
  if (!destino.hasAttribute("tabindex")) destino.setAttribute("tabindex", "-1");
  destino.focus({ preventScroll: true });
});

// «Volver» regresa a la pestaña desde la que se abrió el caso y a la misma altura de la
// lista (antes siempre iba a Expedientes, arriba del todo, y había que buscar otra vez).
$("btnVolverDashboard").addEventListener("click", () => {
  const origen = state.origenDetalle || "view-dashboard";
  const altura = state.alturaOrigen || 0;
  aperturaNota++;
  if (origen === "view-agentes" && $("view-agentes")) { showView("view-agentes"); return; }
  if (origen === "view-subir") { state.origenDetalle = null; abrirSubirExpediente(); return; }
  const pestana = document.querySelector(`.tab-btn[data-view="${origen.replace(/^view-/, "")}"]:not(.hidden)`);
  if (pestana) pestana.click();
  else { showView($(origen) ? origen : "view-dashboard"); loadNotas(); }
  window.scrollTo({ top: altura, behavior: "auto" });
});

// Sincronización de lectura entre web y APK. No recarga la página, no navega al
// inicio y nunca reemplaza un formulario abierto. Supabase sigue aplicando RLS.
const actualizarVistaCompartida = cargaCompartida(async () => {
  const vista = document.querySelector('.view:not(.hidden)')?.id;
  if (!puedeActualizar({visible:document.visibilityState === 'visible', sesion:state.session && state.role,
    modal:!!document.querySelector('.modal-overlay:not(.hidden)'),
    editando:!!document.activeElement?.matches('input,textarea,select,[contenteditable=true]'), vista})) return;
  const usuario = state.session.user.id;
  let aviso = $("estadoSincronizacion");
  if (!aviso) {
    aviso = document.createElement('p'); aviso.id='estadoSincronizacion'; aviso.className='muted small';
    aviso.setAttribute('role','status');
  }
  $(vista).prepend(aviso);
  aviso.textContent='Actualizando datos…';
  try {
    // Si falla lo dice la línea de estado: no hace falta además un aviso rojo cada minuto.
    const ok = vista === 'view-efectivos' ? await loadEfectivos({ silencioso: true }) : await loadNotas({ silencioso: true });
    if (usuario !== state.session?.user?.id) { aviso.remove(); return; }
    if (ok === false) throw new Error('datos');
    if (document.querySelector('.view:not(.hidden)')?.id === vista) {
      if (vista === 'view-panel') await renderPanel();
      if (vista === 'view-agenda') renderAgendaNotas();
    }
    aviso.textContent='Datos actualizados · '+new Intl.DateTimeFormat('es-PE',{hour:'2-digit',minute:'2-digit'}).format(new Date());
  } catch (_) {
    aviso.textContent='Sin actualizar: compruebe su conexión. Los datos visibles pueden estar desactualizados.';
  }
});
window.addEventListener('focus', actualizarVistaCompartida);
window.addEventListener('faltos-resume', actualizarVistaCompartida);
document.addEventListener('visibilitychange', () => { if (!document.hidden) actualizarVistaCompartida(); });
setInterval(actualizarVistaCompartida, 60000);

// ---------- Paleta de búsqueda global (Ctrl + K) ----------
// Salta rápido a un expediente sin recorrer pestañas. Trabaja sobre lo ya
// cargado en memoria (state.notas ya viene filtrado por RLS a lo que este
// usuario puede ver), así que no dispara consultas nuevas.
// El padrón de personal (sección "Personas", con CIP/DNI de todos) SOLO se
// muestra al administrador; el oficial solo ve sus propios expedientes. La RLS
// de la tabla `efectivos` además impide que un no-admin reciba el padrón.
const paleta = {
  overlay: $("paletaBuscar"),
  input: $("paletaInput"),
  resultados: $("paletaResultados"),
  activo: -1,
  items: [],
};

function abrirPaleta() {
  if (!state.session) return;
  // El padrón de personal (con DNI/CIP de todos) solo lo consulta el admin;
  // el oficial solo busca entre SUS expedientes.
  paleta.input.placeholder = state.role === "admin"
    ? "Nombre, apellido, CIP o DNI…"
    : "Nombre o N.º de nota de sus expedientes…";
  paleta.overlay.classList.remove("hidden");
  paleta.input.value = "";
  renderPaleta("");
  paleta.input.focus();
}

function cerrarPaleta() {
  paleta.overlay.classList.add("hidden");
}

function coincidePorTokens(consultaTokens, textoTokens) {
  return consultaTokens.every((qt) => textoTokens.some((t) => t.startsWith(qt)));
}

function renderPaleta(raw) {
  const q = (raw || "").trim();
  const qTokens = tokens(q);
  const qDigits = q.replace(/\D+/g, "");
  paleta.resultados.innerHTML = "";
  paleta.items = [];
  paleta.activo = -1;

  const esAdmin = state.role === "admin";

  if (!qTokens.length && qDigits.length < 3) {
    buscarEnEscaneos("", new Set()); // cancela la que estuviera pendiente
    paleta.resultados.innerHTML = `<p class="palette-empty">${esAdmin ? "Escriba un nombre, apellido, CIP o DNI." : "Escriba un nombre o el N.º de nota de uno de sus expedientes."}</p>`;
    return;
  }

  // El padrón de personal (Personas) solo lo consulta el administrador. El
  // oficial solo busca entre sus expedientes.
  const efectivos = !esAdmin ? [] : (state.efectivos || []).filter((ef) => {
    const textoTokens = tokens(`${ef.apellidos_nombres || ""} ${ef.grado || ""}`);
    const porNombre = qTokens.length && coincidePorTokens(qTokens, textoTokens);
    const porDoc = qDigits.length >= 3 &&
      [`${ef.cip || ""}`, `${ef.dni || ""}`].some((d) => d.includes(qDigits));
    return porNombre || porDoc;
  }).sort((a, b) => (a.apellidos_nombres || "").localeCompare(b.apellidos_nombres || ""));

  const expedientes = (state.notas || []).filter((n) => {
    if (!qTokens.length) return false;
    return coincidePorTokens(qTokens, tokens(textoBuscableDelCaso(n)));
  });
  buscarEnEscaneos(q, new Set(expedientes.map((n) => n.id)));

  const cont = document.createDocumentFragment();

  if (efectivos.length) {
    const h = document.createElement("div");
    h.className = "palette-group-title";
    h.textContent = `Personas (${efectivos.length})`;
    cont.appendChild(h);
    const MAX = 40;
    for (const ef of efectivos.slice(0, MAX)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "palette-item";
      b.innerHTML = `<span class="pi-nombre">${escapeHtml(ef.grado || "")} ${escapeHtml(limpiarNombreVisible(ef.apellidos_nombres || ""))}</span>` +
        `<span class="pi-meta">CIP ${escapeHtml(ef.cip || "—")} · DNI ${escapeHtml(ef.dni || "—")}</span>`;
      b.addEventListener("click", () => copiarAlPortapapeles(ef.cip || "", b));
      cont.appendChild(b);
      paleta.items.push(b);
    }
    if (efectivos.length > MAX) {
      const p = document.createElement("p");
      p.className = "palette-empty";
      p.textContent = `y ${efectivos.length - MAX} más — afine la búsqueda`;
      cont.appendChild(p);
    }
  }

  if (expedientes.length) {
    const h = document.createElement("div");
    h.className = "palette-group-title";
    h.textContent = `Expedientes (${expedientes.length})`;
    cont.appendChild(h);
    for (const n of expedientes.slice(0, 20)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "palette-item";
      b.innerHTML = `<span class="pi-nombre">${escapeHtml(nombreInvestigadoVisible(n, true))}</span>` +
        `<span class="pi-meta">${escapeHtml(n.codigo_infraccion || "sin código")} · falta ${formatDate(n.fecha_falta)}</span>`;
      b.addEventListener("click", () => { cerrarPaleta(); openNotaDetail(n.id); });
      cont.appendChild(b);
      paleta.items.push(b);
    }
  }

  if (!efectivos.length && !expedientes.length) {
    paleta.resultados.innerHTML = `<p class="palette-empty" data-sin-coincidencias>Sin coincidencias para «${escapeHtml(q)}».</p>`;
    return;
  }
  paleta.resultados.appendChild(cont);
}

// Búsqueda en el texto de los escaneos ya leídos (tabla textos_escaneos). Va
// aparte y con pausa para no consultar en cada tecla; si la tabla aún no
// existe o falla, simplemente no muestra nada.
let busquedaEscaneosTimer = null;
let busquedaEscaneosSeq = 0;
function buscarEnEscaneos(q, yaListados) {
  clearTimeout(busquedaEscaneosTimer);
  const seq = ++busquedaEscaneosSeq;
  if (q.replace(/\s+/g, "").length < 3) return;
  busquedaEscaneosTimer = setTimeout(async () => {
    let filas = [];
    try {
      const { data, error } = await supabase.rpc("buscar_texto_escaneos", { p_q: q });
      if (error) return;
      filas = data || [];
    } catch { return; }
    if (seq !== busquedaEscaneosSeq || paleta.overlay.classList.contains("hidden")) return;
    const porNota = new Map();
    for (const f of filas) {
      if (yaListados.has(f.nota_id) || porNota.has(f.nota_id)) continue;
      const n = (state.notas || []).find((x) => x.id === f.nota_id);
      if (n) porNota.set(f.nota_id, { n, f });
    }
    if (!porNota.size) return;
    paleta.resultados.querySelector("[data-sin-coincidencias]")?.remove();
    const h = document.createElement("div");
    h.className = "palette-group-title";
    h.textContent = `En escaneos (${porNota.size})`;
    paleta.resultados.appendChild(h);
    for (const { n, f } of [...porNota.values()].slice(0, 20)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "palette-item";
      b.innerHTML = `<span class="pi-nombre">${escapeHtml(nombreInvestigadoVisible(n, true))}</span>` +
        `<span class="pi-meta">${escapeHtml(NOMBRE_TIPO[f.tipo] || "Escaneo")}: «${escapeHtml(f.fragmento || "")}»</span>`;
      b.addEventListener("click", () => { cerrarPaleta(); openNotaDetail(n.id); });
      paleta.resultados.appendChild(b);
      paleta.items.push(b);
    }
  }, 350);
}

// Guarda el texto leído de un escaneo para que el buscador lo encuentre.
// Nunca interrumpe el trabajo: si falla, se intenta en otra ocasión.
async function guardarTextoEscaneo(notaId, path, tipo, partes) {
  const texto = textoParaGuardar(partes);
  if (!notaId || !path || !textoUtil(texto)) return false;
  try {
    const { error } = await supabase.from("textos_escaneos").upsert({
      nota_id: notaId, path, tipo, texto, leido_at: new Date().toISOString(), leido_por: state.session?.user?.id || null,
    }, { onConflict: "nota_id,path" });
    return !error;
  } catch { return false; }
}

async function pathsYaLeidos(notaIds) {
  const leidos = new Set();
  try {
    for (let i = 0; i < notaIds.length; i += 200) {
      const { data, error } = await supabase.from("textos_escaneos").select("path").in("nota_id", notaIds.slice(i, i + 200));
      if (error) return null;
      for (const r of data || []) leidos.add(r.path);
    }
  } catch { return null; }
  return leidos;
}

// Lee un archivo del caso. conIa=false: solo el texto digital del PDF (gratis);
// conIa=true: también OCR con IA en las páginas escaneadas.
async function leerTextoArchivoCaso(path, conIa) {
  const { data: blob, error } = await supabase.storage.from("notas").download(path);
  if (error || !blob) return "";
  const nombre = path.split("/").pop() || "archivo";
  const tipo = blob.type || (/\.pdf$/i.test(nombre) ? "application/pdf" : "");
  const file = new File([blob], nombre, { type: tipo });
  if (tipo === "application/pdf" || /\.pdf$/i.test(nombre)) {
    if (conIa) return (await extraerTextoPorPagina(file)).join("\n\n");
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const textos = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const contenido = await (await pdf.getPage(i)).getTextContent();
      textos.push(contenido.items.map((it) => it.str).join(" "));
    }
    return textos.join("\n\n");
  }
  if (conIa && /^image\//.test(tipo)) return (await extractImagenTextoConOcr(file)) || "";
  return "";
}

// Revisión antes de firmar: lee lo que falte (texto digital; con IA solo si se
// pide) y compara los datos del caso con cada documento.
async function revisarAntesDeFirmar(nota, conIa) {
  const salida = $("revisionFirmaResultado");
  const btnIa = $("btnRevisarConIA");
  if (!salida) return;
  const botones = [$("btnRevisarCoherencia"), btnIa].filter(Boolean);
  botones.forEach((b) => { b.disabled = true; });
  try {
    salida.innerHTML = `<p class="muted small">Leyendo los documentos…</p>`;
    const leidos = await pathsYaLeidos([nota.id]);
    if (!leidos) { salida.innerHTML = `<p class="muted small">Falta crear en la base de datos la tabla del buscador (textos de escaneos).</p>`; return; }
    for (const a of pendientesDeLeer(nota, leidos)) {
      salida.innerHTML = `<p class="muted small">Leyendo ${escapeHtml(NOMBRE_TIPO[a.tipo])}${conIa ? " con IA" : ""}…</p>`;
      try { await guardarTextoEscaneo(nota.id, a.path, a.tipo, await leerTextoArchivoCaso(a.path, conIa)); } catch (err) { console.error(err); }
    }
    const { data, error } = await supabase.from("textos_escaneos").select("path, tipo, texto").eq("nota_id", nota.id);
    if (error) throw error;
    const actuales = new Set(archivosDelCaso(nota).map((a) => a.path));
    const docs = (data || []).filter((d) => actuales.has(d.path));
    const sinTexto = archivosDelCaso(nota).filter((a) => !docs.some((d) => d.path === a.path));
    const res = revisarCaso(nota, docs);
    const icono = { ok: "✓", distinto: "✗", no_aparece: "?" };
    const bloques = res.porDocumento.map((d) => `
      <div class="detail-field"><div class="label">${escapeHtml(NOMBRE_TIPO[d.tipo] || "Documento")}</div>
      <div class="value">${d.revisiones.length ? d.revisiones.map((r) => `<div class="${r.estado === "ok" ? "muted" : "text-danger"} small"><b>${icono[r.estado]} ${escapeHtml(r.campo)}:</b> ${escapeHtml(r.detalle)}</div>`).join("") : '<span class="muted small">Sin datos para comparar.</span>'}</div></div>`).join("");
    const resumen = !res.porDocumento.length ? "Todavía no hay texto leído de ningún documento."
      : res.distintos ? `Atención: ${res.distintos} dato(s) no coinciden. Revise antes de firmar.`
      : res.problemas ? `No hay datos contradictorios, pero ${res.problemas} dato(s) no se encontraron en el texto (puede ser una lectura incompleta).`
      : "Todo coincide en los documentos leídos.";
    salida.innerHTML = `<p class="small"><b>${escapeHtml(resumen)}</b></p><div class="detail-grid">${bloques}</div>` +
      (sinTexto.length ? `<p class="muted small">Sin texto legible: ${sinTexto.map((a) => escapeHtml(NOMBRE_TIPO[a.tipo])).join(", ")}${conIa ? "." : " (son escaneos; puede leerlos con IA)."}</p>` : "");
    btnIa?.classList.toggle("hidden", !sinTexto.length || conIa);
  } catch (err) {
    console.error(err);
    salida.innerHTML = `<p class="text-danger small">No se pudo revisar: ${escapeHtml(err.message || String(err))}</p>`;
  } finally {
    botones.forEach((b) => { b.disabled = false; });
  }
}

// Al abrir un caso: indexa en segundo plano el texto digital de sus PDF (sin IA).
const indexadosEnSesion = new Set();
async function indexarCasoEnSegundoPlano(nota) {
  if (!nota?.id || indexadosEnSesion.has(nota.id)) return;
  indexadosEnSesion.add(nota.id);
  const leidos = await pathsYaLeidos([nota.id]);
  if (!leidos) return;
  for (const a of pendientesDeLeer(nota, leidos)) {
    try { await guardarTextoEscaneo(nota.id, a.path, a.tipo, await leerTextoArchivoCaso(a.path, false)); } catch {}
  }
}

function copiarAlPortapapeles(texto, btnEl) {
  if (!texto) return;
  navigator.clipboard?.writeText(texto).then(() => {
    const meta = btnEl.querySelector(".pi-meta");
    if (!meta) return;
    const original = meta.textContent;
    meta.textContent = "CIP copiado ✓";
    setTimeout(() => { meta.textContent = original; }, 1200);
  }).catch(() => {});
}

function moverActivo(delta) {
  if (!paleta.items.length) return;
  paleta.items[paleta.activo]?.classList.remove("is-active");
  paleta.activo = (paleta.activo + delta + paleta.items.length) % paleta.items.length;
  const el = paleta.items[paleta.activo];
  el.classList.add("is-active");
  el.scrollIntoView({ block: "nearest" });
}

$("btnPaletaBuscar").addEventListener("click", abrirPaleta);
$("paletaCerrar").addEventListener("click", cerrarPaleta);
paleta.overlay.addEventListener("click", (e) => { if (e.target === paleta.overlay) cerrarPaleta(); });
paleta.input.addEventListener("input", (e) => renderPaleta(e.target.value));
paleta.input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); moverActivo(1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); moverActivo(-1); }
  else if (e.key === "Enter") { e.preventDefault(); paleta.items[paleta.activo]?.click(); }
});

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === "k" || e.key === "K")) {
    e.preventDefault();
    if (paleta.overlay.classList.contains("hidden")) abrirPaleta(); else cerrarPaleta();
  } else if (e.key === "Escape" && !paleta.overlay.classList.contains("hidden")) {
    cerrarPaleta();
  }
});

// ---------- Auth ----------
async function loadProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("email, role, cip")
    .eq("id", userId)
    .single();
  if (error) {
    console.error(error);
    toast("No se pudo leer su perfil. Compruebe su conexión y recargue la página.");
    return;
  }
  state.role = data.role;
  state.email = data.email;
  // El CIP dice cuáles notas son suyas (en las que figura como oficial que constató).
  // Con la misma regla que cip_actual() en la base: el de su perfil o, en las cuentas
  // antiguas "{cip}@moralydisciplina.local", el del correo. En una cuenta de Google lo
  // que va antes de la @ NO es un CIP: tomarlo así le quitaba sus propios expedientes.
  state.cip = cipDeCuenta(data);
  // El correo interno de las cuentas de CIP no se muestra tal cual: basta el CIP.
  $("userEmail").textContent = esCuentaCip(state.email) ? `CIP ${state.cip}` : (state.email || "");
  $("userRole").textContent = state.role;
  document.querySelectorAll(".admin-only").forEach((el) => {
    el.classList.toggle("hidden", state.role !== "admin");
  });
}

// Segundo factor: si la cuenta tiene token activado en la app Faltos, la sesión no
// sirve hasta escribir el código de 6 dígitos. Quien no tenga token entra como siempre.
async function faltaElToken() {
  try {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) return false;
    return data.nextLevel === "aal2" && data.currentLevel !== "aal2";
  } catch (err) {
    // Ante cualquier fallo inesperado NO se bloquea el ingreso: el token es una
    // protección extra y no debe dejar a nadie fuera por un error de red.
    console.error("No se pudo comprobar el token:", err);
    return false;
  }
}

// true si la base exige cambiar la clave antes de operar. Si la consulta falla (red,
// función aún no instalada) NO se bloquea el navegador: el servidor ya no entrega
// datos a una cuenta pendiente, con o sin esta ventana.
async function necesitaCambiarClave() {
  const { data, error } = await supabase.rpc("necesita_cambiar_clave");
  if (error) { console.warn("necesita_cambiar_clave:", error.message); return false; }
  return data === true;
}

async function onAuthed(session) {
  state.session = session;
  // Si mientras carga se cierra la sesión o entra otra persona, esta entrada ya no pinta nada.
  const vigente = () => state.session?.user?.id === session.user.id;
  void enviarErrores();
  const pideToken = await faltaElToken();
  if (!vigente()) return;
  if (pideToken) {
    $("topbar").classList.add("hidden");
    $("tokenError").classList.add("hidden");
    $("tokenCodigo").value = "";
    showView("view-token");
    $("tokenCodigo").focus();
    return;
  }
  // El cambio de clave se exige en el SERVIDOR: si la clave es la inicial, la base
  // marca la cuenta y no le da acceso a nada hasta que la clave cambie de verdad.
  // Aquí solo se muestra la ventana para hacerlo.
  try { await supabase.rpc("exigir_cambio_si_clave_inicial"); } catch (err) { console.warn(err); }
  const pideClave = await necesitaCambiarClave();
  if (!vigente()) return;
  if (pideClave) {
    $("topbar").classList.add("hidden");
    showView("view-login");
    // Si ya está abierta (entró con la clave inicial), no se borra lo que esté escribiendo.
    if ($("modalCambiarClave").classList.contains("hidden")) abrirCambioClave({ obligatorio: true });
    return;
  }
  // Cuenta de Google aún sin aprobar, o cuenta de CIP retirada: no puede leer las
  // políticas ni nada más, así que se le muestra su solicitud antes que ellas.
  if (!(await cuentaAprobada(session.user))) return;
  if (!EN_APP_ANDROID && !(await politicasAlDia())) return;
  await loadProfile(session.user.id);
  if (!vigente()) return;
  $("topbar").classList.remove("hidden");
  actualizarAvisoMigrar();
  void prepararAlertasMovil();
  const sencillo = usaInicioSencillo();
  document.body.classList.toggle("modo-sencillo", sencillo);
  $("btnInicioSencillo").classList.toggle("hidden", !sencillo);
  showView(sencillo ? "view-inicio" : "view-dashboard");
  void actualizarAvisoToken();
  // El padrón y las notas se piden a la vez, pero las notas se pintan cuando el padrón
  // ya llegó (padronListo): renderNotasTable decide con él si muestra "Descargar
  // Imputación", y sin padrón el botón no aparecía en ninguna fila.
  const padron = loadEfectivos();
  loadNotas();
  abrirVistaDelEnlace();
  await padron;
  if (!vigente()) return;
  // Se precarga en segundo plano (no se espera) para que estén listas en
  // cuanto se abra el modal de Orden de Sanción o el asistente flotante,
  // sin retrasar el inicio de sesión.
  loadDirectivasView();
  // Roles de servicio: el admin los usa desde el modal de nueva nota para
  // resolver el puesto por fecha sin visitar la pestaña.
  if (state.role === "admin") { loadRolesServicio(); void avisarRespaldoCaido(); }
}

// Enlace directo a una pestaña (…/#cuentas, desde un aviso del bot): se abre si existe y
// la persona puede verla (lib/vistaDelEnlace.js); si no, se queda en el inicio de siempre.
function abrirVistaDelEnlace() {
  const caso = casoDelEnlace(location.hash);
  if (caso) {
    history.replaceState(null, "", location.pathname + location.search);
    void openNotaDetail(caso);
    return;
  }
  const disponibles = [...document.querySelectorAll(".tab-btn[data-view]")]
    .filter((b) => !b.classList.contains("hidden")).map((b) => b.dataset.view);
  const vista = vistaDelEnlace(location.hash, disponibles);
  if (!vista) return;
  document.querySelector(`.tab-btn[data-view="${vista}"]`)?.click();
  // El enlace sirve una vez: al recargar después, la página abre el inicio de siempre.
  history.replaceState(null, "", location.pathname + location.search);
}
// De vuelta de dar el permiso en Google: se dice cómo salió y se deja abierta Recepción.
{
  const drive = resultadoDeDrive(location.hash);
  if (drive) {
    history.replaceState(null, "", `${location.pathname}${location.search}#recepcion`);
    toast(drive.texto, drive.ok ? "ok" : "info", 20000);
  }
}
// Con la página ya abierta, un enlace nuevo (otro aviso) cambia solo el «#…».
window.addEventListener("hashchange", () => {
  if (!$("topbar").classList.contains("hidden")) abrirVistaDelEnlace();
});

// true mientras se sale para entrar con Google: la página ya se está yendo.
let saliendoHaciaGoogle = false;
function onSignedOut() {
  const habiaSesion = !!state.session;
  $("view-agentes")?.remove();
  state.session = null;
  $("avisoMigrarGoogle").classList.add("hidden");
  cerrarRestablecerClave();
  state.role = null; state.email = null; state.cip = null;
  state.notas = []; state.efectivos = []; state.remisiones = [];
  state.expedientesRemitidos = []; state.currentNotaId = null;
  state.asistenteHistorial = []; state.rolesServicio = []; state.directivas = []; state.testigoActa = null;
  $("estadoSincronizacion")?.remove();
  $("topbar").classList.add("hidden");
  document.body.classList.remove("modo-sencillo");
  $("tokenRecuperacion").classList.add("hidden");
  showView("view-login");
  // En una computadora compartida no puede quedar nada de la persona anterior: ni en
  // memoria ni escrito en las pestañas ocultas (la siguiente alcanzaba a ver su lista).
  if (habiaSesion && !EN_APP_ANDROID && !saliendoHaciaGoogle) location.reload();
}

// Al abrir la página con la sesión guardada se veía un momento el formulario de ingreso,
// como si hubiera que entrar otra vez.
let esperaAbrirSesion = null;
function avisarQueAbreSesion(abriendo) {
  clearTimeout(esperaAbrirSesion);
  $("abriendoSesion").textContent = "Abriendo su sesión…";
  $("abriendoSesion").classList.toggle("hidden", !abriendo);
  document.querySelector("#loginForm .ingreso-faltos").classList.toggle("hidden", abriendo);
  if (abriendo) esperaAbrirSesion = setTimeout(() => {
    $("abriendoSesion").textContent = "Está tardando más de lo normal. Compruebe su conexión o recargue la página.";
  }, 15000);
}

// Supabase avisa de la misma sesión por varios caminos (al abrir la página, por dos a la
// vez). La entrada se hace UNA sola vez: antes se consultaba todo dos veces.
let entradaEnCurso = null;
function sesionRecibida(session) {
  // Supabase repite SIGNED_IN / TOKEN_REFRESHED con la MISMA sesión al volver a la
  // pestaña o al renovarse el token. Antes cada repetición ejecutaba onAuthed, que
  // manda a "Expedientes" y recarga todo: quien estaba en Seguimiento, en un
  // expediente o con una ficha abierta era devuelto al inicio sin haber hecho nada.
  // Si esa persona ya está dentro de la app, solo se actualiza el token.
  const usuario = session.user.id;
  const mismaPersona = state.session?.user?.id === usuario;
  // En las políticas, el código del token, la solicitud de acceso o el cambio de clave la
  // barra está oculta, pero repetir onAuthed borraría lo que la persona ya escribió.
  const yaEnLaApp = mismaPersona && ["topbar", "view-politicas", "view-acceso", "view-token", "modalCambiarClave"]
    .some((id) => !$(id).classList.contains("hidden"));
  if (yaEnLaApp || entradaEnCurso?.usuario === usuario) { state.session = session; return; }
  const esta = { usuario };
  entradaEnCurso = esta;
  avisarQueAbreSesion(true);
  Promise.resolve(onAuthed(session)).catch((err) => {
    console.error(err);
    toast("No se pudo completar el ingreso. Compruebe su conexión y recargue la página.");
  }).finally(() => {
    if (entradaEnCurso !== esta) return;
    entradaEnCurso = null;
    avisarQueAbreSesion(false);
  });
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (session) sesionRecibida(session); else onSignedOut();
});

supabase.auth.getSession().then(({ data }) => {
  if (data.session) sesionRecibida(data.session); else onSignedOut();
}).catch((err) => { console.error(err); onSignedOut(); });

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("loginError").classList.add("hidden");
  let email = $("loginEmail").value.trim();
  // Los oficiales inician sesión solo con su CIP (Supabase exige un correo
  // internamente, así que si lo escrito es puro número se le agrega el
  // dominio interno sin que el usuario tenga que verlo ni escribirlo).
  if (/^\d+$/.test(email)) email = `${email}@moralydisciplina.local`;
  const password = $("loginPassword").value;
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Ingresando...");
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      $("loginError").textContent = "Correo o clave incorrectos.";
      $("loginError").classList.remove("hidden");
    } else {
      // Entró con la clave inicial (su propio CIP, que figura en los documentos):
      // se le exige cambiarla ya. Si esto fallara por lo que fuera, NUNCA debe
      // impedir el ingreso -- el aviso es una protección extra, no un requisito
      // para usar la app.
      try {
        if (esClaveInicial($("loginEmail").value, password)) abrirCambioClave({ obligatorio: true, claveActual: password });
      } catch (err) {
        console.error("No se pudo abrir el cambio de clave:", err);
      }
    }
  } finally {
    ocuparBoton(btn, false);
  }
});

// Entrar con Google, igual que en la app Faltos. Existe porque la clave de este
// formulario vive en Supabase y NO es la de Google: quien entró con Google no tiene
// por qué conocerla, y antes se quedaba fuera al usar la web desde una computadora.
async function entrarConGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.href.split("#")[0].split("?")[0] },
  });
  if (error) throw error;
  // Sin error el navegador ya se está yendo a Google.
}

$("btnEntrarGoogle").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  $("googleError").classList.add("hidden");
  ocuparBoton(btn, true, "Abriendo Google...");
  try {
    await entrarConGoogle();
  } catch (err) {
    $("googleError").textContent = "No se pudo abrir el acceso con Google: " + (err.message || err);
    $("googleError").classList.remove("hidden");
    ocuparBoton(btn, false);
  }
});

// Quien entró con CIP pasa a Google: se cierra esta sesión y se abre Google. Dentro de
// la app Android Google no funciona en la vista web: se usa el botón de la aplicación.
async function salirYEntrarConGoogle() {
  saliendoHaciaGoogle = true;
  await supabase.auth.signOut();
  if (EN_APP_ANDROID) {
    toast("Vuelva atrás y pulse «Continuar con Google» en la aplicación. Luego llene su solicitud con su CIP.", "ok", 12000);
    return;
  }
  try { await entrarConGoogle(); } catch (err) {
    saliendoHaciaGoogle = false;
    toast("No se pudo abrir Google: " + (err.message || err));
  }
}

// ---------- Solicitud de acceso (cuenta de Google sin aprobar) ----------
// Devuelve true si la cuenta puede seguir. Si la consulta falla NO se bloquea: el
// servidor (RLS) ya no entrega datos a una cuenta sin aprobar.
async function cuentaAprobada(user) {
  try {
    const [{ data: perfil, error }, { data: solicitudes }] = await Promise.all([
      supabase.from("profiles").select("email, estado").eq("id", user.id).maybeSingle(),
      supabase.from("solicitudes_acceso").select("user_id").eq("user_id", user.id),
    ]);
    if (error || !perfil) return true;
    const vista = vistaDeAcceso(perfil, (solicitudes || []).length > 0);
    if (vista === "aprobada") return true;
    mostrarAcceso(vista);
    return false;
  } catch (err) {
    console.warn("No se pudo comprobar la cuenta:", err);
    return true;
  }
}

function mostrarAcceso(vista) {
  const textos = {
    formulario: ["Solicitud de acceso", "Complete sus datos. Un administrador verificará su identidad y aprobará su cuenta; hasta entonces no verá información."],
    en_revision: ["Solicitud en revisión", "Su solicitud fue enviada. Cuando el administrador la apruebe, pulse «Ya me aprobaron: entrar»."],
    rechazada: ["Cuenta no aprobada", "Su solicitud de acceso no fue aprobada. Si cree que es un error, comuníquese con el administrador."],
    retirada: ["Esta cuenta de CIP fue retirada", "Ahora se entra con Google. Cierre sesión y pulse «Continuar con Google»; si aún no lo hizo, llene su solicitud con su CIP."],
  };
  const [titulo, mensaje] = textos[vista] || textos.rechazada;
  $("topbar").classList.add("hidden");
  $("accesoTitulo").textContent = titulo;
  $("accesoMensaje").textContent = mensaje;
  $("solicitudForm").classList.toggle("hidden", vista !== "formulario");
  $("btnAccesoActualizar").classList.toggle("hidden", vista !== "en_revision");
  $("btnAccesoGoogle").classList.toggle("hidden", vista !== "retirada");
  $("solicitudError").classList.add("hidden");
  showView("view-acceso");
}

$("solicitudForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("solicitudError");
  errEl.classList.add("hidden");
  const { datos, error: problema } = validarSolicitud({
    grado: $("solGrado").value, apellidos: $("solApellidos").value, nombres: $("solNombres").value,
    cip: $("solCip").value, dni: $("solDni").value, telefono: $("solTelefono").value, acepta: $("solAcepta").checked,
  });
  if (problema) { errEl.textContent = problema; errEl.classList.remove("hidden"); return; }
  const btn = $("btnEnviarSolicitud");
  ocuparBoton(btn, true, "Enviando...");
  try {
    const user = state.session?.user;
    if (!user) throw new Error("La sesión se cerró; vuelva a entrar.");
    // Misma versión de términos que registra la app Android (ConfigSupabase.VERSION_TERMINOS).
    const { error: errTerminos } = await supabase.from("aceptaciones_terminos")
      .upsert({ user_id: user.id, version: "3" }, { onConflict: "user_id,version", ignoreDuplicates: true });
    if (errTerminos) throw errTerminos;
    const { error } = await supabase.from("solicitudes_acceso")
      .upsert({ user_id: user.id, email: user.email, ...datos }, { onConflict: "user_id" });
    if (error) throw error;
    mostrarAcceso("en_revision");
  } catch (err) {
    errEl.textContent = "No se pudo enviar la solicitud: " + (err.message || err) + ".";
    errEl.classList.remove("hidden");
  } finally {
    ocuparBoton(btn, false);
  }
});
$("btnAccesoActualizar").addEventListener("click", async (e) => {
  if (!state.session) return;
  const btn = e.currentTarget;
  ocuparBoton(btn, true, "Comprobando...");
  try {
    await onAuthed(state.session);
    if (!$("view-acceso").classList.contains("hidden")) toast("Su solicitud todavía está en revisión.", "info");
  } finally { ocuparBoton(btn, false); }
});
$("btnAccesoGoogle").addEventListener("click", salirYEntrarConGoogle);
$("btnAccesoSalir").addEventListener("click", () => supabase.auth.signOut());

// Aviso a quien todavía entra con su cuenta de CIP (los administradores la conservan).
function actualizarAvisoMigrar() {
  let pospuesto = false;
  try { pospuesto = sessionStorage.getItem("faltos.migrarLuego") === "1"; } catch (_) {}
  const mostrar = esCuentaCip(state.email) && state.role !== "admin" && !pospuesto;
  $("avisoMigrarGoogle").classList.toggle("hidden", !mostrar);
}
$("btnMigrarGoogle").addEventListener("click", salirYEntrarConGoogle);
$("btnMigrarLuego").addEventListener("click", () => {
  try { sessionStorage.setItem("faltos.migrarLuego", "1"); } catch (_) {}
  $("avisoMigrarGoogle").classList.add("hidden");
});

$("tokenForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("tokenError");
  errEl.classList.add("hidden");
  const code = $("tokenCodigo").value.trim();
  if (!/^\d{6}$/.test(code)) {
    errEl.textContent = "El código son 6 dígitos.";
    errEl.classList.remove("hidden");
    return;
  }
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Verificando...");
  try {
    const { data: factores, error: errFactores } = await supabase.auth.mfa.listFactors();
    if (errFactores) throw errFactores;
    const factor = (factores.totp || [])[0];
    if (!factor) throw new Error("Esta cuenta no tiene un token activado.");
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (error) {
      errEl.textContent = "Código incorrecto o vencido. Escriba el que muestra la app en este momento.";
      errEl.classList.remove("hidden");
      $("tokenCodigo").value = "";
      $("tokenCodigo").focus();
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (data.session) await onAuthed(data.session);
  } catch (err) {
    errEl.textContent = "Error: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally {
    ocuparBoton(btn, false);
  }
});

$("tokenSalir").addEventListener("click", async () => {
  await supabase.auth.signOut();
});

$("btnLogout").addEventListener("click", async () => {
  await supabase.auth.signOut();
});

// ---------- Cambio de clave ----------
// Obligatorio al ingresar con la clave inicial (sin botón de cerrar: solo
// cambiarla o cerrar sesión); voluntario desde el botón "Cambiar clave".
let cambioClave = { obligatorio: false, claveActual: "" };

function abrirCambioClave({ obligatorio = false, claveActual = "" } = {}) {
  cambioClave = { obligatorio, claveActual };
  $("cambiarClaveForm").reset();
  $("ccError").classList.add("hidden");
  $("cambiarClaveAviso").classList.toggle("hidden", !obligatorio);
  $("btnCerrarCambiarClave").classList.toggle("hidden", obligatorio);
  $("modalCambiarClave").classList.remove("hidden");
  $("ccNueva").focus();
}

function cerrarCambioClave() {
  $("modalCambiarClave").classList.add("hidden");
  $("cambiarClaveForm").reset();
  cambioClave = { obligatorio: false, claveActual: "" };
}

$("btnCambiarClave").addEventListener("click", () => abrirCambioClave());

// ¿Olvidó su clave? Las cuentas son "{cip}@moralydisciplina.local": no hay correo al
// que enviar un enlace, así que la clave temporal la genera un administrador.
$("btnOlvideClave").addEventListener("click", (e) => {
  const ayuda = $("olvideClaveAyuda");
  const abrir = ayuda.classList.contains("hidden");
  ayuda.classList.toggle("hidden", !abrir);
  e.currentTarget.setAttribute("aria-expanded", String(abrir));
});

function abrirRestablecerClave() {
  $("restablecerClaveForm").reset();
  $("rcError").classList.add("hidden");
  $("rcResultado").classList.add("hidden");
  $("rcClave").textContent = "";
  $("btnCopiarClaveTemporal").classList.add("hidden");
  $("modalRestablecerClave").classList.remove("hidden");
  $("rcCip").focus();
}
function cerrarRestablecerClave() {
  $("modalRestablecerClave").classList.add("hidden");
  // La clave temporal no se deja en la página después de cerrar.
  $("rcClave").textContent = "";
  $("restablecerClaveForm").reset();
}
$("btnRestablecerClave").addEventListener("click", abrirRestablecerClave);
$("btnCuentasRestablecer").addEventListener("click", abrirRestablecerClave);

// Dentro de la app Android esta página solo se abre al elegir «Ingresar con correo o
// CIP»: el formulario se muestra ya desplegado.
if (EN_APP_ANDROID) $("accesoCip").open = true;

// ---------- Cuentas (administrador) ----------
async function loadCuentasView() {
  const estadoEl = $("cuentasEstado");
  estadoEl.textContent = "Cargando cuentas...";
  try {
    const [perfiles, solicitudes] = await Promise.all([
      supabase.from("profiles").select("id, email, role, estado, cip"),
      supabase.from("solicitudes_acceso").select("user_id, email, grado, apellidos, nombres, cip, dni, telefono, creado_at"),
    ]);
    if (perfiles.error) throw perfiles.error;
    if (solicitudes.error) throw solicitudes.error;
    state.cuentas = organizarCuentas(perfiles.data || [], solicitudes.data || []);
    estadoEl.textContent = state.cuentas.sinSolicitud.length
      ? `${state.cuentas.sinSolicitud.length} cuenta(s) de Google entraron pero aún no llenaron su solicitud.`
      : "";
    renderCuentas();
  } catch (err) {
    console.error(err);
    estadoEl.textContent = "No se pudieron cargar las cuentas: " + (err.message || err);
  }
}

function renderCuentas() {
  const { porAprobar, porRetirar, porMigrar } = state.cuentas;
  $("cuentasPorAprobarN").textContent = porAprobar.length;
  $("cuentasPorRetirarN").textContent = porRetirar.length;
  $("cuentasPorMigrarN").textContent = porMigrar.length;
  $("cuentasPorAprobar").innerHTML = porAprobar.length ? porAprobar.map(({ perfil, solicitud: s, cuentaCip }) => `
    <div class="cuenta-item" data-id="${escapeHtml(perfil.id)}">
      <div>
        <strong>${escapeHtml(`${s.grado} ${s.apellidos}, ${s.nombres}`)}</strong>
        <p class="muted small">CIP ${escapeHtml(s.cip)} · DNI ${escapeHtml(s.dni)} · Tel. ${escapeHtml(s.telefono)} · ${escapeHtml(s.email || perfil.email || "")}</p>
        <p class="muted small">${cuentaCip ? "Tiene una cuenta antigua de CIP: se retirará al aprobar." : "No tiene cuenta antigua de CIP."}</p>
      </div>
      <div class="cuenta-acciones">
        <button type="button" class="btn-ghost btn-cuenta-rechazar">Rechazar</button>
        <button type="button" class="btn-primary btn-cuenta-aprobar">Aprobar</button>
      </div>
    </div>`).join("") : `<p class="muted small">No hay solicitudes pendientes.</p>`;
  $("cuentasPorRetirar").innerHTML = porRetirar.length ? porRetirar.map(({ cuentaCip, cuentaGoogle }) => `
    <div class="cuenta-item" data-id="${escapeHtml(cuentaCip.id)}">
      <div>
        <strong>CIP ${escapeHtml(cipDeCuenta(cuentaCip))}</strong>
        <p class="muted small">Ya entra con Google: ${escapeHtml(cuentaGoogle.email || "")}</p>
      </div>
      <div class="cuenta-acciones"><button type="button" class="btn-secondary btn-cuenta-retirar">Retirar cuenta de CIP</button></div>
    </div>`).join("") : `<p class="muted small">Nada por retirar.</p>`;
  $("cuentasPorMigrar").innerHTML = porMigrar.length
    ? `<div class="cuentas-cips">${porMigrar.map((p) => `<span class="badge">CIP ${escapeHtml(cipDeCuenta(p))}</span>`).join("")}</div>`
    : `<p class="muted small">Todos los usuarios ya entran con Google.</p>`;
}

async function accionCuenta(btn, rpcs, mensajeOk) {
  ocuparBoton(btn, true, "Guardando...");
  try {
    for (const [nombre, args] of rpcs) {
      const { error } = await supabase.rpc(nombre, args);
      if (error) throw error;
    }
    toast(mensajeOk, "ok");
  } catch (err) {
    toast("No se pudo completar: " + (err.message || err));
  }
  // También si falló: de varios pasos pudo hacerse el primero, y la lista muestra lo que quedó.
  await loadCuentasView();
  ocuparBoton(btn, false);
}

$("view-cuentas").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  const item = btn?.closest(".cuenta-item");
  if (!item) return;
  const id = item.dataset.id;
  if (btn.classList.contains("btn-cuenta-aprobar")) {
    const x = state.cuentas.porAprobar.find((c) => c.perfil.id === id);
    if (!x) return;
    const nombre = `${x.solicitud.grado} ${x.solicitud.apellidos}, ${x.solicitud.nombres} (CIP ${x.solicitud.cip})`;
    if (!confirm(`¿Aprobar a ${nombre}?${x.cuentaCip ? "\n\nSu cuenta antigua de CIP se retirará: desde ahora entrará solo con Google." : ""}`)) return;
    const rpcs = [["aprobar_solicitud", { p_user_id: id, p_rol: "viewer" }]];
    if (x.cuentaCip) rpcs.push(["rechazar_solicitud", { p_user_id: x.cuentaCip.id }]);
    void accionCuenta(btn, rpcs, "Cuenta aprobada.");
  } else if (btn.classList.contains("btn-cuenta-rechazar")) {
    if (!confirm("¿Rechazar esta solicitud? La persona no podrá ver información.")) return;
    void accionCuenta(btn, [["rechazar_solicitud", { p_user_id: id }]], "Solicitud rechazada.");
  } else if (btn.classList.contains("btn-cuenta-retirar")) {
    if (!confirm("¿Retirar esta cuenta de CIP? Su dueño seguirá entrando con Google; lo que hizo con ella se conserva.")) return;
    void accionCuenta(btn, [["rechazar_solicitud", { p_user_id: id }]], "Cuenta de CIP retirada.");
  }
});
$("btnCerrarRestablecerClave").addEventListener("click", cerrarRestablecerClave);
$("restablecerClaveForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("rcError");
  errEl.classList.add("hidden");
  const cip = $("rcCip").value.trim();
  if (!/^\d{4,10}$/.test(cip)) {
    errEl.textContent = "Escriba el CIP del usuario (solo números).";
    errEl.classList.remove("hidden");
    return;
  }
  if (!confirm(`¿Restablecer la clave del CIP ${cip}? Su clave actual dejará de funcionar y se cerrarán sus sesiones abiertas.`)) return;
  const btn = $("btnRestablecerConfirmar");
  ocuparBoton(btn, true, "Generando...");
  try {
    const { data, error } = await supabase.rpc("restablecer_clave_usuario", { p_cip: cip });
    if (error || !data) {
      errEl.textContent = "No se pudo restablecer: " + (error?.message || "respuesta vacía") + ".";
      errEl.classList.remove("hidden");
      return;
    }
    $("rcResultadoCip").textContent = cip;
    $("rcClave").textContent = data;
    $("rcResultado").classList.remove("hidden");
    $("btnCopiarClaveTemporal").classList.remove("hidden");
    toast(`Clave del CIP ${cip} restablecida.`, "ok");
  } finally {
    ocuparBoton(btn, false);
  }
});
$("btnCopiarClaveTemporal").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("rcClave").textContent);
    toast("Clave temporal copiada.", "ok");
  } catch {
    toast("No se pudo copiar; selecciónela y cópiela a mano.");
  }
});

// Aviso de privacidad (Ley 29733): visible desde el acceso y desde Cumplimiento.
document.querySelectorAll("[data-abrir-aviso]").forEach((b) => b.addEventListener("click", () => $("modalAviso").classList.remove("hidden")));
$("btnCerrarAviso").addEventListener("click", () => $("modalAviso").classList.add("hidden"));
$("modalAviso").addEventListener("click", (e) => { if (e.target === $("modalAviso")) $("modalAviso").classList.add("hidden"); });
$("btnCerrarCambiarClave").addEventListener("click", cerrarCambioClave);
$("btnSalirCambiarClave").addEventListener("click", async () => {
  cerrarCambioClave();
  await supabase.auth.signOut();
});
$("cambiarClaveForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("ccError");
  errEl.classList.add("hidden");
  const problema = validarClaveNueva($("ccNueva").value, $("ccRepite").value, cambioClave.claveActual);
  if (problema) {
    errEl.textContent = problema;
    errEl.classList.remove("hidden");
    return;
  }
  const btn = $("btnGuardarClave");
  ocuparBoton(btn, true, "Guardando...");
  try {
    const { error } = await supabase.auth.updateUser({ password: $("ccNueva").value });
    if (error) {
      errEl.textContent = "No se pudo cambiar la clave: " + (error.message || "error de red o de sesión") + ".";
      errEl.classList.remove("hidden");
      return;
    }
    // El servidor comprueba que la clave cambió de verdad y levanta la marca.
    const { data: confirmada, error: errConfirma } = await supabase.rpc("confirmar_cambio_clave");
    if (errConfirma || confirmada === false) {
      errEl.textContent = "La clave se guardó pero no pudo validarse. Cierre sesión, ingrese con la clave nueva y repita el cambio.";
      errEl.classList.remove("hidden");
      return;
    }
    const eraObligatorio = cambioClave.obligatorio;
    cerrarCambioClave();
    toast("Clave actualizada.", "ok");
    if (eraObligatorio && state.session) await onAuthed(state.session);
  } finally {
    ocuparBoton(btn, false);
  }
});

// ---------- Notas informativas ----------
// { silencioso } es la actualización automática: si falla no avisa, ya se verá al usarla.
// { renovar } va después de guardar (ver cargaCompartida).
async function loadNotas(opciones) {
  return cargarNotasCompletas(opciones);
}
// nota_id -> primera vez que se generó la Imputación en la app. Sirve para los
// casos que quedaron sin fecha de notificación (antes, cuando la descargaba un
// oficial, la fecha no se guardaba): la bandeja y el detalle proponen esa
// fecha para registrarla con un clic. La RLS ya limita qué filas ve cada uno.
let imputacionesGeneradas = new Map();
async function cargarImputacionesGeneradas() {
  try {
    const data = await leerTodasLasPaginas(() => supabase.from("documentos_generados")
      .select("nota_id, generado_at").eq("tipo", "imputacion").order("generado_at", { ascending: true }).order("id"));
    const mapa = new Map();
    for (const d of data) if (d.nota_id && !mapa.has(d.nota_id)) mapa.set(d.nota_id, d.generado_at);
    imputacionesGeneradas = mapa;
  } catch (error) { console.error(error); }
}
// Días no laborables decretados (tabla dias_no_laborables). Entran en todos los
// cómputos de días hábiles (plazo de descargo, apelación). Si la tabla no existe
// todavía, se cuenta con fines de semana y feriados nacionales.
async function cargarDiasNoLaborables() {
  try {
    const { data, error } = await supabase.from("dias_no_laborables").select("fecha,motivo").order("fecha");
    if (error) {
      // Solo si la tabla no existe se pide aplicar el cambio; un corte de red no borra lo ya cargado.
      if (["42P01", "PGRST205"].includes(error.code)) state.diasNoLaborables = null;
      else console.error(error);
      return;
    }
    state.diasNoLaborables = data || [];
    fijarDiasNoLaborables(state.diasNoLaborables.map((d) => d.fecha));
  } catch (err) { console.error(err); }
}

function renderCalendarioDias() {
  const cuerpo = $("calendarioDiasCuerpo");
  if (!cuerpo) return;
  const anio = Number(hoyLima().slice(0, 4));
  const hoy = hoyLima();
  const fila = (d, extra = "") => `<li${d.fecha < hoy ? ' class="muted"' : ""}>${formatDate(d.fecha)} — ${escapeHtml(d.motivo)}${extra}</li>`;
  const feriados = [anio, anio + 1].map((a) => `<p class="label">Feriados nacionales ${a} (se calculan solos)</p>
    <ul class="small">${listaFeriados(a).map((d) => fila(d)).join("")}</ul>`).join("");
  const extras = state.diasNoLaborables;
  const decretados = extras === null
    ? `<p class="muted small">Falta aplicar en la base de datos el cambio de «días no laborables».</p>`
    : `<p class="label">Días no laborables decretados y feriados regionales</p>
      ${extras?.length ? `<ul class="small">${extras.map((d) => fila(d, ` <button type="button" class="btn-ghost" data-quitar-dia="${d.fecha}">Quitar</button>`)).join("")}</ul>`
        : '<p class="muted small">Ninguno cargado.</p>'}
      <form id="formDiaNoLaborable" class="grid-2">
        <label>Fecha<input type="date" id="dnlFecha" required /></label>
        <label>Motivo (ej. «Día no laborable, D.S. N.° …»)<input type="text" id="dnlMotivo" required minlength="3" maxlength="200" /></label>
        <p id="dnlError" class="error hidden" role="alert"></p>
        <button type="submit" class="btn-primary">Agregar día no laborable</button>
      </form>`;
  cuerpo.innerHTML = `<p class="muted small">Todos los plazos en días hábiles (descargo, apelación) saltan sábados, domingos, los feriados nacionales y los días que cargue aquí. Agregue cada día no laborable cuando se publique el decreto.</p>${decretados}${feriados}`;
  $("formDiaNoLaborable")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("dnlError");
    errEl.classList.add("hidden");
    const fecha = $("dnlFecha").value, motivo = $("dnlMotivo").value.trim();
    if (!fecha || motivo.length < 3) return;
    const btn = e.target.querySelector("button[type=submit]");
    ocuparBoton(btn, true, "Agregando...");
    const { error } = await supabase.from("dias_no_laborables").insert({ fecha, motivo });
    ocuparBoton(btn, false);
    if (error) { errEl.textContent = /duplicate/i.test(error.message) ? "Esa fecha ya está cargada." : "Error: " + error.message; errEl.classList.remove("hidden"); return; }
    toast("Día no laborable agregado. Los plazos ya lo descuentan.", "ok");
    await cargarDiasNoLaborables();
    renderCalendarioDias();
    renderAgendaNotas();
  });
  cuerpo.querySelectorAll("[data-quitar-dia]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm(`¿Quitar el ${formatDate(b.dataset.quitarDia)} de los días no laborables? Los plazos se volverán a contar con ese día.`)) return;
    const { error } = await supabase.from("dias_no_laborables").delete().eq("fecha", b.dataset.quitarDia);
    if (error) { toast("No se pudo quitar: " + error.message); return; }
    await cargarDiasNoLaborables();
    renderCalendarioDias();
    renderAgendaNotas();
  }));
}

const cargarNotasCompletas = cargaCompartida(async ({ silencioso = false } = {}) => {
  const usuario = state.session?.user?.id;
  let data;
  try {
    data = await leerTodasLasPaginas(() => supabase.from("notas_informativas")
      .select("*, expedientes(*)").order("fecha_falta", { ascending: false }).order("id"));
    if (!usuario || usuario !== state.session?.user?.id) return false;
    const [remisiones] = await Promise.all([cargarRemisiones({ silencioso }), cargarImputacionesGeneradas(), cargarDiasNoLaborables()]);
    if (!remisiones) return false;
    // La tabla decide con el padrón si muestra «Descargar Imputación».
    await padronListo;
  } catch (error) {
    if (silencioso) console.error(error);
    else toast("No se pudieron actualizar los expedientes. Compruebe su conexión y vuelva a intentar.");
    return false;
  }
  if (usuario !== state.session?.user?.id) return false;
  // La política de RLS "ve notas propias o es admin" ya filtra en el
  // servidor qué filas puede ver este usuario (por oficial_constato_cip);
  // el navegador nunca recibe las que no le corresponden, así que aquí ya
  // no hace falta (ni conviene) repetir el filtro en JavaScript.
  state.notas = data || [];
  renderResumenRapidoNotas();
  renderBandejaAccionesNotas();
  // Inicio (Expedientes): solo lo pendiente. Seguimiento: solo lo resuelto.
  renderTablaExpedientes();
  aplicarFiltrosNotas();
  return true;
});

let notasVisibles = [];

// Filtro rápido de «Expedientes» (lib/filtroExpedientes.js): un texto y, al
// tocar un contador de «Prioridades de hoy», su etapa. Se conserva al
// actualizarse los datos, hasta que la persona lo quite.
const filtroExpedientes = { texto: "", etapa: "" };

function renderTablaExpedientes() {
  const pendientes = (state.notas || []).filter((n) => !notaConcluida(n));
  const lista = filtrarExpedientes(pendientes, filtroExpedientes);
  const activo = !!(filtroExpedientes.texto.trim() || filtroExpedientes.etapa);
  // «Exportar a Excel» (Seguimiento) exporta la última lista de esa pestaña: esta no debe alterarla.
  const previa = notasVisibles;
  renderNotasTable(lista, "notasTableBody", "notasEmpty", activo
    ? "Ningún expediente pendiente coincide con el filtro. Toque «Quitar filtro» para ver todos."
    : "No hay expedientes pendientes. Los resueltos están en la pestaña «Seguimiento».");
  notasVisibles = previa;
  $("filtroExpedientesEstado").textContent = describirFiltro(filtroExpedientes, lista.length, pendientes.length);
  $("btnQuitarFiltroExpedientes").classList.toggle("hidden", !activo);
  $("filtroExpedientesBarra").classList.toggle("hidden", !pendientes.length && !activo);
  document.querySelectorAll("#notasResumenRapido .stat-filtro").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.etapa === filtroExpedientes.etapa));
  });
}

function quitarFiltroExpedientes() {
  filtroExpedientes.texto = "";
  filtroExpedientes.etapa = "";
  $("filtroExpedientes").value = "";
  renderTablaExpedientes();
}

let esperaFiltroExpedientes = null;
$("filtroExpedientes").addEventListener("input", (e) => {
  clearTimeout(esperaFiltroExpedientes);
  esperaFiltroExpedientes = setTimeout(() => {
    filtroExpedientes.texto = e.target.value;
    renderTablaExpedientes();
  }, 120);
});
$("filtroExpedientes").addEventListener("keydown", (e) => {
  if (e.key === "Escape" && (e.target.value || filtroExpedientes.etapa)) { e.preventDefault(); e.stopPropagation(); quitarFiltroExpedientes(); }
});
$("btnQuitarFiltroExpedientes").addEventListener("click", () => {
  quitarFiltroExpedientes();
  $("filtroExpedientes").focus();
});
// Los contadores de «Prioridades de hoy» filtran la tabla (y otro toque lo quita).
$("notasResumenRapido").addEventListener("click", (e) => {
  const boton = e.target.closest(".stat-filtro");
  if (!boton || boton.disabled) return;
  filtroExpedientes.etapa = filtroExpedientes.etapa === boton.dataset.etapa ? "" : boton.dataset.etapa;
  renderTablaExpedientes();
  if (filtroExpedientes.etapa) {
    const suave = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    $("filtroExpedientesBarra").scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
  }
});

function renderResumenRapidoNotas() {
  const notas = state.notas || [];
  // Se cuentan los expedientes pendientes, los mismos que lista la tabla: un caso
  // ya archivado o concluido no es una prioridad de hoy.
  const cuentas = contarEtapas(notas.filter((n) => !notaConcluida(n)));
  const contador = (etapa, cifra, texto, frase, clase = "") => {
    const elegido = filtroExpedientes.etapa === etapa;
    return `<button type="button" class="stat-filtro ${clase}" data-etapa="${etapa}" aria-pressed="${elegido}"${cifra || elegido ? "" : " disabled"}
      title="${cifra ? `Ver solo los expedientes ${frase}` : `No hay expedientes ${frase}`}"><b>${cifra}</b><span>${texto}</span></button>`;
  };
  $("notasResumenRapido").innerHTML = `
    <div class="quick-summary-copy">
      <span class="eyebrow">Prioridades de hoy</span>
      <strong>${notas.length ? "Revise primero los pasos que bloquean el trámite" : "Aún no hay notas informativas registradas"}</strong>
      <span class="muted small">${notas.length ? "Toque un contador para ver solo esos expedientes en la tabla." : "Cree la primera nota para iniciar el seguimiento."}</span>
    </div>
    <div class="quick-summary-stats">
      ${contador("sin_reincorporacion", cuentas.sin_reincorporacion, "sin reincorporación", "sin reincorporación")}
      ${contador("por_notificar", cuentas.por_notificar, "por notificar", "con la imputación por notificar")}
      ${contador("plazo_vencido", cuentas.plazo_vencido, "plazo vencido", "con el plazo de descargo vencido", cuentas.plazo_vencido ? "is-urgent" : "")}
    </div>`;
}

function diasHastaFecha(fecha) {
  if (!fecha) return null;
  // Días de calendario de Lima, no del reloj del aparato (que puede estar en otra zona).
  const dia = (iso) => Date.UTC(...iso.slice(0, 10).split("-").map((n, i) => Number(n) - (i === 1 ? 1 : 0)));
  return Math.round((dia(fechaLima(fecha)) - dia(hoyLima())) / 86400000);
}

function obtenerAccionesPrioritariasNotas() {
  return (state.notas || []).flatMap((nota) => {
    const nombre = nombreInvestigadoVisible(nota, true) || "Nota sin nombre";
    const [fechaMal] = notaConcluida(nota) ? [] : problemasDeFechas(nota);
    if (fechaMal) {
      return [{ nota, nombre, prioridad: -1, tipo: "Revisar las fechas", clase: "is-urgent",
        detalle: `${fechaMal.texto} Corrija la que esté mal antes de seguir.` }];
    }
    if (esGraveConTextoLegal(nota)) {
      // Sin esta rama, un caso grave/muy grave caía en "!nota.fecha_reincorporacion"
      // más abajo y la bandeja le decía a Hans que cargue la reincorporación
      // para continuar -- ya no es cierto, el Informe Administrativo se puede
      // generar con la ausencia todavía en curso.
      return [{
        nota, nombre, prioridad: 0.5, tipo: "Generar Informe Administrativo", clase: "is-urgent",
        detalle: nota.fecha_reincorporacion
          ? "La ausencia ya se cerró. Complete las firmas y descargue el Informe Administrativo."
          : "La ausencia sigue en curso -- ya puede generar el Informe Administrativo \"a la fecha\", sin esperar la reincorporación.",
      }];
    }
    // El expediente firmado ya volvió: lo que queda es remitirlo. Ni el oficio
    // ni la Hoja de Trámite existen cuando se sube el legajo -- la HT la emite
    // el SIGE y vuelve recepcionada por DIVOPUS -- así que se piden aquí.
    const falta = remisionPendiente(nota);
    if (falta === "oficio") {
      const oficio = expedienteDe(nota)?.numero_oficio;
      return [{ nota, nombre, prioridad: 0.2, tipo: oficio ? "Falta adjuntar el oficio" : "Falta generar el oficio", clase: "is-ready",
        detalle: oficio ? `El oficio ${oficio} ya tiene número. Cuando esté firmado, adjúntelo en Recepción.`
          : "El expediente firmado ya está subido. Genere el oficio de remisión y adjúntelo en Recepción." }];
    }
    if (falta === "ht") {
      return [{ nota, nombre, prioridad: 0.3, tipo: "Falta adjuntar la Hoja de Trámite", clase: "is-pending",
        detalle: "Adjunte la HT que DIVOPUS devolvió recepcionada, para cerrar la remisión." }];
    }
    if (nota.archivo_leve_generada_at) {
      // Archivado sin sanción: no debe seguir sugiriendo "Preparar Orden de
      // Sanción" solo porque fecha_descargo está presente. Lo único que queda
      // es notificar la Resolución de Archivo con cargo.
      if (archivoPorNotificar(nota)) {
        return [{ nota, nombre, prioridad: 0.4, tipo: "Notificar la Resolución de Archivo", clase: "is-pending",
          detalle: "Entregue la Resolución de Archivo con cargo y registre la fecha en que el efectivo la firmó." }];
      }
      return [];
    }
    if (nota.orden_sancion_generada_at && !nota.orden_notificada_at) {
      return [{ nota, nombre, prioridad: 0, tipo: "Cargar expediente firmado", detalle: "La Orden ya se generó; suba el legajo completo firmado y registre la fecha de notificación.", clase: "is-urgent" }];
    }
    if (nota.fecha_reincorporacion && nota.imputacion_generada_at && !nota.fecha_descargo && !nota.orden_sancion_generada_at) {
      const fecha = fechaLimiteDescargo(nota);
      if (plazoDescargoVencido(nota)) {
        return [{ nota, nombre, fecha, prioridad: 1, tipo: "Plazo vencido", detalle: "Defina el siguiente trámite: acta de no descargo u orden de sanción.", clase: "is-urgent" }];
      }
      const faltan = diasHastaFecha(fecha);
      if (faltan === 0) {
        return [{ nota, nombre, fecha, prioridad: 1.2, tipo: "Plazo vence hoy", detalle: "Es el último día para recibir el descargo. Si llega, regístrelo hoy mismo.", clase: "is-urgent" }];
      }
      if (faltan === 1) {
        return [{ nota, nombre, fecha, prioridad: 1.5, tipo: "Plazo vence mañana", detalle: "Verifique la recepción del descargo o prepare el trámite que corresponde.", clase: "is-pending" }];
      }
    }
    if (nota.fecha_descargo && !nota.orden_sancion_generada_at) {
      return [{ nota, nombre, prioridad: 2, tipo: "Preparar Orden de Sanción", detalle: "El descargo ya fue registrado. Complete el análisis y genere la Orden.", clase: "is-ready" }];
    }
    if (nota.fecha_reincorporacion && !nota.imputacion_generada_at && imputacionesGeneradas.has(nota.id)) {
      // La Imputación ya se generó pero el caso quedó sin fecha de notificación:
      // sin ella no corre el plazo de descargo y el caso no avanza nunca.
      const generada = formatDate(fechaLima(imputacionesGeneradas.get(nota.id)));
      return [{ nota, nombre, prioridad: 2.5, tipo: "Pendiente de firma", detalle: `La Imputación se generó el ${generada}. Cuando el efectivo firme, registre la fecha de la firma: sin ella el plazo de descargo no corre.`, clase: "is-pending" }];
    }
    if (nota.fecha_reincorporacion && !nota.imputacion_generada_at) {
      return [{ nota, nombre, prioridad: 3, tipo: "Generar imputación", detalle: "Verifique los datos y genere la notificación de imputación.", clase: "is-pending" }];
    }
    if (!nota.fecha_reincorporacion) {
      return [{ nota, nombre, prioridad: 4, tipo: "Registrar reincorporación", detalle: "Cargue la fecha, hora y nota de reincorporación para continuar.", clase: "is-pending" }];
    }
    return [];
  }).sort((a, b) => a.prioridad - b.prioridad);
}

function renderBandejaAccionesNotas() {
  const acciones = obtenerAccionesPrioritariasNotas();
  const bandeja = $("bandejaAcciones");
  bandeja.classList.toggle("hidden", acciones.length === 0);
  if (!acciones.length) return;
  $("bandejaAccionesCount").textContent = `${acciones.length} pendiente${acciones.length === 1 ? "" : "s"}`;
  $("bandejaAccionesLista").innerHTML = acciones.slice(0, 5).map((accion) => `
    <article class="action-item ${accion.clase}">
      <div class="action-item-copy">
        <span class="action-type">${escapeHtml(accion.tipo)}</span>
        <strong>${escapeHtml(accion.nombre)}</strong>
        <span class="muted small">${escapeHtml(accion.detalle)}</span>
      </div>
      <button type="button" class="btn-secondary btn-abrir-accion" data-id="${escapeHtml(accion.nota.id)}">Resolver</button>
    </article>`).join("");
  document.querySelectorAll(".btn-abrir-accion").forEach((btn) => {
    btn.addEventListener("click", () => openNotaDetail(btn.dataset.id));
  });
}

// Que la búsqueda no encuentre nada no es lo mismo que no tener nada.
function mostrarVacio(id, vacio, buscando) {
  const el = $(id);
  el.classList.toggle("hidden", !vacio);
  el.dataset.normal ??= el.innerHTML;
  el.innerHTML = String(buscando || "").trim()
    ? '<strong>Sin coincidencias</strong> <span class="muted">Pruebe con otras palabras o borre la búsqueda.</span>'
    : el.dataset.normal;
}

function renderAgendaNotas() {
  const query = $("buscarAgenda").value;
  const acciones = obtenerAccionesPrioritariasNotas().filter((a) =>
    contieneTexto(query, a.nombre, a.tipo, a.detalle, a.nota.numero_nota_falta, a.nota.investigado_cip));
  mostrarVacio("agendaEmpty", !acciones.length, query);
  $("agendaLista").innerHTML = acciones.map((accion, index) => `
    <article class="agenda-item ${accion.clase}">
      <div class="agenda-order">${index + 1}</div>
      <div class="action-item-copy">
        <span class="action-type">${escapeHtml(accion.tipo)}</span>
        <strong>${escapeHtml(accion.nombre)}</strong>
        <span class="muted small">${escapeHtml(accion.detalle)}</span>
      </div>
      <button type="button" class="btn-primary btn-abrir-agenda" data-id="${escapeHtml(accion.nota.id)}">Abrir nota</button>
    </article>`).join("");
  document.querySelectorAll(".btn-abrir-agenda").forEach((btn) => btn.addEventListener("click", () => openNotaDetail(btn.dataset.id)));
}

$("buscarAgenda").addEventListener("input", renderAgendaNotas);

function exportarAgendaCalendario() {
  const hoy = hoyLima();
  const pendientes = obtenerAccionesPrioritariasNotas().map(({ nota, tipo, nombre, detalle, fecha }) => ({ id: nota.id, tipo, nombre, detalle, fecha }));
  if (!pendientes.length) { toast("No hay pendientes que exportar.", "info"); return; }
  saveAs(new Blob([calendarioIcs(pendientes, { hoy })], { type: "text/calendar;charset=utf-8" }), `agenda_moral_disciplina_${hoy}.ics`);
}

$("btnExportarAgenda").addEventListener("click", exportarAgendaCalendario);

let documentosGenerados = [];

const cargarDocumentosGenerados = cargaCompartida(async () => {
  try {
    documentosGenerados = await leerTodasLasPaginas(() => supabase.from("documentos_generados")
      .select("*").order("generado_at", { ascending: false }).order("id"));
  } catch (error) {
    console.error(error);
    toast("No se pudieron cargar los documentos. Compruebe su conexión y vuelva a intentar.");
    return;
  }
  renderDocumentosGenerados();
});
function loadDocumentosGenerados() { return cargarDocumentosGenerados(); }

function renderDocumentosGenerados() {
  const query = $("buscarDocumentos").value;
  const docs = documentosGenerados.filter((doc) =>
    contieneTexto(query, TIPO_DOCUMENTO_LABEL[doc.tipo] || doc.tipo, doc.archivo_nombre, doc.generado_por_email, formatDate(fechaLima(doc.generado_at))));
  mostrarVacio("documentosEmpty", !docs.length, query);
  $("documentosLista").innerHTML = docs.map((doc) =>
    `<article class="document-item"><div><span class="action-type">${escapeHtml(TIPO_DOCUMENTO_LABEL[doc.tipo] || doc.tipo || "Documento")}</span><strong>${escapeHtml(doc.archivo_nombre || "Sin nombre")}</strong><span class="muted small">Generado ${formatFechaHora(fechaLima(doc.generado_at), horaLima(doc.generado_at))} · ${escapeHtml(doc.generado_por_email || "-")}</span></div><div>${fileLinkHtml("notas", doc.archivo_path, "Abrir")}</div></article>`).join("");
}

let esperaBuscarDocumentos = null;
$("buscarDocumentos").addEventListener("input", () => {
  clearTimeout(esperaBuscarDocumentos);
  esperaBuscarDocumentos = setTimeout(renderDocumentosGenerados, 120);
});

// ---------- Mesa de partes: recepción de expedientes cerrados ----------
// El admin registra el PDF firmado final de un expediente ya cerrado (Orden
// generada + notificada). Cada archivo recibe una carpeta lógica automática
// dentro del bucket, para ubicarlo sin renombrarlo a mano.
function datosRutaExpedienteCerrado(nota, archivoNombre) {
  const [anio, mes] = hoyLima().split("-");
  // El CIP guardado en el caso manda; el padrón solo si el caso no lo tiene.
  const cipInvestigado = nota.investigado_cip || ubicarInvestigado(nota, state.efectivos)?.efectivo.cip || "SIN-CIP";
  const carpeta = [
    nota.fecha_falta || "sin-fecha", nombreInvestigadoVisible(nota),
    `CIP ${cipInvestigado}`, nota.codigo_infraccion || "SIN-CODIGO",
  ].map((v) => segmentoRuta(v)).join(" - ");
  return { carpeta, cipInvestigado, ruta: rutaDeSubida(`expedientes_cerrados/${anio}/${mes}/${carpeta}`, archivoNombre || "expediente_firmado.pdf") };
}
function etiquetaEstadoRecepcion(estado) {
  return ({ remitido: "Por revisar", recibido: "Recibido", observado: "Observado", archivado: "Archivado" })[estado] || "Por revisar";
}

async function cargarRemisiones({ silencioso = false } = {}) {
  const usuario = state.session?.user?.id;
  try {
    const data = await leerTodasLasPaginas(() => supabase.from("expedientes_remitidos")
      .select("id, nota_id, archivo_oficio_path, archivo_ht_path").order("id"));
    if (!usuario || usuario !== state.session?.user?.id) return false;
    state.remisiones = data; return true;
  } catch (error) {
    // No afirmar que falta un oficio cuando simplemente falló la consulta.
    if (silencioso) console.error(error);
    else toast("No se pudo verificar la remisión. Los datos no se han actualizado; vuelva a intentar.");
    return false;
  }
}

async function loadExpedientesRemitidos() {
  const usuario = state.session?.user?.id;
  let data;
  try {
    data = await leerTodasLasPaginas(() => supabase.from("expedientes_remitidos")
      .select("*").order("remitido_at", { ascending: false }).order("id"));
  } catch (error) { toast("No se pudo actualizar la recepción. Vuelva a intentar."); return false; }
  if (!usuario || usuario !== state.session?.user?.id) return false;
  state.expedientesRemitidos = data || [];
  state.remisiones = data || [];
  await cargarEstadoRespaldoDrive();
  renderExpedientesRemitidos();
  return true;
}

async function componentesExpedienteCompleto(nota) {
  const { data: docs, error } = await supabase.from("documentos_generados").select("tipo").eq("nota_id", nota.id);
  if (error) throw error;
  return documentosDelExpediente(nota, (docs || []).map((d) => d.tipo));
}

async function actualizarChecklistExpedienteCompleto() {
  const contenedor = $("checklistExpedienteRecibido");
  if (!contenedor) return;
  const nota = state.notas.find((n) => n.id === $("fNotaRecibida").value);
  // El firmado que ya se subió al caso sirve aquí: antes había que buscarlo y subirlo otra vez.
  const yaSubido = expedienteYaSubido(nota);
  $("fArchivoExpedienteRecibido").required = !yaSubido;
  $("expedienteYaSubido").textContent = yaSubido ? `Este caso ya tiene subido «${yaSubido.nombre}»: se usará ese. Adjunte otro solo si el definitivo es distinto.` : "";
  $("expedienteYaSubido").classList.toggle("hidden", !yaSubido);
  if (!nota) { contenedor.innerHTML = '<p class="muted small">Seleccione un expediente para revisar sus documentos firmados.</p>'; return; }
  try {
    const componentes = await componentesExpedienteCompleto(nota);
    contenedor.innerHTML = componentes.map((item) =>
      `<div class="detail-field"><div class="label">${item.consta ? "✓" : "⚠"} ${escapeHtml(item.etiqueta)}</div><div class="value">${item.consta ? "Consta en el caso" : "No consta en el caso: compruebe que esté en el PDF"}</div></div>`
    ).join("");
  } catch (error) {
    contenedor.innerHTML = '<p class="error">No se pudo revisar los documentos del expediente.</p>';
    console.error(error);
  }
}

function prepararFormularioRegistroRecepcion() {
  const panel = $("registroRecepcionPanel");
  const select = $("fNotaRecibida");
  if (!panel || !select) return;
  const disponibles = porRegistrarEnRecepcion(state.notas || [], state.expedientesRemitidos);
  // Se vuelve a armar cada vez que se busca en la bandeja: no debe perder lo ya elegido.
  const elegido = select.value;
  select.innerHTML = `<option value="">Seleccione un expediente cerrado...</option>${disponibles.map((n) =>
    `<option value="${escapeHtml(n.id)}">${escapeHtml(`${nombreInvestigadoVisible(n, true)} · Falta ${formatDate(n.fecha_falta)} · ${n.codigo_infraccion || "sin código"}`)}</option>`
  ).join("")}`;
  if (disponibles.some((n) => n.id === elegido)) select.value = elegido;
  select.onchange = actualizarChecklistExpedienteCompleto;
  $("btnRegistrarExpedienteRecibido").onclick = () => { panel.classList.remove("hidden"); actualizarChecklistExpedienteCompleto(); };
  $("btnCancelarRegistroRecepcion").onclick = () => panel.classList.add("hidden");
  $("registroRecepcionForm").onsubmit = submitRegistroRecepcion;
  const btnDrive = $("btnConectarDrive");
  if (btnDrive) btnDrive.onclick = conectarGoogleDrive;
}

function renderExpedientesRemitidos() {
  const q = $("buscarRecepcion").value;
  const lista = state.expedientesRemitidos.filter((item) =>
    contieneTexto(q, item.investigado_nombre, item.investigado_cip, item.codigo_infraccion, item.remitido_por_cip, item.remitido_por_email, item.fecha_falta, formatDate(item.fecha_falta)));
  const { porRevisar, observados, porCompletar, archivados, titulo } = resumenDeRecepcion(state.expedientesRemitidos, state.notas || []);
  $("recepcionResumen").innerHTML = `
    <div class="quick-summary-copy"><span class="eyebrow">Mesa de partes digital</span><strong>${titulo}</strong><span class="muted small">Cada archivo conserva una carpeta automática para ubicarlo sin renombrarlo.</span></div>
    <div class="quick-summary-stats"><div class="is-pending"><b>${porRevisar}</b><span>por revisar</span></div><div class="is-urgent"><b>${observados}</b><span>observados</span></div><div class="is-pending"><b>${porCompletar}</b><span>por completar</span></div><div class="is-ready"><b>${archivados}</b><span>archivados</span></div></div>`;
  mostrarVacio("recepcionEmpty", !lista.length, q);
  $("recepcionLista").innerHTML = lista.map((item) => {
    const enlace = fileLinkHtml("expedientes-terminados-pnp", item.archivo_path, item.archivo_nombre);
    const enlaceHt = fileLinkHtml("expedientes-terminados-pnp", item.archivo_ht_path, item.archivo_ht_nombre);
    const enlaceOficio = fileLinkHtml("expedientes-terminados-pnp", item.archivo_oficio_path, item.archivo_oficio_nombre);
    // Lo observado también se recibe, cuando ya lo corrigieron.
    const porRecibir = item.estado === "remitido" || item.estado === "observado";
    const nota = (state.notas || []).find((n) => n.id === item.nota_id);
    const falta = { oficio: "Falta adjuntar el oficio", ht: "Falta la Hoja de Trámite" }[pendienteDeRemision(nota, state.expedientesRemitidos, true)];
    const driveConectado = $("btnConectarDrive") && /Reconectar/.test($("btnConectarDrive").textContent || "");
    const driveEstadoHtml = item.drive_expediente_url
      ? `<span class="drive-estado ok">${svgIco("nube")}Copiado a Drive${item.drive_sync_at ? ` · ${formatDate(fechaLima(item.drive_sync_at))}` : ""}</span>`
      : item.drive_error
        ? `<span class="drive-estado error">${svgIco("nube")}Error al respaldar: ${escapeHtml(item.drive_error)}</span>`
        : `<span class="drive-estado pend">${svgIco("nube")}Aún no respaldado en Drive</span>`;
    const driveBotonHtml = driveConectado
      ? `<button type="button" class="btn-secondary btn-respaldar-drive" data-id="${item.id}">${svgIco("nube")}Respaldar en Drive</button>`
      : "";
    return `<article class="reception-item estado-${escapeHtml(item.estado || "remitido")}">
      <div class="reception-item-main">
        <div class="reception-title-row"><span class="reception-status">${escapeHtml(etiquetaEstadoRecepcion(item.estado))}</span><strong>${escapeHtml(item.investigado_nombre || "Investigado sin nombre")}</strong></div>
        <div class="reception-meta"><span>${svgIco("calendario")}Falta: ${formatDate(item.fecha_falta)}</span><span>${svgIco("balanza")}${escapeHtml(item.codigo_infraccion || "-")}</span><span>${svgIco("credencial")}CIP investigado: ${escapeHtml(item.investigado_cip || "-")}</span></div>
        <p class="muted small">Registrado por ${escapeHtml(item.remitido_por_cip ? `CIP ${item.remitido_por_cip}` : (item.remitido_por_email || "-"))} · ${formatFechaHora(fechaLima(item.remitido_at), horaLima(item.remitido_at))}</p>
        ${item.observacion ? `<p class="reception-observation"><b>Observación:</b> ${escapeHtml(item.observacion)}</p>` : ""}
        <p class="storage-path" title="Carpeta de archivo">${svgIco("carpeta")}${escapeHtml(item.carpeta_archivo || item.archivo_path || "")}</p>
        ${driveEstadoHtml}
      </div>
      <div class="reception-actions"><div>${enlace}</div>${porRecibir
        ? `<button type="button" class="btn-primary btn-recibir-expediente" data-id="${item.id}">${svgIco("check")}Recibir</button><button type="button" class="btn-secondary btn-observar-expediente" data-id="${item.id}">Observar</button>`
        : item.estado !== "recibido" ? "" : falta ? `<span class="muted small">${falta}</span>`
        : nota ? `<button type="button" class="btn-secondary btn-archivar-expediente" data-nota="${escapeHtml(nota.id)}">Archivar</button>` : ""}${driveBotonHtml}</div>
      <details class="reception-documents"><summary class="btn-secondary">HT y Oficio</summary><div class="reception-documents-body"><div><span class="muted small">HT</span>${enlaceHt}</div><div><span class="muted small">Oficio</span>${enlaceOficio}</div><form class="form-documentos-cierre" data-id="${item.id}"><label>Adjuntar HT<input type="file" class="f-ht-cierre" accept="application/pdf,image/*" /></label><label>Adjuntar Oficio<input type="file" class="f-oficio-cierre" accept="application/pdf,image/*" /></label><button type="submit" class="btn-secondary">Guardar documentos</button></form></div></details>
    </article>`;
  }).join("");
  document.querySelectorAll(".btn-recibir-expediente").forEach((b) => b.addEventListener("click", () => actualizarEstadoRecepcion(b.dataset.id, "recibido")));
  // Archivar es guardar el folder: el mismo paso de la pestaña Archivo, no solo cambiar el estado.
  document.querySelectorAll(".btn-archivar-expediente").forEach((b) => b.addEventListener("click", () =>
    abrirArchivar(state.notas.find((n) => n.id === b.dataset.nota))));
  document.querySelectorAll(".btn-observar-expediente").forEach((b) => b.addEventListener("click", () => {
    const observacion = prompt("Indique qué debe corregir o completar:");
    if (observacion?.trim()) actualizarEstadoRecepcion(b.dataset.id, "observado", observacion.trim());
  }));
  document.querySelectorAll(".form-documentos-cierre").forEach((f) => f.addEventListener("submit", submitDocumentosCierre));
  document.querySelectorAll(".btn-respaldar-drive").forEach((b) => b.addEventListener("click", async () => {
    const registro = state.expedientesRemitidos.find((i) => i.id === b.dataset.id);
    if (!registro) return;
    ocuparBoton(b, true, "Respaldando...");
    await respaldarExpedienteCompletoEnDrive(registro, false);
  }));
  prepararFormularioRegistroRecepcion();
}

// Desde la ficha se llega con el caso ya elegido, sin buscarlo otra vez en la lista.
function mostrarEnRecepcion(nota) {
  if (state.expedientesRemitidos.some((e) => e.nota_id === nota.id)) {
    $("buscarRecepcion").value = nombreInvestigadoVisible(nota);
    renderExpedientesRemitidos();
    $("recepcionLista").querySelectorAll("details").forEach((d) => { d.open = true; });
  } else {
    $("fNotaRecibida").value = nota.id;
    $("btnRegistrarExpedienteRecibido").click();
  }
}

async function actualizarEstadoRecepcion(id, estado, observacion = null) {
  const cambios = { estado, updated_at: new Date().toISOString() };
  if (estado === "recibido") { cambios.recibido_at = new Date().toISOString(); cambios.recibido_por = state.session.user.id; }
  if (observacion !== null) cambios.observacion = observacion;
  const { error } = await supabase.from("expedientes_remitidos").update(cambios).eq("id", id);
  if (error) { toast("No se pudo actualizar la recepción: " + error.message); return; }
  loadExpedientesRemitidos();
}

async function submitRegistroRecepcion(e) {
  e.preventDefault();
  const errorEl = $("registroRecepcionError");
  errorEl.classList.add("hidden");
  const nota = state.notas.find((n) => n.id === $("fNotaRecibida").value);
  const adjunto = $("fArchivoExpedienteRecibido").files[0];
  const yaSubido = adjunto ? null : expedienteYaSubido(nota);
  if (!nota || (!adjunto && !yaSubido)) { errorEl.textContent = "Seleccione un expediente cerrado y adjunte el PDF firmado."; errorEl.classList.remove("hidden"); return; }
  if (adjunto && !esPdf(adjunto)) { errorEl.textContent = "El expediente completo debe subirse como un único archivo PDF."; errorEl.classList.remove("hidden"); return; }
  const boton = e.target.querySelector("button[type=submit]");
  ocuparBoton(boton, true, "Verificando...");
  try {
    const componentes = await componentesExpedienteCompleto(nota);
    const noConstan = componentes.filter((c) => !c.consta).map((c) => `• ${c.etiqueta}`);
    if (noConstan.length && !confirm(`En este caso no consta:\n\n${noConstan.join("\n")}\n\n¿Comprobó que está firmado dentro del PDF?`)) return;
    boton.textContent = "Registrando...";
    const copia = yaSubido && await descargarArchivoStorage(yaSubido.path);
    if (yaSubido && !copia) throw new Error("no se pudo leer el expediente que ya estaba subido. Adjúntelo aquí.");
    const archivo = adjunto || new File([copia], yaSubido.nombre, { type: "application/pdf" });
    const ruta = datosRutaExpedienteCerrado(nota, archivo.name);
    const { error: upErr } = await supabase.storage.from("expedientes-terminados-pnp").upload(ruta.ruta, archivo, { upsert: false });
    if (upErr) throw upErr;
    const ahora = new Date().toISOString();
    const { data: insertado, error } = await supabase.from("expedientes_remitidos").insert({
      nota_id: nota.id, investigado_nombre: nombreInvestigadoVisible(nota, true), investigado_cip: ruta.cipInvestigado,
      fecha_falta: nota.fecha_falta, codigo_infraccion: nota.codigo_infraccion,
      remitido_por: state.session.user.id, remitido_por_email: state.email, remitido_por_cip: state.cip,
      remitido_at: ahora, archivo_path: ruta.ruta, archivo_nombre: archivo.name, carpeta_archivo: ruta.carpeta,
      estado: "recibido", observacion: $("fObservacionExpedienteRecibido").value.trim() || null,
      recibido_por: state.session.user.id, recibido_at: ahora,
    }).select("id").single();
    if (error) {
      void supabase.storage.from("expedientes-terminados-pnp").remove([ruta.ruta]).catch(() => {});
      throw error;
    }
    $("registroRecepcionPanel").classList.add("hidden");
    e.target.reset();
    toast("Expediente recibido. Adjunte ahora su oficio de remisión; la Hoja de Trámite, cuando la devuelvan.", "ok", 9000);
    if (insertado?.id) void respaldarArchivoEnDrive(insertado.id, "expediente", true);
    await loadExpedientesRemitidos();
  } catch (error) {
    errorEl.textContent = "No se pudo registrar el expediente: " + (error.message || error);
    errorEl.classList.remove("hidden");
  } finally {
    ocuparBoton(boton, false);
  }
}

async function submitDocumentosCierre(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const id = form.dataset.id;
  const registro = state.expedientesRemitidos.find((i) => i.id === id);
  const ht = form.querySelector(".f-ht-cierre").files[0];
  const oficio = form.querySelector(".f-oficio-cierre").files[0];
  if (!registro || (!ht && !oficio)) { toast("Adjunte por lo menos el HT o el Oficio.", "info"); return; }
  const boton = form.querySelector("button[type=submit]");
  ocuparBoton(boton, true, "Guardando...");
  try {
    const cambios = { updated_at: new Date().toISOString() };
    const tiposSubidos = [];
    for (const [tipo, archivo] of [["ht", ht], ["oficio", oficio]]) {
      if (!archivo) continue;
      const ruta = rutaDeSubida(`${registro.nota_id}/cierre`, archivo.name, { prefijo: `${tipo}_` });
      const { error: upErr } = await supabase.storage.from("expedientes-terminados-pnp").upload(ruta, archivo, { upsert: false });
      if (upErr) throw upErr;
      cambios[`archivo_${tipo}_path`] = ruta;
      cambios[`archivo_${tipo}_nombre`] = archivo.name;
      tiposSubidos.push(tipo);
    }
    const { error } = await supabase.from("expedientes_remitidos").update(cambios).eq("id", id);
    if (error) throw error;
    toast(tiposSubidos.length > 1 ? "Oficio y Hoja de Trámite guardados." : ht ? "Hoja de Trámite guardada." : "Oficio guardado.", "ok");
    for (const tipo of tiposSubidos) void respaldarArchivoEnDrive(id, tipo, true);
    await loadExpedientesRemitidos();
  } catch (error) {
    toast("No se pudieron guardar los documentos: " + (error.message || error));
  } finally {
    ocuparBoton(boton, false);
  }
}

// ---------- Respaldo en Google Drive ----------
async function cargarEstadoRespaldoDrive() {
  const estado = $("estadoRespaldoDrive");
  const boton = $("btnConectarDrive");
  if (!estado || !boton || state.role !== "admin") { if (estado) estado.classList.add("hidden"); if (boton) boton.classList.add("hidden"); return; }
  estado.classList.remove("hidden"); boton.classList.remove("hidden");
  let conexion = null;
  try {
    const { data, error } = await supabase.rpc("estado_respaldo_drive");
    if (error) throw error;
    conexion = Array.isArray(data) ? data[0] : data;
    if (conexion?.conectado) {
      estado.textContent = `✓ Google Drive conectado${conexion.cuenta_google ? `: ${conexion.cuenta_google}` : ""}. Cada expediente firmado se copia a su Drive.`;
      boton.innerHTML = svgIco("nube") + "Reconectar Drive";
    } else {
      estado.textContent = "Google Drive aún no está conectado. Los expedientes ya están protegidos en Supabase.";
      boton.innerHTML = svgIco("nube") + "Conectar Drive";
    }
  } catch (error) {
    console.warn("No se pudo consultar Drive:", error);
    estado.textContent = "El estado de Drive estará disponible cuando termine la configuración administrativa.";
  }
  void pintarRespaldoBase(conexion?.conectado_at);
}

// Respaldo diario de la base (función respaldo-diario, 03:00 de Lima) en el
// mismo Drive. Aquí se ve el último intento y se puede lanzar uno a mano.
async function pintarRespaldoBase(conectadoAt = null) {
  const caja = $("estadoRespaldoBase");
  if (!caja || state.role !== "admin") return;
  const { data, error } = await supabase.from("respaldos_base").select("inicio,ok,bytes,error,origen").order("inicio", { ascending: false }).limit(1);
  if (error) { caja.classList.add("hidden"); return; }
  const ultimo = data?.[0];
  if (pideReconectarDrive(ultimo, conectadoAt)) $("estadoRespaldoDrive").textContent = "⚠ Google dejó de aceptar la conexión con Drive: no se está copiando nada. Vuelva a conectarlo con el botón de arriba.";
  caja.innerHTML = `${escapeHtml(describirRespaldo(ultimo, Date.now(), conectadoAt))} <button type="button" class="btn-ghost" id="btnRespaldarAhora">Respaldar ahora</button>${
    EN_APP_ANDROID ? "" : `<button type="button" class="btn-ghost" id="btnDescargarCopia" title="Guarda en esta computadora un archivo con todos los datos, sin pasar por Google">Descargar copia</button>`}`;
  caja.classList.remove("hidden");
  $("btnDescargarCopia")?.addEventListener("click", (e) => void descargarCopiaBase(e.currentTarget));
  $("btnRespaldarAhora").addEventListener("click", async (e) => {
    const boton = e.currentTarget;
    ocuparBoton(boton, true, "Respaldando...");
    try {
      const { data: r, error: err } = await supabase.functions.invoke("respaldo-diario", { body: { origen: "manual" } });
      if (err) throw new Error(await mensajeErrorFuncion(err));
      if (r?.error) throw new Error(r.error);
      toast("Respaldo de la base guardado en Drive.", "ok");
    } catch (err) {
      toast("No se pudo respaldar: " + (err.message || err));
    } finally {
      ocuparBoton(boton, false);
      void pintarRespaldoBase(conectadoAt);
    }
  });
}

// La misma copia, directo a esta computadora: es la que se puede tener aunque Google falle.
async function descargarCopiaBase(boton) {
  ocuparBoton(boton, true, "Preparando la copia...");
  try {
    const { data, error } = await supabase.functions.invoke("respaldo-diario", { body: { descargar: true } });
    if (error) throw new Error(await mensajeErrorFuncion(error));
    const trae = data instanceof Blob ? await queTraeLaCopia(data).catch(() => "") : "";
    if (!trae) throw new Error("llegó incompleta. Vuelva a intentarlo en unos minutos.");
    saveAs(data, nombreCopiaBase(hoyLima()));
    toast(`Copia guardada en Descargas, con ${trae}. Lleva datos personales: pásela a una memoria USB que solo maneje usted y no la envíe por WhatsApp ni por correo.`, "ok", 20000);
  } catch (err) {
    toast("No se pudo descargar la copia: " + (err.message || err));
  } finally {
    ocuparBoton(boton, false);
  }
}

// En el inicio del administrador, si llevan días sin guardarse. En la app Android no: Google
// no deja conectar Drive desde ahí.
async function avisarRespaldoCaido() {
  if (state.role !== "admin" || EN_APP_ANDROID) return;
  const [{ data, error }, { data: conexion }] = await Promise.all([
    supabase.from("respaldos_base").select("inicio,ok,error").order("inicio", { ascending: false }).limit(30),
    supabase.rpc("estado_respaldo_drive"),
  ]);
  if (error || state.role !== "admin") return;
  const aviso = avisoDeRespaldo(data, Date.now(), conexion?.[0]?.conectado_at);
  $("avisoRespaldoTexto").textContent = aviso;
  $("avisoRespaldo").classList.toggle("hidden", !aviso);
}
$("btnAvisoRespaldo").addEventListener("click", () => document.querySelector('.tab-btn[data-view="recepcion"]')?.click());

async function conectarGoogleDrive() {
  const boton = $("btnConectarDrive");
  if (!boton) return;
  ocuparBoton(boton, true, "Preparando conexión...");
  try {
    const { data, error } = await supabase.functions.invoke("google-drive-conectar", { body: {} });
    if (error) throw new Error(await mensajeErrorFuncion(error));
    if (data?.error) throw new Error(data.error);
    if (!data?.authorizationUrl) throw new Error("No se recibió el enlace de autorización de Google.");
    window.location.assign(data.authorizationUrl);
  } catch (error) {
    toast("No se pudo iniciar la conexión con Drive: " + (error.message || error));
    ocuparBoton(boton, false);
  }
}

async function respaldarArchivoEnDrive(expedienteId, tipo, silencioso = false) {
  const { data, error } = await supabase.functions.invoke("respaldar-expediente-drive", { body: { expedienteId, tipo } });
  if (error || data?.error) {
    const mensaje = data?.error || (error ? await mensajeErrorFuncion(error) : "No se pudo copiar el archivo a Drive.");
    if (!silencioso) toast(mensaje);
    return { ok: false, error: mensaje };
  }
  return { ok: true, data };
}

async function respaldarExpedienteCompletoEnDrive(expediente, silencioso = false) {
  const tipos = ["expediente", expediente.archivo_ht_path ? "ht" : null, expediente.archivo_oficio_path ? "oficio" : null].filter(Boolean);
  const resultados = [];
  for (const tipo of tipos) resultados.push(await respaldarArchivoEnDrive(expediente.id, tipo, silencioso));
  const fallo = resultados.find((r) => !r.ok);
  if (!silencioso) toast(fallo ? `Se respaldaron algunos archivos. Revise: ${fallo.error}` : "✓ El expediente y sus documentos se respaldaron en Drive.", fallo ? "error" : "ok");
  await loadExpedientesRemitidos();
  return !fallo;
}

$("buscarRecepcion")?.addEventListener("input", renderExpedientesRemitidos);

function renderNotasTable(list, tbodyId = "notasTableBody", emptyId = "notasEmpty", emptyMsg = "No hay notas informativas registradas.") {
  notasVisibles = list;
  const tbody = $(tbodyId);
  if (!tbody) return;
  tbody.innerHTML = "";
  const emptyEl = $(emptyId);
  if (emptyEl) {
    emptyEl.textContent = !state.notas?.length ? "No hay notas informativas registradas." : emptyMsg;
    emptyEl.classList.toggle("hidden", list.length > 0);
  }
  // Un dato que falta se ve como una raya tenue, no como un guion que compite con los datos.
  const vacia = '<span class="celda-vacia" title="Sin dato">—</span>';
  const celda = (v) => (v === null || v === undefined || v === "" || v === "-" ? vacia : escapeHtml(v));
  const sub = (texto, clase = "") => `<small class="celda-sub${clase ? " " + clase : ""}">${texto}</small>`;
  // Falta y reincorporación, cada una en una columna con su N.º de nota debajo
  // (antes eran seis columnas y la tabla no cabía en una pantalla mediana).
  const reincorporacion = (n) => {
    const fecha = formatFechaHora(n.fecha_reincorporacion, n.hora_reincorporacion);
    if (fecha === "-") return vacia;
    const ausente = formatearHorasFalto(n);
    return fecha
      + (n.numero_nota_reincorporacion ? sub(`N.º ${escapeHtml(n.numero_nota_reincorporacion)}`) : sub("Sin N.º de nota", "celda-aviso"))
      + (ausente ? sub(`Ausente ${ausente}`) : "");
  };
  for (const n of list) {
    const tr = document.createElement("tr");
    const puedeDescargar = puedeGenerarImputacion(n, state.efectivos);
    const puedeActa = puedeGenerarActaNoDescargo(n, state.efectivos);
    tr.innerHTML = `
      <td class="case-grade">${escapeHtml(n.grado || "")}</td>
      <td class="case-person"><strong>${escapeHtml(nombreInvestigadoVisible(n))}</strong>${continuanFaltosChipHtml(n)}</td>
      <td class="case-date">${formatFechaHora(n.fecha_falta, n.hora_falta)}${n.numero_nota_falta ? sub(`N.º ${escapeHtml(n.numero_nota_falta)}`) : ""}</td>
      <td class="case-hide case-oficial">${celda(n.oficial_constato)}</td>
      <td class="case-hide case-reinc">${reincorporacion(n)}</td>
      <td class="case-code">${escapeHtml(n.codigo_infraccion || "")}</td>
      <td class="case-progress-cell">${progresoNotaHtml(n)}</td>
      <td class="row-actions"><div class="row-actions-inner">${puedeDescargar ? `<button type="button" class="btn-secondary btn-descargar-imputacion" title="Descargar Inicio de Imputación de Infracción Leve">${svgIco("descargar")}Imputación</button>` : ""}${puedeActa ? `<button type="button" class="btn-secondary btn-descargar-acta" title="Descargar Acta de No Recepción de Descargos">${svgIco("descargar")}Acta No Descargo</button>` : ""} <span class="row-chevron">›</span></div></td>
    `;
    tr.addEventListener("click", () => openNotaDetail(n.id));
    tr.tabIndex = 0; // con el teclado: Tab para llegar a la fila y Enter para abrirla
    tr.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === tr) openNotaDetail(n.id); });
    tr.querySelector(".btn-descargar-imputacion")?.addEventListener("click", (e) => {
      e.stopPropagation();
      handleDescargarImputacion(n, e.currentTarget);
    });
    tr.querySelector(".btn-descargar-acta")?.addEventListener("click", (e) => {
      e.stopPropagation();
      handleDescargarActaNoDescargo(n, e.currentTarget);
    });
    tbody.appendChild(tr);
  }
}

// Archiva en Storage y registra en documentos_generados cada versión de un documento
// generado. Si falla (red, permisos) no bloquea la descarga, que ya ocurrió, pero se avisa:
// antes solo quedaba en la consola y ocho Órdenes se quedaron sin su copia sin que nadie lo
// supiera. Devuelve si la copia quedó guardada.
async function registrarVersionDocumento(notaId, tipo, blob, nombreArchivo) {
  const path = rutaDeSubida(`${notaId}/generados`, nombreArchivo, { prefijo: `${tipo}_` });
  try {
    const { error: upErr } = await supabase.storage.from("notas").upload(path, blob);
    if (upErr) throw upErr;
    const { error } = await supabase.from("documentos_generados").insert({
      nota_id: notaId,
      tipo,
      archivo_path: path,
      archivo_nombre: nombreArchivo,
      generado_por: state.session.user.id,
      generado_por_email: state.email,
    });
    if (error) {
      void supabase.storage.from("notas").remove([path]).catch(() => {});
      throw error;
    }
    return true;
  } catch (err) {
    console.error("No se pudo archivar la versión del documento:", err);
    if (err.code === "23514") {
      toast(`«${nombreArchivo}» se descargó. Su copia no queda en el caso hasta que se aplique la actualización pendiente de la base de datos.`, "info");
      return false;
    }
    toast(`«${nombreArchivo}» se descargó, pero su copia no quedó guardada en el caso (${err.message || err}). Conserve el archivo descargado.`);
    return false;
  }
}

function nombreArchivoDocumento(prefijo, nota) {
  return `${prefijo} - ${nombreInvestigadoVisible(nota, true)}.docx`.replace(/\s+/g, " ").trim();
}

// Nombre del investigado en el formato visible "Nombres APELLIDOS" (apellidos
// en MAYÚSCULAS), opcionalmente con el grado delante. Se usa en tablas,
// exportaciones, nombres de archivo, encabezados y en lo que se manda a la IA.
function nombreInvestigadoVisible(nota, incluirGrado = false) {
  const nombre = nombreCompletoVisible(nota?.apellidos, nota?.nombres);
  return `${incluirGrado ? (nota?.grado || "").trim() : ""} ${nombre}`.replace(/\s+/g, " ").trim();
}

// La regla vive en lib/encadenado.js, al lado de la decisión de encadenar.
function esResumenDescargoInsuficiente(texto) {
  return resumenDescargoInsuficiente(texto);
}

// Con una fecha imposible el documento o su plazo saldrían mal: primero se corrige.
function motivoParaNoGenerar(nota) {
  const [mal] = problemasDeFechas(nota);
  return mal ? `No se generó el documento. ${mal.texto} Corrija la que esté mal y vuelva a intentar.` : "";
}

async function handleDescargarImputacion(nota, btnEl) {
  const motivo = motivoParaNoGenerar(nota);
  if (motivo) { toast(motivo, "error", 12000); return; }
  ocuparBoton(btnEl, true, "Generando...");
  try {
    const blob = await renderizarImputacionDocx(nota, state.efectivos);
    const nombreArchivo = nombreArchivoDocumento("IMPUTACION LEVE", nota);
    saveAs(blob, nombreArchivo);
    // Descargar NO es notificar: la notificación es el día en que el efectivo
    // firma la Imputación, y ese día se registra aparte en «Fecha de
    // notificación». Mientras tanto el caso queda «Pendiente de firma».
    if (!nota.imputacion_generada_at) {
      if (!imputacionesGeneradas.has(nota.id)) imputacionesGeneradas.set(nota.id, new Date().toISOString());
      toast("Imputación descargada. Cuando el efectivo la firme, registre la fecha de la firma en «Fecha de notificación»: desde ese día corre el plazo de descargo.", "ok", 12000);
    }
    await registrarVersionDocumento(nota.id, "imputacion", blob, nombreArchivo);
  } catch (err) {
    console.error(err);
    toast(err.message || "No se pudo generar el documento de imputación.");
  } finally {
    ocuparBoton(btnEl, false);
  }
}

// El testigo de las actas es siempre la misma persona. Sus datos no están en la página, que es pública:
// los entrega el servidor a las cuentas aprobadas. Si no llegan, el acta sale igual, con su lugar en
// blanco y un aviso, y la próxima vez se vuelven a pedir.
async function testigoDelActa() {
  if (!state.testigoActa) {
    const { data, error } = await supabase.functions.invoke("testigo-acta", { body: {} });
    if (error) console.error("No se pudo leer el testigo del acta:", await mensajeErrorFuncion(error));
    state.testigoActa = data?.testigo || null;
  }
  return state.testigoActa;
}

async function handleDescargarActaNoDescargo(nota, btnEl) {
  const motivo = motivoParaNoGenerar(nota);
  if (motivo) { toast(motivo, "error", 12000); return; }
  ocuparBoton(btnEl, true, "Generando...");
  try {
    const testigo = await testigoDelActa();
    const blob = await renderizarActaNoDescargoDocx(nota, state.efectivos, testigo);
    const nombreArchivo = nombreArchivoDocumento("ACTA NO DESCARGO", nota);
    saveAs(blob, nombreArchivo);
    const porCompletar = testigoPorCompletar(nota, state.efectivos, testigo);
    if (porCompletar) toast(porCompletar, "info", 20000);
    await registrarVersionDocumento(nota.id, "acta_no_descargo", blob, nombreArchivo);
  } catch (err) {
    console.error(err);
    toast(err.message || "No se pudo generar el acta de no descargo.");
  } finally {
    ocuparBoton(btnEl, false);
  }
}

// La pestaña Seguimiento es el archivo de lo resuelto: solo expedientes con la
// Orden ya notificada, con buscador y filtro por fecha encima.
// Persona elegida en la lista de sugerencias (ficha): mientras esté elegida, el
// archivo de resueltos de abajo muestra solo SUS casos, sin depender de cómo
// esté escrito su nombre en cada expediente.
let personaFiltrada = null;

function aplicarFiltrosNotas() {
  const q = $("searchNotas").value.trim();
  const desde = $("filtroDesde").value;
  const hasta = $("filtroHasta").value;
  const filtrarTexto = !!q, filtrarFecha = !!(desde || hasta);
  const filtered = state.notas.filter((n) => {
    if (!notaConcluida(n)) return false;
    const coincideTexto = personaFiltrada
      ? mismoEfectivo(n, personaFiltrada)
      : contieneTexto(q, n.apellidos, n.nombres, n.numero_nota_falta, n.codigo_infraccion, n.grado, n.investigado_cip);
    // Filtra por fecha de la falta. Los campos de tipo date de Supabase vienen
    // como "YYYY-MM-DD", igual que los inputs de fecha, así que se comparan
    // directamente como texto sin necesidad de convertir a Date.
    const coincideDesde = !desde || (n.fecha_falta && n.fecha_falta >= desde);
    const coincideHasta = !hasta || (n.fecha_falta && n.fecha_falta <= hasta);
    return coincideTexto && coincideDesde && coincideHasta;
  });
  const vacio = (filtrarTexto || filtrarFecha)
    ? "Ningún expediente resuelto coincide con la búsqueda. Si la persona tiene casos en trámite, elíjala en la lista de sugerencias para ver su ficha."
    : "Todavía no hay expedientes resueltos.";
  renderNotasTable(filtered, "seguimientoTableBody", "seguimientoEmpty", vacio);
}

$("searchNotas").addEventListener("input", () => { personaFiltrada = null; aplicarFiltrosNotas(); });
$("filtroDesde").addEventListener("change", aplicarFiltrosNotas);
$("filtroHasta").addEventListener("change", aplicarFiltrosNotas);
$("btnLimpiarFiltroFecha").addEventListener("click", () => {
  $("filtroDesde").value = "";
  $("filtroHasta").value = "";
  $("searchNotas").value = "";
  personaFiltrada = null;
  cerrarSugerenciasPersonas();
  cerrarFichaPersona();
  aplicarFiltrosNotas();
});

// ---------- Ficha por persona (pestaña Seguimiento) ----------
// Al escribir en el buscador se proponen las personas cuyo nombre EMPIEZA así
// (entre TODOS los expedientes, resueltos o no: antes solo se veían los
// resueltos y quien tenía casos en trámite nunca aparecía). Al elegir una se
// muestra su ficha: cuántas veces faltó, el tiempo acumulado y cada caso con su
// estado. La tabla de abajo sigue siendo el archivo de lo resuelto.
let indicePersonas = [];
let indicePersonasFuente = null;
let sugerenciasPersonas = [];
let sugerenciaActiva = -1;

function personasDeLaLista() {
  if (indicePersonasFuente !== state.notas) {
    indicePersonas = agruparPersonas(state.notas);
    indicePersonasFuente = state.notas;
  }
  return indicePersonas;
}

function cerrarSugerenciasPersonas() {
  $("sugerenciasPersonas").classList.add("hidden");
  $("searchNotas").setAttribute("aria-expanded", "false");
  sugerenciaActiva = -1;
}

function pintarSugerenciasPersonas() {
  const cont = $("sugerenciasPersonas");
  sugerenciasPersonas = buscarPersonas(personasDeLaLista(), $("searchNotas").value);
  sugerenciaActiva = -1;
  if (!sugerenciasPersonas.length) { cont.innerHTML = ""; cerrarSugerenciasPersonas(); return; }
  cont.innerHTML = sugerenciasPersonas.map((p, i) => {
    const r = resumenPersona(p.notas);
    const datos = `${r.faltas} ${r.faltas === 1 ? "falta" : "faltas"} · ${r.duracion}${r.sinReincorporar ? ` · ${r.sinReincorporar} sin reincorporar` : ""}`;
    return `<div class="sugerencia" role="option" data-i="${i}"><span class="sug-nombre">${escapeHtml(nombreInvestigadoVisible(p, true))}</span><span class="sug-datos">${escapeHtml(datos)}</span></div>`;
  }).join("");
  cont.classList.remove("hidden");
  $("searchNotas").setAttribute("aria-expanded", "true");
}

function marcarSugerencia(i) {
  const items = [...$("sugerenciasPersonas").querySelectorAll(".sugerencia")];
  if (!items.length) return;
  sugerenciaActiva = (i + items.length) % items.length;
  items.forEach((el, k) => el.classList.toggle("activa", k === sugerenciaActiva));
  items[sugerenciaActiva].scrollIntoView({ block: "nearest" });
}

function elegirPersona(i) {
  const p = sugerenciasPersonas[i];
  if (p) seleccionarPersona(p);
}

// También la usa el Resumen mensual («Ver ficha»), sin pasar por las sugerencias.
function seleccionarPersona(p) {
  cerrarSugerenciasPersonas();
  $("searchNotas").value = `${p.nombres} ${p.apellidos}`.trim();
  personaFiltrada = p;
  aplicarFiltrosNotas();
  mostrarFichaPersona(p);
}

function mostrarFichaPersona(p) {
  const r = resumenPersona(p.notas);
  const enTramite = p.notas.filter((n) => !notaConcluida(n)).length;
  $("fichaTitulo").textContent = nombreInvestigadoVisible(p, true);
  $("fichaSubtitulo").textContent = r.primeraFalta
    ? `Con expedientes desde el ${formatDate(r.primeraFalta)}. Última falta: ${formatDate(r.ultimaFalta)}.`
    : "";
  const tile = (valor, etiqueta, nota) => `<div class="stat-tile"><div class="stat-value">${escapeHtml(String(valor))}</div><div class="stat-label">${escapeHtml(etiqueta)}</div>${nota ? `<div class="stat-nota">${escapeHtml(nota)}</div>` : ""}</div>`;
  $("fichaTiles").innerHTML = [
    tile(r.faltas, r.faltas === 1 ? "Falta registrada" : "Faltas registradas"),
    tile(r.duracion, "Tiempo ausente acumulado", [r.enCurso ? `incluye ${r.enCurso} en curso` : "", r.aproximado ? "aprox. en algún caso" : ""].filter(Boolean).join(" · ")),
    tile(enTramite, "En trámite", r.sinReincorporar ? `${r.sinReincorporar} sin reincorporar` : ""),
    tile(r.conSancion, "Con sanción"),
    tile(formatDate(r.ultimaFalta), "Última falta"),
  ].join("");
  const codigos = Object.entries(r.porCodigo).sort((a, b) => b[1] - a[1]);
  $("fichaCodigos").innerHTML = `<span class="ficha-codigos-titulo">Por código</span>`
    + codigos.map(([c, k]) => `<span class="pill pill-neutral">${escapeHtml(c)} × ${k}</span>`).join("");
  // «Exportar a Excel» exporta la última lista dibujada: la ficha no debe alterarla.
  const previa = notasVisibles;
  renderNotasTable(p.notas, "fichaTableBody", "fichaEmpty", "Esta persona no tiene expedientes.");
  notasVisibles = previa;
  $("fichaPersona").classList.remove("hidden");
  $("fichaPersona").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function cerrarFichaPersona() { $("fichaPersona").classList.add("hidden"); }

$("searchNotas").addEventListener("input", pintarSugerenciasPersonas);
$("searchNotas").addEventListener("focus", () => { if ($("searchNotas").value.trim().length >= 2) pintarSugerenciasPersonas(); });
$("searchNotas").addEventListener("keydown", (e) => {
  const abierto = !$("sugerenciasPersonas").classList.contains("hidden");
  if (!abierto) return;
  if (e.key === "ArrowDown") { e.preventDefault(); marcarSugerencia(sugerenciaActiva + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); marcarSugerencia(sugerenciaActiva - 1); }
  else if (e.key === "Enter") { e.preventDefault(); elegirPersona(sugerenciaActiva >= 0 ? sugerenciaActiva : 0); }
  else if (e.key === "Escape") { cerrarSugerenciasPersonas(); }
});
// mousedown (no click) para elegir antes de que el buscador pierda el foco.
$("sugerenciasPersonas").addEventListener("mousedown", (e) => {
  const el = e.target.closest(".sugerencia");
  if (el) { e.preventDefault(); elegirPersona(Number(el.dataset.i)); }
});
document.addEventListener("click", (e) => { if (!e.target.closest(".search-box")) cerrarSugerenciasPersonas(); });
$("btnCerrarFicha").addEventListener("click", cerrarFichaPersona);

// ---------- Resumen ejecutivo (IA) ----------
// Las etapas y los pendientes son los mismos que se ven en la lista y en la Agenda: la IA
// recibía otros datos, sin la notificación de la Orden, y daba por pendiente lo ya hecho.
function construirResumenEstadoCasos() {
  return datosDelResumen(
    (state.notas || []).map(estadoDeNota),
    obtenerAccionesPrioritariasNotas().map(({ nota, nombre, tipo, fecha }) => ({
      investigado: nombre, accion: tipo, codigo: nota.codigo_infraccion || null, fecha_falta: nota.fecha_falta || null, vence: fecha || null,
    })),
  );
}

async function generarResumenEjecutivo() {
  const btn = $("btnResumenEjecutivo");
  const panel = $("resumenEjecutivoPanel");
  const statusEl = $("resumenEjecutivoStatus");
  const contenidoEl = $("resumenEjecutivoContenido");
  panel.classList.remove("hidden");
  contenidoEl.textContent = "";
  statusEl.textContent = "Generando resumen ejecutivo con IA...";
  statusEl.classList.remove("hidden");
  btn.disabled = true;
  btn.classList.add("is-busy");
  try {
    // A la IA (fuera del Perú) no se le envían nombres: cada investigado va como
    // "E01", "E02"… y aquí se restauran al recibir el texto (lib/privacidad.js).
    const datos = construirResumenEstadoCasos();
    const { casos: urgentes, mapa: nombresPorAlias } = seudonimizarInvestigados(datos.urgentes);
    // Sin casos no hay nada que resumir: la IA respondía en prosa (sin el formato
    // que se le pide) y el resultado era "La IA no devolvió un formato reconocible".
    if (!datos.total) {
      statusEl.textContent = "No hay expedientes para resumir todavía.";
      return;
    }
    const { data, error } = await supabase.functions.invoke("generar-resumen-casos", {
      body: { fechaHoy: hoyLima(), ...datos, urgentes },
    });
    if (error) throw new Error(await mensajeErrorFuncion(error));
    if (data?.error) throw new Error(data.error);
    contenidoEl.textContent = data?.resumen ? restaurarNombres(data.resumen, nombresPorAlias) : "No se pudo generar el resumen.";
    statusEl.classList.add("hidden");
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudo generar el resumen: " + (err.message || err);
  } finally {
    btn.disabled = false;
    btn.classList.remove("is-busy");
  }
}

$("btnResumenEjecutivo").addEventListener("click", generarResumenEjecutivo);
$("btnCerrarResumenEjecutivo").addEventListener("click", () => {
  $("resumenEjecutivoPanel").classList.add("hidden");
});

$("btnExportarExcel").addEventListener("click", async (e) => {
  if (!notasVisibles.length) { toast("No hay expedientes para exportar (revise los filtros).", "info"); return; }
  const btn = e.currentTarget;
  ocuparBoton(btn, true, "Generando...");
  try {
    const XLSX = await import("https://esm.sh/xlsx@0.18.5");
    const filas = notasVisibles.map((n) => ({
      "Grado": n.grado || "",
      "Nombres y apellidos": nombreInvestigadoVisible(n),
      "CIP": n.investigado_cip || "",
      "Fecha/hora falta": formatFechaHora(n.fecha_falta, n.hora_falta),
      "N.º nota": n.numero_nota_falta || "",
      "Oficial": n.oficial_constato || "-",
      "Fecha/hora reinc.": formatFechaHora(n.fecha_reincorporacion, n.hora_reincorporacion),
      "N.º nota reinc.": n.numero_nota_reincorporacion || "-",
      "Tiempo ausente": formatearHorasFalto(n) || "-",
      "Código infracción": n.codigo_infraccion || "",
      "Reincorporado": n.fecha_reincorporacion ? "Sí" : "Pendiente",
      "Etapa": estadoDeNota(n),
    }));
    const hoja = XLSX.utils.json_to_sheet(filas);
    // El ancho sale de lo que cada columna lleva: los nombres se veían cortados.
    hoja["!cols"] = Object.keys(filas[0]).map((k) => ({ wch: Math.min(45, Math.max(k.length, ...filas.map((f) => String(f[k]).length)) + 2) }));
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, "Notas informativas");
    XLSX.writeFile(libro, `notas_informativas_${hoyLima()}.xlsx`);
    toast(`Excel descargado con ${filas.length} expediente(s).`, "ok");
  } catch (err) {
    console.error(err);
    toast("No se pudo generar el Excel. Revise la conexión y vuelva a intentar.");
  } finally {
    ocuparBoton(btn, false);
  }
});

// ---------- Revisar antes de generar (control de calidad + vista previa) ----------
// Junta en un solo lugar las validaciones que hoy están dispersas
// (puedeGenerar*, plazos, consistencia código/horas, coincidencia con
// Efectivos, resumen del descargo) y las devuelve como lista legible. `tipo`
// es "imputacion" | "acta" | "orden".
function revisarExpediente(nota, tipo) {
  const bloqueos = [];
  const avisos = [];
  const ef = state.efectivos || [];
  const codigo = normalizarCodigoInfraccion(nota.codigo_infraccion);
  const infraccion = getInfraccion(codigo);
  const esLeve = /^L/i.test((nota.codigo_infraccion || "").trim());

  if (!nota.codigo_infraccion) bloqueos.push("Falta el código de infracción.");
  else if (!infraccion) bloqueos.push(`El código «${nota.codigo_infraccion}» no está en el Anexo I de infracciones leves.`);
  else if (!esLeve) avisos.push("El código registrado no es Leve (L…); esta aplicación solo tramita infracciones leves.");

  if (!nota.fecha_falta) bloqueos.push("Falta la fecha de la falta.");
  if (!nota.numero_nota_falta) bloqueos.push("Falta el N.º de nota de la falta.");
  if (!nota.hora_falta) avisos.push("No se registró la hora de la falta.");

  if (!nota.fecha_reincorporacion) bloqueos.push("Falta registrar la reincorporación (fecha).");
  if (!nota.numero_nota_reincorporacion) bloqueos.push("Falta el N.º de nota de reincorporación.");
  if (nota.fecha_reincorporacion && !nota.hora_reincorporacion) avisos.push("No se registró la hora de reincorporación.");
  bloqueos.push(...problemasDeFechas(nota).map((p) => p.texto));

  if (!oficialDelCaso(nota, ef)) {
    bloqueos.push(nota.oficial_constato
      ? `El oficial «${nota.oficial_constato}» no se ubicó en Efectivos (revise el apellido).`
      : "No se indicó el oficial que constató la falta.");
  }

  if (!nota.apellidos || !nota.nombres) bloqueos.push("Faltan apellidos o nombres del investigado.");
  else if (!nota.investigado_cip && !ubicarInvestigado(nota, ef)) avisos.push(`${nombreInvestigadoVisible(nota)} no se ubicó en Efectivos: su CIP/DNI no se completará en los documentos.`);
  const avisoPadron = avisoDelPadron(nota, ef);
  if (avisoPadron) avisos.push(avisoPadron);

  const cons = verificarConsistenciaCodigo(nota);
  if (cons) avisos.push(`Por el tiempo ausente (${formatearHorasFalto(nota) || "?"}) el código esperado sería ${cons.sugerido}, pero está ${cons.actual}. Verifique fechas y horas.`);

  if (tipo === "acta" || tipo === "orden") {
    if (!nota.imputacion_generada_at) bloqueos.push("Falta la fecha de notificación de la Imputación (día en que el efectivo la firmó).");
  }
  if (tipo === "acta") {
    if (nota.fecha_descargo) bloqueos.push("El investigado sí presentó descargo: no corresponde el Acta de No Descargo.");
    else if (nota.imputacion_generada_at && !plazoDescargoVencido(nota)) bloqueos.push(`El plazo de descargo aún está vigente (vence el ${formatDate(fechaLimiteDescargo(nota))}).`);
    const porCompletar = testigoPorCompletar(nota, ef, state.testigoActa);
    if (porCompletar) avisos.push(porCompletar);
  }
  if (tipo === "orden") {
    if (!nota.fecha_descargo && !plazoDescargoVencido(nota)) bloqueos.push("Todavía no hay descargo ni ha vencido el plazo: aún no corresponde la Orden.");
    const descargoActual = $("sSancionDescargo") ? $("sSancionDescargo").value : nota.sancion_descargo_resumen;
    if (nota.fecha_descargo && esResumenDescargoInsuficiente(descargoActual)) {
      avisos.push("Hay descargo presentado pero sin resumen: use «Revisar descargo con fuentes» o escríbalo usted antes de generar la Orden.");
    }
    const tercioMarcado = document.querySelector('input[name="sancionTercio"]:checked')?.value;
    if (!tercioMarcado) avisos.push("Aún no ha elegido el tercio de la sanción.");
    else if (sugerenciaTercio?.notaId === nota.id && sugerenciaTercio.value !== tercioMarcado) {
      avisos.push(`La IA sugirió ${sugerenciaTercio.label}; usted marcó otro tercio. La decisión es suya: revise que el análisis explique por qué.`);
    }
    if (!($("sSancionAnalisis")?.value || "").trim()) avisos.push("El Análisis y Evaluación está vacío.");
  }
  return { bloqueos, avisos };
}

const DP_LABEL = {
  investigado_completo: "Investigado", unidad_investigado: "Unidad",
  descripcion_hecho: "Descripción del hecho", hecho_completo: "Hecho / caso concreto",
  bien_juridico: "Bien jurídico", codigo_infraccion_texto: "Código de infracción",
  codigo_texto: "Código de infracción", sancion_texto: "Rango de sanción", sancion_rango: "Rango de sanción",
  descargo_texto: "Descargo (resumen)", analisis_texto: "Análisis y evaluación",
  decision_texto: "Decisión", superior_completo: "Superior / firma",
  signer_nombre: "Firma (nombre)", signer_grado: "Firma (grado)", signer_oa: "Firma (OA)",
  oficial_nombre_completo: "Sello (nombre)", oficial_grado_seal: "Sello (grado)",
  oficial_cip: "Sello (CIP)", oficial_cargo: "Cargo",
  fecha_larga: "Fecha", fecha_corta: "Fecha (corta)", fecha_larga_punto: "Fecha",
  superior_apellidos: "Superior (apellidos)", superior_nombres: "Superior (nombres)",
  superior_grado: "Superior (grado)", superior_cip: "Superior (CIP)", superior_dni: "Superior (DNI)",
  testigo_apellidos: "Testigo (apellidos)", testigo_nombres: "Testigo (nombres)",
  testigo_grado: "Testigo (grado)", testigo_cip: "Testigo (CIP)", testigo_dni: "Testigo (DNI)",
  investigado_apellidos: "Investigado (apellidos)", investigado_nombres: "Investigado (nombres)",
  investigado_cip: "Investigado (CIP)", investigado_dni: "Investigado (DNI)", investigado_grado: "Investigado (grado)",
  hora_apertura: "Hora de apertura", hora_cierre: "Hora de cierre",
};
const DP_CLAVE = new Set(["investigado_completo", "hecho_completo", "codigo_texto", "codigo_infraccion_texto", "decision_texto", "sancion_rango", "sancion_texto", "signer_nombre", "superior_completo", "analisis_texto", "descargo_texto"]);

function datosDocumento(tipo, nota) {
  if (tipo === "imputacion") return construirDatosImputacion(nota, state.efectivos);
  if (tipo === "acta") return construirDatosActaNoDescargo(nota, state.efectivos, state.testigoActa);
  if (tipo === "orden") {
    return construirDatosOrdenSancion(nota, state.efectivos, {
      tercioValue: document.querySelector('input[name="sancionTercio"]:checked')?.value || "",
      analisisTexto: $("sSancionAnalisis")?.value.trim() || "",
      descargoTexto: $("sSancionDescargo")?.value.trim() || "",
    });
  }
  return {};
}

function datosPreviewHtml(datos) {
  const filas = Object.entries(datos).map(([k, v]) => {
    const val = String(v ?? "").trim() || "—";
    return `<div class="dp-row ${DP_CLAVE.has(k) ? "is-clave" : ""}">
      <div class="dp-key">${escapeHtml(DP_LABEL[k] || k)}</div>
      <div class="dp-val">${escapeHtml(val)}</div>
    </div>`;
  });
  return `<div class="datos-preview">${filas.join("")}</div>`;
}

const REVISION_TITULO = { imputacion: "Revisar la Imputación", acta: "Revisar el Acta de No Descargo", orden: "Revisar la Orden de Sanción" };

function abrirRevision(tipo, nota) {
  const { bloqueos, avisos } = revisarExpediente(nota, tipo);
  $("revisionTitulo").textContent = REVISION_TITULO[tipo] || "Revisar antes de generar";

  let datosHtml;
  try {
    datosHtml = datosPreviewHtml(datosDocumento(tipo, nota));
  } catch (err) {
    datosHtml = `<p class="muted small">No se puede mostrar la vista previa todavía: ${escapeHtml(err.message || String(err))}</p>`;
  }

  const listaHtml = (items, clase) => items.length
    ? `<ul class="revision-list">${items.map((t) => `<li class="${clase}">${clase === "is-bloqueo" ? "⛔" : "⚠"} ${escapeHtml(t)}</li>`).join("")}</ul>`
    : "";

  $("revisionContenido").innerHTML = `
    <div class="revision-section">
      <h4>Antes de generar</h4>
      ${bloqueos.length || avisos.length ? "" : `<div class="revision-ok">✓ No se detectaron problemas. Puede generar el documento.</div>`}
      ${listaHtml(bloqueos, "is-bloqueo")}
      ${listaHtml(avisos, "is-aviso")}
      ${bloqueos.length ? `<p class="muted small" style="margin-top:8px">Los puntos en rojo impiden generar un documento correcto; corríjalos primero.</p>` : ""}
    </div>
    <div class="revision-section">
      <h4>Datos que se insertarán</h4>
      ${datosHtml}
    </div>
  `;
  $("modalRevision").classList.remove("hidden");
}

function cerrarRevision() { $("modalRevision").classList.add("hidden"); }
$("btnCerrarRevision").addEventListener("click", cerrarRevision);
$("modalRevision").addEventListener("click", (e) => { if (e.target === $("modalRevision")) cerrarRevision(); });

// ---------- Nota detail ----------
// Cada apertura lleva su turno: con dos toques seguidos o una conexión lenta se quedaba en
// pantalla el caso que respondiera último, aunque no fuera el último que se pidió.
let aperturaNota = 0;
async function openNotaDetail(id, { autoIA = true } = {}) {
  const turno = ++aperturaNota;
  const terminarCarga = empezarCarga();
  try {
    const soloAdmin = (tabla) => (state.role === "admin" ? supabase.from(tabla).select("*").eq("nota_id", id).maybeSingle() : { data: null });
    const [{ data: nota, error }, { data: documentos, error: errorDocumentos }, { data: remision }, { data: archivo }] = await Promise.all([
      supabase.from("notas_informativas").select("*, expedientes(*)").eq("id", id).single(),
      supabase.from("documentos_generados").select("*").eq("nota_id", id).order("generado_at", { ascending: false }),
      soloAdmin("expedientes_remitidos"),
      soloAdmin("archivo_expedientes"),
      padronListo, // sin el padrón, los botones para generar documentos saldrían apagados
    ]);
    if (turno !== aperturaNota) return;
    if (error?.code === "PGRST116") { toast("Ese expediente ya no existe o no está entre los que usted puede ver.", "info"); return; }
    if (error) { console.error(error); toast("No se pudo abrir el expediente: " + (error.message || "error de red o de sesión") + "."); return; }
    if (errorDocumentos) toast("No se pudieron leer los documentos ya generados de este caso. Vuelva a abrirlo antes de generar uno nuevo.");
    // La lista en memoria queda con lo recién leído: de ella salen los antecedentes y las tareas.
    state.notas = (state.notas || []).map((n) => (n.id === id ? { ...nota } : n));
    if (remision) state.remisiones = [...(state.remisiones || []).filter((r) => r.nota_id !== id), remision];
    const otroCaso = state.currentNotaId !== id;
    state.currentNotaId = id;
    await renderNotaDetail(Object.assign(nota, { documentos: documentos || [], remision, archivo }));
    if (turno !== aperturaNota) return;
    const desdeOtraVista = recordarOrigenDetalle();
    showView("view-nota-detail");
    if (otroCaso || desdeOtraVista) window.scrollTo(0, 0);
    if (autoIA) lanzarIADescargoAlAbrir(nota);
    indexarCasoEnSegundoPlano(nota).catch(() => {});
  } finally {
    terminarCarga();
  }
}

// Después de guardar, el caso se vuelve a dibujar solo si la persona sigue en él: si ya pasó
// a otra pantalla no se la trae de vuelta, solo se actualiza la lista.
function refrescarCaso(id, opciones) {
  const sigueAhi = state.currentNotaId === id && !$("view-nota-detail").classList.contains("hidden");
  return sigueAhi ? openNotaDetail(id, opciones) : loadNotas({ renovar: true });
}

// De qué pestaña se vino y a qué altura estaba la lista, para «Volver».
function recordarOrigenDetalle() {
  const vista = document.querySelector(".view:not(.hidden)")?.id;
  if (!vista || vista === "view-nota-detail") return false;
  state.origenDetalle = vista;
  state.alturaOrigen = window.scrollY;
  return true;
}

// Un descargo que llegó sin pasar por el formulario de la página (subido por
// Telegram) no disparaba la lectura con IA: el oficial encontraba el resumen y el
// análisis en blanco y tenía que buscar tres botones. Al abrir el caso se lanza
// la misma cadena que al registrar el descargo aquí (lib/encadenado.js decide
// cuándo: nunca pisa lo escrito ni insiste si ya se intentó en esta sesión).
const iaDescargoIntentada = new Set();
const claveSinIADescargo = (notaId) => `ia-descargo-no:${notaId}`;
function lanzarIADescargoAlAbrir(nota) {
  if (!nota.fecha_descargo || state.currentNotaId !== nota.id) return;
  const btn = $("btnRedactarIA");
  if (!btn || btn.disabled) return;
  let sinIA = false;
  try { sinIA = localStorage.getItem(claveSinIADescargo(nota.id)) === "1"; } catch (_) { /* sin almacenamiento */ }
  const paso = pasoAlAbrirConDescargo({
    archivo: !!nota.archivo_descargo_path,
    orden: !!nota.orden_sancion_generada_at,
    resumen: $("sSancionDescargo")?.value || "",
    analisis: $("sSancionAnalisis")?.value || "",
    borradorLocal: ["descargo", "analisis"].some((c) => !!leerBorrador(nota.id, c)?.texto?.trim()),
    yaIntentado: iaDescargoIntentada.has(nota.id),
    sinIA,
  });
  if (!paso.leer) return;
  iaDescargoIntentada.add(nota.id);
  toast("🤖 Este caso tiene un descargo sin analizar: la IA de la oficina está preparando el resumen y el análisis para que usted los revise.", "info");
  encargoTrasDescargo = paso;
  btn.click();
}

// Un adjunto es un botón y su enlace se pide recién al tocarlo. Antes se pedían todos, uno
// tras otro, antes de mostrar el caso (once o más), y a los cinco minutos ya no abrían.
function fileLinkHtml(bucket, path, name) {
  if (!path) return '<span class="muted small">No adjuntado</span>';
  return `<button type="button" class="file-link" data-bucket="${escapeHtml(bucket)}" data-ruta="${escapeHtml(path)}">📎 ${escapeHtml(name || "Ver archivo")}</button>`;
}

// La pestaña se abre en el mismo toque y recibe la dirección después; abierta más tarde, el
// navegador la bloquea como si fuera publicidad. En la app Android y en la web instalada en
// un iPhone no hay pestañas: ahí va un enlace normal, que abre el visor del teléfono.
async function abrirArchivoPrivado(bucket, ruta, boton) {
  const pestana = EN_APP_ANDROID || navigator.standalone ? null : window.open("", "_blank");
  if (pestana) {
    pestana.opener = null;
    pestana.document.title = "Abriendo el archivo…";
    pestana.document.body.textContent = "Abriendo el archivo…";
  }
  boton.disabled = true;
  try {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(ruta, 300);
    if (error || !data?.signedUrl) throw error || new Error("el almacén no respondió");
    if (pestana && !pestana.closed) { pestana.location.replace(data.signedUrl); return; }
    const enlace = Object.assign(document.createElement("a"), { href: data.signedUrl, target: "_blank", rel: "noopener" });
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  } catch (err) {
    pestana?.close();
    toast(`No se pudo abrir el archivo (${err.message || err}). Compruebe su conexión y vuelva a intentar.`);
  } finally {
    boton.disabled = false;
  }
}
document.addEventListener("click", (e) => {
  const boton = e.target.closest?.("button.file-link[data-ruta]");
  if (boton) void abrirArchivoPrivado(boton.dataset.bucket, boton.dataset.ruta, boton);
});

const TIPO_DOCUMENTO_LABEL = { imputacion: "Imputación", acta_no_descargo: "Acta de No Descargo", orden_sancion: "Orden de Sanción", archivo_leve: "Archivo del Procedimiento", oficio_remision: "Oficio de remisión" };

// El expediente (oficio, HT, días) que la consulta trae junto con la nota: uno por caso.
const expedienteDe = (nota) => [].concat(nota?.expedientes || [])[0] || null;

function renderNotaDetail(nota) {
  const exp = expedienteDe(nota);
  const isAdmin = state.role === "admin";
  const esDuenoDeLaNota = !!state.cip && nota.oficial_constato_cip === state.cip;

  const notaArchivo = fileLinkHtml("notas", nota.archivo_nota_path, nota.archivo_nota_nombre);
  const reincArchivo = fileLinkHtml("notas", nota.archivo_reincorporacion_path, nota.archivo_reincorporacion_nombre);
  const expArchivo = exp ? fileLinkHtml("expedientes", exp.archivo_expediente_path, exp.archivo_expediente_nombre) : "";
  const descargoArchivo = fileLinkHtml("notas", nota.archivo_descargo_path, nota.archivo_descargo_nombre);
  const ordenNotifArchivo = fileLinkHtml("notas", nota.archivo_orden_notificacion_path, nota.archivo_orden_notificacion_nombre);
  const archivoNotifArchivo = nota.archivo_leve_notificacion_path
    ? fileLinkHtml("notas", nota.archivo_leve_notificacion_path, nota.archivo_leve_notificacion_nombre) : "";

  // openNotaDetail los pide a la vez que la nota.
  const versionesDocs = nota.documentos || [];
  const versionesHtml = versionesDocs.map((v) =>
    `<div class="detail-field"><div class="label">${escapeHtml(TIPO_DOCUMENTO_LABEL[v.tipo] || v.tipo)} — ${formatFechaHora(fechaLima(v.generado_at), horaLima(v.generado_at))}</div><div class="value">${fileLinkHtml("notas", v.archivo_path, v.archivo_nombre)} <span class="muted small">(${escapeHtml(v.generado_por_email || "-")})</span></div></div>`).join("");

  // "Continúan faltos": las notas de los días intermedios en que siguió sin
  // presentarse. Se guardaban en seguimiento_faltas pero no se mostraban en
  // ninguna parte de la pantalla.
  const seguimiento = entradasSeguimiento(nota);
  const seguimientoHtml = seguimiento.map((s) =>
    `<div class="detail-field"><div class="label">${escapeHtml(formatDate(s.fecha))} — N.º ${escapeHtml(s.numero_nota || "-")}</div><div class="value">${fileLinkHtml("notas", s.archivo_path, s.archivo_nombre)}${s.oficial_constato ? ` <span class="muted small">(${escapeHtml(s.oficial_constato)})</span>` : ""}</div></div>`).join("");

  // Cierre administrativo: el PDF firmado, HT y Oficio del expediente cerrado
  // se registran en la pestaña Recepción, pero el admin también los ve aquí.
  const cerrado = nota.orden_sancion_generada_at && nota.orden_notificada_at;
  const expedienteCerrado = isAdmin && cerrado ? nota.remision || null : null;
  const cierreArchivo = expedienteCerrado ? fileLinkHtml("expedientes-terminados-pnp", expedienteCerrado.archivo_path, expedienteCerrado.archivo_nombre) : "";
  const cierreHt = expedienteCerrado ? fileLinkHtml("expedientes-terminados-pnp", expedienteCerrado.archivo_ht_path, expedienteCerrado.archivo_ht_nombre) : "";
  const cierreOficio = expedienteCerrado ? fileLinkHtml("expedientes-terminados-pnp", expedienteCerrado.archivo_oficio_path, expedienteCerrado.archivo_oficio_nombre) : "";

  const actaGenerada = versionesDocs.some((v) => v.tipo === "acta_no_descargo");
  const puedeDescargar = puedeGenerarImputacion(nota, state.efectivos);
  const codigoEsLeve = /^L/i.test((nota.codigo_infraccion || "").trim());
  const puedeActa = puedeGenerarActaNoDescargo(nota, state.efectivos);
  const plazoVencido = plazoDescargoVencido(nota);
  const fechaLimite = fechaLimiteDescargo(nota);
  const puedeSancion = puedeGenerarOrdenSancion(nota, state.efectivos);
  const faltasOrden = puedeSancion ? [] : faltaParaOrdenSancion(nota, state.efectivos);
  const primeraImputacion = imputacionesGeneradas.get(nota.id)
    || versionesDocs.filter((v) => v.tipo === "imputacion").map((v) => v.generado_at).sort()[0];
  const imputacionGeneradaSinFecha = !nota.imputacion_generada_at && primeraImputacion ? fechaLima(primeraImputacion) : null;
  const opcionesSancion = opcionesTercio(nota.codigo_infraccion) || [];
  const puedeArchivo = puedeGenerarArchivoLeve(nota, state.efectivos);
  const avisoConsistencia = verificarConsistenciaCodigo(nota);
  const fechasMal = problemasDeFechas(nota);
  const corregirFechas = isAdmin
    ? "La firma se corrige en «Fecha de notificación de la Imputación»; las de las notas, en «Corregir o completar las notas»."
    : "Si la que está mal es la firma, corríjala en «Fecha de notificación de la Imputación»; si es otra, avise al administrador.";
  // Con una fecha imposible los plazos salen mal: mientras no se corrija, ese es el siguiente paso.
  const fechasPorCorregir = fechasMal.length && !notaConcluida(nota)
    ? { detalle: `${fechasMal.map((p) => p.texto).join(" ")} ${corregirFechas}`, destino: fechasMal[0].paso } : null;
  const sugerenciaCodigo = codigoSugeridoPorSeguimiento(nota);
  const puedeInformeAdmin = puedeGenerarInformeAdministrativo(nota, state.efectivos);
  const yoMismoInforme = state.cip ? state.efectivos.find((ef) => ef.cip === state.cip) : null;
  const severidadInforme = INFRACCIONES_GRAVES[String(nota.codigo_infraccion || "").toUpperCase().replace(/\s+/g, "")]?.severidad || "GRAVE";

  $("notaDetailContent").innerHTML = `
    <div class="detail-card">
      <div class="detail-card-header">
        <h3>${escapeHtml(nombreInvestigadoVisible(nota, true))}</h3>
        ${codigoEsLeve ? `
          <button type="button" class="btn-ghost" id="btnRevisarImputacion">🔍 Revisar</button>
          <button type="button" class="btn-secondary" id="btnDescargarImputacion" ${puedeDescargar ? "" : "disabled"}>${svgIco("descargar")}Descargar Imputación</button>
        ` : ""}
      </div>
      ${siguienteAccionNotaHtml(nota, isAdmin, actaGenerada, fechasPorCorregir, faltasOrden)}
      <div class="timeline-card">
        <div class="detail-card-header"><h3>Ruta del trámite</h3><span class="muted small">Estado por etapa</span></div>
        ${cronologiaNotaHtml(nota)}
      </div>
      ${fechasMal.length && !fechasPorCorregir ? `<div class="ai-box ai-box-warning" role="alert">
        <p><strong>Revise las fechas de este caso.</strong> ${fechasMal.map((p) => escapeHtml(p.texto)).join(" ")}</p>
        <p class="small">${corregirFechas}</p>
      </div>` : ""}
      ${avisoConsistencia ? `<p class="error small">⚠ Según las horas transcurridas entre la falta y la reincorporación (${formatearHorasFalto(nota)}), el código esperado sería <strong>${avisoConsistencia.sugerido}</strong>, pero el registrado es <strong>${escapeHtml(avisoConsistencia.actual)}</strong>. Verifique la fecha/hora de falta y de reincorporación (pueden venir mal leídas de un PDF/OCR) antes de generar los documentos.</p>` : ""}
      ${sugerenciaCodigo && isAdmin ? `<div class="ai-box ai-box-warning sugerencia-codigo">
        <p>Código sugerido: <strong>${sugerenciaCodigo.codigo}</strong>. Con los «Continúan faltos» registrados, la ausencia ya consta en <strong>${sugerenciaCodigo.dias} días</strong> (${sugerenciaCodigo.codigo === "MG32" ? "3 días o más: infracción muy grave" : "2 días consecutivos: infracción grave"})${sugerenciaCodigo.actual ? `, pero el código registrado es ${escapeHtml(sugerenciaCodigo.actual)}` : ""}. Con este código se habilita el Informe Administrativo.</p>
        <button type="button" class="btn-primary" id="btnUsarCodigoSugerido" data-codigo="${sugerenciaCodigo.codigo}">Usar ${sugerenciaCodigo.codigo}</button>
      </div>` : ""}
      ${codigoEsLeve && !puedeDescargar ? `<p class="muted small">Para poder generar el documento, complete la reincorporación (fecha, hora y N.º de nota) y verifique que el oficial que constató la falta ("${escapeHtml(nota.oficial_constato || "")}") esté registrado en Efectivos.</p>` : ""}
      <div class="detail-grid">
        <div class="detail-field"><div class="label">Fecha de falta</div><div class="value">${formatDate(nota.fecha_falta)}</div></div>
        <div class="detail-field"><div class="label">Hora de falta</div><div class="value">${escapeHtml((nota.hora_falta || "").slice(0, 5) || "-")}</div></div>
        <div class="detail-field"><div class="label">N.º de nota</div><div class="value">${escapeHtml(nota.numero_nota_falta || "-")}</div></div>
        <div class="detail-field">
          <div class="label">Código de infracción</div>
          <div class="value">
            ${isAdmin ? `
              <form id="codigoInfraccionForm" class="inline-edit">
                <input type="text" id="fCodigoInfraccionEdit" value="${escapeHtml(nota.codigo_infraccion || "")}" placeholder="Pendiente" />
                <button type="submit" class="btn-secondary">Guardar</button>
              </form>
              <p id="codigoInfraccionMsg" class="error small hidden" role="alert"></p>
            ` : escapeHtml(nota.codigo_infraccion || "Pendiente")}
          </div>
        </div>
        <div class="detail-field"><div class="label">Oficial que constató</div><div class="value">${escapeHtml(nota.oficial_constato || "-")}</div></div>
        <div class="detail-field">
          <div class="label">Puesto / servicio según el rol</div>
          <div class="value">
            ${isAdmin ? `
              <form id="puestoRolForm" class="inline-edit">
                <input type="text" id="fPuestoRolEdit" value="${escapeHtml(nota.puesto_rol || "")}" placeholder="Sin registrar" />
                <button type="submit" class="btn-secondary">Guardar</button>
              </form>
              <p id="puestoRolMsg" class="error small hidden" role="alert"></p>
            ` : escapeHtml(nota.puesto_rol || "-")}
          </div>
        </div>
        <div class="detail-field"><div class="label">Archivo de la nota</div><div class="value">${notaArchivo}</div></div>
      </div>
      ${isAdmin ? `
      <details class="corregir-dato">
        <summary>Corregir o completar las notas</summary>
        <form id="notasCasoForm">
          <p class="muted small">Fechas, horas, números y archivos de la nota de falta${nota.fecha_reincorporacion ? " y de la de reincorporación" : ""}. Si adjunta un archivo, reemplaza al que figura en el caso.</p>
          <div class="grid-2">
            <label>Fecha de la falta<input type="date" id="ncFecha" value="${escapeHtml(nota.fecha_falta || "")}" required /></label>
            <label>Hora de la falta<input type="time" id="ncHora" value="${escapeHtml((nota.hora_falta || "").slice(0, 5))}" /></label>
            <label>N.º de nota de la falta<input type="text" id="ncNumero" value="${escapeHtml(nota.numero_nota_falta || "")}" required /></label>
            <label>Archivo de la nota de falta<input type="file" id="ncArchivo" accept="application/pdf,image/*" /></label>
          </div>
          ${nota.fecha_reincorporacion ? `
          <div class="grid-2">
            <label>Fecha de reincorporación<input type="date" id="ncReincFecha" value="${escapeHtml(nota.fecha_reincorporacion)}" required /></label>
            <label>Hora de reincorporación<input type="time" id="ncReincHora" value="${escapeHtml((nota.hora_reincorporacion || "").slice(0, 5))}" /></label>
            <label>N.º de nota de reincorporación<input type="text" id="ncReincNumero" value="${escapeHtml(nota.numero_nota_reincorporacion || "")}" required /></label>
            <label>Archivo de la reincorporación<input type="file" id="ncReincArchivo" accept="application/pdf,image/*" /></label>
          </div>` : ""}
          <p id="notasCasoError" class="error small hidden" role="alert"></p>
          <div class="view-actions">
            <button type="submit" class="btn-secondary">Guardar correcciones</button>
            ${nota.fecha_reincorporacion && !nota.orden_sancion_generada_at && !nota.archivo_leve_generada_at
              ? '<button type="button" class="btn-ghost" id="btnQuitarReincorporacion">Quitar la reincorporación</button>' : ""}
          </div>
        </form>
      </details>
      <details class="corregir-dato">
        <summary>Corregir a quién pertenece el caso</summary>
        <form id="investigadoForm">
          <p class="muted small">CIP registrado: <strong>${escapeHtml(nota.investigado_cip || "ninguno")}</strong>. ${escapeHtml(avisoDelPadron(nota, state.efectivos))} Escriba el CIP correcto: el nombre, el CIP y el DNI se toman juntos de Efectivos.</p>
          <div class="inline-edit">
            <input type="text" id="fInvestigadoCip" inputmode="numeric" aria-label="CIP del investigado" placeholder="CIP" required
              value="${escapeHtml(nota.investigado_cip || ubicarInvestigado(nota, state.efectivos)?.efectivo.cip || "")}" />
            <button type="submit" class="btn-secondary">Tomar los datos de Efectivos</button>
          </div>
          <p id="investigadoMsg" class="error small hidden" role="alert"></p>
        </form>
      </details>
      <button type="button" class="btn-danger" id="btnEliminarNota">Eliminar nota</button>` : ""}
    </div>

    ${seguimientoHtml ? `
    <div class="detail-card">
      <h3>Continúan faltos</h3>
      <p class="muted small">Notas de los días en que siguió sin presentarse (${seguimiento.length} ${seguimiento.length === 1 ? "día" : "días"}).</p>
      <div class="detail-grid">${seguimientoHtml}</div>
    </div>` : ""}

    <div class="detail-card" data-paso="reincorporacion">
      <h3>Reincorporación</h3>
      ${nota.fecha_reincorporacion ? `
        <div class="detail-grid">
          <div class="detail-field"><div class="label">Fecha de reincorporación</div><div class="value">${formatDate(nota.fecha_reincorporacion)}</div></div>
          <div class="detail-field"><div class="label">Hora de reincorporación</div><div class="value">${escapeHtml((nota.hora_reincorporacion || "").slice(0, 5) || "-")}</div></div>
          <div class="detail-field"><div class="label">N.º de nota de reincorporación</div><div class="value">${escapeHtml(nota.numero_nota_reincorporacion || "-")}</div></div>
          <div class="detail-field"><div class="label">Tiempo ausente</div><div class="value">${formatearHorasFalto(nota) || "-"}</div></div>
          <div class="detail-field"><div class="label">Archivo</div><div class="value">${reincArchivo}</div></div>
        </div>
        ${nota.reincorporacion_observacion ? `<p class="ai-box ai-box-warning" style="margin-top:12px">⚕ ${escapeHtml(nota.reincorporacion_observacion)}</p>` : ""}
      ` : `
        <p class="muted small">Aún no ha sido reincorporado.</p>
        ${isAdmin ? `
        <form id="reincForm">
          <div class="grid-2">
            <label>Fecha de reincorporación<input type="date" id="rFecha" required /></label>
            <label>N.º de nota de reincorporación<input type="text" id="rNumero" required /></label>
          </div>
          <label>Hora de reincorporación<input type="time" id="rHora" /></label>
          <label>Observación (opcional — p.ej. descanso médico expedido por Sanidad, no se presentó físicamente)
            <textarea id="rObservacion" rows="2" placeholder="Déjelo en blanco si se reincorporó físicamente sin ninguna circunstancia particular."></textarea>
          </label>
          <label>Archivo de reincorporación<input type="file" id="rArchivo" accept="application/pdf,image/*,.md,.markdown,.txt" /></label>
          <p id="reincAutoStatus" class="muted small hidden"></p>
          <div id="rCotejo"></div>
          <p id="reincError" class="error hidden" role="alert"></p>
          <button type="submit" class="btn-primary">Registrar reincorporación</button>
        </form>` : ""}
      `}
    </div>

    ${codigoEsLeve ? `
    <div class="detail-card" data-paso="acta">
      <h3>Acta de No Descargo</h3>
      <div class="detail-field" style="margin-bottom:14px">
        <div class="label">Fecha de notificación de la Imputación (día de la firma del efectivo)</div>
        <div class="value">
          <form id="notificacionForm" class="inline-edit">
            <input type="date" id="fNotificacion" value="${nota.imputacion_generada_at ? fechaLima(nota.imputacion_generada_at) : ""}" max="${hoyLima()}" required />
            <button type="submit" class="btn-secondary">Guardar</button>
          </form>
          <p id="notificacionMsg" class="error small hidden" role="alert"></p>
        </div>
      </div>
      ${!nota.imputacion_generada_at ? `
        ${imputacionGeneradaSinFecha ? `<p class="ai-box ai-box-warning">✍ Pendiente de firma: la Imputación se generó el <strong>${formatDate(imputacionGeneradaSinFecha)}</strong>. Cuando el efectivo la firme, escriba arriba el día de la firma y pulse «Guardar».</p>` : ""}
        <p class="muted small">La fecha de notificación es el día en que el efectivo firmó la Imputación; desde ahí se cuenta el plazo de descargo.</p>
      ` : nota.fecha_descargo ? `
        <p class="muted small">El investigado sí presentó descargo — no corresponde generar el acta.</p>
        <div class="detail-grid">
          <div class="detail-field"><div class="label">Fecha de descargo</div><div class="value">${formatDate(nota.fecha_descargo)}</div></div>
          <div class="detail-field"><div class="label">N.º de documento</div><div class="value">${escapeHtml(nota.numero_descargo || "-")}</div></div>
          <div class="detail-field"><div class="label">Archivo</div><div class="value">${descargoArchivo}</div></div>
        </div>
        <button type="button" class="btn-danger" id="btnQuitarDescargo" style="margin-top:12px">Quitar descargo</button>
        <p class="muted small">Úselo si se registró por error (p. ej. se subió el archivo de otro efectivo). Se borra la fecha, el N.º, el archivo y el resumen del descargo; el resto del expediente no cambia.</p>
      ` : `
        <p class="muted small">Plazo de descargo vence el ${formatDate(fechaLimite)}.</p>
        ${plazoVencido ? `
          <button type="button" class="btn-ghost" id="btnRevisarActa">🔍 Revisar</button>
          ${puedeActa ? `<button type="button" class="btn-secondary" id="btnDescargarActaDetalle">${svgIco("descargar")}Descargar Acta de No Descargo</button>` : `<p class="muted small">Venció el plazo, pero no se pudo ubicar en Efectivos al oficial o al investigado para generar el acta. Use «Revisar» para ver qué falta.</p>`}
        ` : `<p class="muted small">El plazo aún está vigente, todavía no corresponde generar el acta.</p>`}
        <form id="descargoForm">
          <p class="muted small">Si el investigado sí presenta su descargo, regístrelo aquí para que ya no se genere el acta:</p>
          <div class="grid-2">
            <label>Fecha de descargo<input type="date" id="dFecha" required /></label>
            <label>N.º de documento<input type="text" id="dNumero" /></label>
          </div>
          <label>Archivo del descargo<input type="file" id="dArchivo" /></label>
          <label class="checkbox-row"><input type="checkbox" id="dLeerConIA" checked /> Al registrar, leer el escaneo y preparar el resumen y el análisis con apoyo de IA</label>
          <p id="descargoError" class="error hidden" role="alert"></p>
          <button type="submit" class="btn-secondary">Registrar descargo recibido</button>
        </form>
      `}
    </div>
    ` : ""}

    ${codigoEsLeve && (nota.fecha_descargo || plazoVencido) && !nota.archivo_leve_generada_at ? `
    <div class="detail-card" data-paso="orden">
      <h3>Orden de Sanción</h3>
      ${ordenSinDescargoDesactualizada(nota) ? `<p class="error small" role="alert">La Orden generada el ${formatDate(fechaLima(nota.orden_sancion_generada_at))} dice que el investigado no presentó descargo, pero ahora el descargo está registrado (${formatDate(nota.fecha_descargo)}). Analice el descargo, revise la sanción y vuelva a generar la Orden; la anterior y el Acta de No Descargo ya no valen.</p>` : ""}
      ${puedeSancion ? `
        <form id="sancionForm">
          <div class="label" style="margin-bottom:8px">Sanción a imponer (selección del funcionario)</div>
          ${opcionesSancion.map((o) => {
            const marcado = (o.value === "amonestacion" && nota.sancion_tipo === "amonestacion") ||
              (nota.sancion_tipo === "dias" && String(nota.sancion_dias) === o.value);
            return `<label class="checkbox-row"><input type="radio" name="sancionTercio" value="${o.value}" ${marcado ? "checked" : ""} required /> ${escapeHtml(o.label)}</label>`;
          }).join("")}
          <label>Descargo del investigado (resumen de puntos relevantes y argumentos de defensa${nota.fecha_descargo ? " — puede editar el borrador después de revisar las citas" : ""})
            <textarea id="sSancionDescargo" rows="4" placeholder="${nota.fecha_descargo ? "Escriba un resumen propio o revise el archivo con la IA." : ""}">${escapeHtml(textoInicialSancion(nota, "sancion_descargo_resumen"))}</textarea>
          </label>
          <label>Análisis y evaluación ${nota.fecha_descargo ? "(notas sueltas o texto final)" : "(se completa solo al elegir el tercio; puede editarlo si lo desea)"}
            <textarea id="sSancionAnalisis" rows="6" required placeholder="Anote en sus palabras: qué se acredita, qué alega el investigado, y por qué corresponde el tercio elegido... o escriba el texto final directamente.">${escapeHtml(textoInicialSancion(nota, "sancion_analisis"))}</textarea>
          </label>
          ${nota.fecha_descargo ? `
          <div class="modal-actions" style="justify-content:flex-start; margin-bottom:10px">
            ${nota.archivo_descargo_path ? `<label class="checkbox-row"><input type="checkbox" id="sUsarResumenManual" /> Usar el resumen manual como fuente</label>` : ""}
            <button type="button" class="btn-secondary" id="btnRedactarIA">${svgIco("ia")}Revisar descargo con fuentes</button>
          </div>
          <div id="sancionRevisionIA"></div>
          <label class="checkbox-row"><input type="checkbox" id="sSancionAvisoIA" /> Dejar constancia en la Orden de que el análisis se redactó con apoyo de inteligencia artificial y fue revisado por el funcionario firmante</label>
          <p role="status" id="sancionIAStatus" class="muted small hidden"></p>
          ` : `
          <div class="modal-actions" style="justify-content:flex-start; margin-bottom:6px">
            <button type="button" class="btn-secondary" id="btnTextoEstandarSinDescargo">Poner texto estándar (sin descargo)</button>
          </div>
          <p class="muted small">Sin descargo: elija el tercio arriba y el texto se completa solo; o use el botón para ponerlo/reemplazarlo. Puede editarlo antes de generar.</p>`}
          <p id="sancionError" class="error hidden" role="alert"></p>
          <div class="modal-actions" style="justify-content:flex-start">
            <button type="button" class="btn-ghost" id="btnRevisarOrden">🔍 Revisar antes de generar</button>
            <button type="submit" class="btn-primary">Guardar y descargar Orden de Sanción</button>
          </div>
        </form>
        ${nota.orden_sancion_generada_at ? `<p class="muted small">Generada por última vez el ${formatDate(fechaLima(nota.orden_sancion_generada_at))}.</p>` : ""}
      ` : `<p class="muted small">Todavía no se puede generar la Orden de Sanción. Falta:</p>
        <ul class="muted small">${faltasOrden.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>`}
    </div>
    ` : ""}

    ${codigoEsLeve && nota.fecha_descargo && !nota.orden_sancion_generada_at ? `
    <div class="detail-card">
      <h3>Archivo del Procedimiento (sin sanción)</h3>
      <p class="muted small">Úselo cuando, tras evaluar el descargo, la conducta NO se adecúa a ningún código del Anexo I — cierra el caso sin sanción (Anexo IV de la Resolución IGPNP N° 29-2026-IGPNP/SEC-UNIPLA). Es la alternativa a la Orden de Sanción: solo se puede generar una de las dos.</p>
      ${puedeArchivo ? `
        <form id="archivoLeveForm">
          <p class="muted small">${nota.archivo_leve_resolucion_numero
            ? `N.º de Resolución asignado: <strong>${escapeHtml(nota.archivo_leve_resolucion_numero)}</strong>`
            : "El N.º de Resolución se asigna automáticamente al generar el documento — es correlativo y nunca se repite, sin importar qué oficial lo genere."}</p>
          <label>Motivo del archivo (por qué la conducta no se adecúa a ningún código)
            <textarea id="alMotivo" rows="5" required placeholder="Explique en sus palabras por qué, tras evaluar el descargo y los actuados, la conducta no encaja en ninguna infracción del Anexo I.">${escapeHtml(nota.archivo_leve_motivo || "")}</textarea>
          </label>
          <p id="archivoLeveError" class="error hidden" role="alert"></p>
          <button type="submit" class="btn-primary">Guardar y descargar Archivo del Procedimiento</button>
        </form>
        ${nota.archivo_leve_generada_at ? `<p class="muted small">Generado por última vez el ${formatDate(fechaLima(nota.archivo_leve_generada_at))}.</p>` : ""}
      ` : `<p class="muted small">Para generarlo, verifique que el oficial que constató la falta esté registrado en Efectivos.</p>`}
    </div>
    ` : ""}

    ${(isAdmin || esDuenoDeLaNota) && nota.archivo_leve_generada_at ? `
    <div class="detail-card" data-paso="archivo">
      <h3>Notificación de la Resolución de Archivo</h3>
      ${nota.archivo_leve_notificada_at ? `
        <p class="campo-guardado">✓ Notificada el ${formatDate(fechaLima(nota.archivo_leve_notificada_at))}. El procedimiento queda cerrado sin sanción.</p>
        ${archivoNotifArchivo ? `<div class="detail-field"><div class="label">Cargo de notificación</div><div class="value">${archivoNotifArchivo}</div></div>`
          : `<p class="muted small">Registrada sin cargo adjunto (caso archivado antes de este registro). Si tiene el cargo firmado, puede adjuntarlo abajo.</p>`}
      ` : `
        <p class="muted small">La Resolución de Archivo también se notifica al efectivo con cargo. Cuando la firme, suba el cargo firmado y registre la fecha de la firma. El plazo de 3 días hábiles para apelar corresponde solo a la Orden de Sanción.</p>
      `}
      ${!nota.archivo_leve_notificacion_path ? `
        <form id="archivoNotifForm">
          <label>Cargo de notificación firmado (PDF o foto)
            <input type="file" id="fArchivoNotifArchivo" accept="application/pdf,image/*" required />
          </label>
          <label>Fecha de notificación (día en que el efectivo firmó)
            <input type="date" id="fArchivoNotifFecha" required min="${fechaLima(nota.archivo_leve_generada_at)}" max="${hoyLima()}" value="${nota.archivo_leve_notificada_at ? fechaLima(nota.archivo_leve_notificada_at) : ""}" />
          </label>
          <p id="archivoNotifError" class="error hidden" role="alert"></p>
          <button type="submit" class="btn-primary">${nota.archivo_leve_notificada_at ? "Adjuntar cargo" : "Registrar notificación"}</button>
        </form>
      ` : ""}
    </div>
    ` : ""}

    ${!codigoEsLeve && isAdmin && (nota.codigo_infraccion || "").trim() ? `
    <div class="detail-card" data-paso="informe">
      <h3>Informe Administrativo (infracción ${escapeHtml(severidadInforme)})</h3>
      ${puedeInformeAdmin ? `
        <p class="muted small">El código registrado (${escapeHtml(nota.codigo_infraccion)}) corresponde a una infracción ${escapeHtml(severidadInforme)} — fuera del alcance de esta app, que solo tramita leves hasta la Orden de Sanción. Este informe no sanciona nada aquí: documenta la ausencia y la REMITE al órgano disciplinario competente. Se descarga un <strong>.zip</strong> con el informe y, si están subidos, las Notas Informativas y los Roles de Servicio de cada día del periodo — listo para remitir.</p>
        <form id="informeAdminForm">
          <p class="form-section-title" style="margin-top:0">Firmas — 2 personas: quien da la conformidad, y usted como instructor</p>
          <p class="muted small" style="margin-bottom:6px"><strong>1. Quien firma "ES CONFORME"</strong> (Comisario u otro mando — una sola persona, estos 3 campos son sus datos)</p>
          <div class="grid-2">
            <label>Grado<input type="text" id="iaConformeGrado" placeholder="Ej. MAY. PNP" /></label>
            <label>Nombre<input type="text" id="iaConformeNombre" required placeholder="Ej. VARGAS SOTO, Mario Enrique" /></label>
          </div>
          <label>Cargo<input type="text" id="iaConformeCargo" placeholder="Ej. Jefe de la unidad" /></label>
          <p class="muted small" style="margin-bottom:6px"><strong>2. Instructor</strong> (usted)</p>
          <div class="grid-2">
            <label>Grado<input type="text" id="iaInstructorGrado" value="${escapeHtml(yoMismoInforme?.grado || "")}" /></label>
            <label>Nombre<input type="text" id="iaInstructorNombre" required value="${escapeHtml(yoMismoInforme?.apellidos_nombres || "")}" /></label>
          </div>
          <p id="informeAdminError" class="error hidden" role="alert"></p>
          <button type="submit" class="btn-primary">${svgIco("descargar")}Generar Informe Administrativo (.zip)</button>
        </form>
      ` : `<p class="muted small">Para generar el informe, complete primero la fecha/hora/N.º de nota de la falta (y, si ya se registró la reincorporación, que esté completa). No es obligatorio esperar a la reincorporación: si la ausencia sigue en curso, el informe la documenta "a la fecha de elaboración".</p>`}
    </div>
    ` : ""}

    ${(isAdmin || esDuenoDeLaNota) && nota.orden_sancion_generada_at ? `
    <div class="detail-card" data-paso="cargo">
      <h3>Cargo del expediente firmado</h3>
      ${nota.orden_notificada_at ? `
        <p class="muted small">Registrado el ${formatDate(fechaLima(nota.orden_notificada_at))}.</p>
        <div id="apelacionCaso" class="muted small">Consultando el plazo de apelación…</div>
        ${ordenNotifArchivo ? `<div class="detail-field"><div class="label">Legajo firmado</div><div class="value">${ordenNotifArchivo}</div></div>` : ""}
        ${nota.archivo_descargo_path ? `<div class="detail-field"><div class="label">Descargo firmado (adjunto)</div><div class="value">${descargoArchivo}</div></div>` : ""}
      ` : ordenSinDescargoDesactualizada(nota) ? `
        <p class="muted small">Primero vuelva a generar la Orden de Sanción con el descargo (arriba); después suba aquí el legajo firmado.</p>
      ` : `
        <p class="muted small">Suba el legajo completo firmado en un solo PDF: Imputación, notificación de la imputación, ${nota.fecha_descargo ? "descargo del investigado" : "Acta de No Descargo"}, Orden de Sanción y cargo de notificación firmado. La IA revisa que estén todos antes de guardar.</p>
        ${nota.archivo_descargo_path ? `<p class="campo-guardado">✓ El descargo firmado ya está registrado (${escapeHtml(nota.archivo_descargo_nombre || "archivo")}) y queda adjunto a este expediente — no hace falta volver a subirlo.</p>` : ""}
        <form id="ordenNotifForm">
          <label>Cargo del expediente firmado (un solo PDF con todos los documentos)
            <input type="file" id="fOrdenNotifArchivo" accept="application/pdf,image/*" required />
          </label>
          <div class="modal-actions" style="justify-content:flex-start; margin:8px 0">
            <button type="button" class="btn-secondary" id="btnVerificarNotifIA">${svgIco("ia")}Verificar con IA que esté completo</button>
          </div>
          <p id="ordenNotifIAStatus" class="muted small hidden"></p>
          <label>Fecha de notificación (la completa la IA si la detecta; verifíquela)
            <input type="date" id="fOrdenNotifFecha" required />
          </label>
          <p id="ordenNotifError" class="error hidden" role="alert"></p>
          <button type="submit" class="btn-primary">Registrar</button>
        </form>
      `}
    </div>
    ` : ""}


    ${isAdmin ? `
    <div id="archivoCaso"></div>
    <div class="detail-card" data-paso="expediente">
      <h3>Expediente</h3>
      ${esperaOficio(nota, state.remisiones || []) ? `
        <p class="muted small">${exp?.numero_oficio
          ? `El oficio ${escapeHtml(exp.numero_oficio)} ya tiene número. Cuando esté firmado, adjúntelo en Recepción.`
          : "El expediente firmado ya está subido. Falta el oficio con el que se remite."}</p>
        <button type="button" class="${exp?.numero_oficio ? "btn-secondary" : "btn-primary"}" id="btnGenerarOficioCaso">${exp?.numero_oficio ? "Volver a generar el oficio" : "Generar el oficio de remisión"}</button>
      ` : ""}
      ${esperaHojaDeTramite(nota, state.remisiones || []) ? `
        <p class="muted small">El oficio ya está adjunto. Falta la Hoja de Trámite que DIVOPUS devuelve recepcionada; se adjunta en Recepción.</p>
      ` : ""}
      ${exp ? `
        <div class="detail-grid">
          <div class="detail-field"><div class="label">N.º de oficio</div><div class="value">${escapeHtml(exp.numero_oficio || "-")}</div></div>
          <div class="detail-field"><div class="label">N.º de HT</div><div class="value">${escapeHtml(exp.numero_ht || "-")}</div></div>
          <div class="detail-field"><div class="label">Días de sanción</div><div class="value">${exp.dias_sancion ?? "-"}</div></div>
          <div class="detail-field"><div class="label">Archivo</div><div class="value">${expArchivo}</div></div>
        </div>
      ` : ""}
      <!-- El formulario se muestra también cuando el expediente ya existe: el
           número de oficio y sobre todo el de Hoja de Trámite se generan
           DESPUÉS de subir el expediente firmado (la HT sale del SIGE, no de
           aquí), así que hace falta poder anotarlos más tarde. Por eso tampoco
           son obligatorios. -->
      <details class="reception-documents" ${exp ? "" : "open"}>
        <summary class="btn-secondary">${exp ? "Completar o corregir el expediente" : "Registrar el expediente"}</summary>
        <div class="reception-documents-body">
          ${exp ? `<p class="muted small">Se guarda sobre el expediente que ya existe. Lo que deje en blanco se borra, así que deje escrito lo que quiera conservar. Si adjunta un archivo, reemplaza al anterior.</p>`
                : `<p class="muted small">Sin expediente registrado. El número de oficio y el de Hoja de Trámite pueden anotarse después, cuando se generen.</p>`}
          <form id="expForm">
            <div class="grid-2">
              <label>N.º de oficio<input type="text" id="eOficio" value="${escapeHtml(exp?.numero_oficio || "")}" /></label>
              <label>N.º de HT<input type="text" id="eHt" value="${escapeHtml(exp?.numero_ht || "")}" /></label>
            </div>
            <label>Días de sanción<input type="number" id="eDias" min="0" value="${exp?.dias_sancion ?? ""}" /></label>
            <label>Archivo del expediente<input type="file" id="eArchivo" /></label>
            <p id="eOcrEstado" role="status"></p><div id="eCotejo"></div>
            <p id="expError" class="error hidden" role="alert"></p>
            <button type="submit" class="btn-primary">${exp ? "Guardar cambios" : "Registrar expediente"}</button>
          </form>
        </div>
      </details>
    </div>
    ` : ""}

    ${archivosDelCaso(nota).length ? `
    <div class="detail-card" id="revisionFirmaCard">
      <h3>Revisión antes de firmar</h3>
      <p class="muted small">Compara el nombre, CIP, DNI, código y fecha del hecho del caso con lo que dicen los documentos escaneados (nota, reincorporación, descargo, expediente firmado). Solo marca diferencias: la decisión es suya.</p>
      <div id="revisionFirmaResultado"></div>
      <div class="view-actions">
        <button type="button" id="btnRevisarCoherencia" class="btn-secondary">Revisar documentos</button>
        <button type="button" id="btnRevisarConIA" class="btn-secondary hidden">Leer con IA los que faltan</button>
      </div>
    </div>
    ` : ""}

    ${versionesDocs.length ? `
    <div class="detail-card">
      <h3>Versiones generadas</h3>
      <p class="muted small">Cada vez que se genera un documento queda archivada esta copia exacta, aunque después se regenere con datos distintos.</p>
      <div class="detail-grid">${versionesHtml}</div>
    </div>
    ` : ""}

    ${isAdmin && cerrado ? `
    <div class="detail-card cierre-administrativo-card" data-paso="cierre">
      <div class="detail-card-header"><div><span class="eyebrow">Cierre administrativo</span><h3>Expediente firmado, HT y Oficio</h3></div><span class="reception-status">${escapeHtml(expedienteCerrado ? etiquetaEstadoRecepcion(expedienteCerrado.estado) : "Pendiente de registro")}</span></div>
      ${expedienteCerrado ? `
        <div class="detail-grid">
          <div class="detail-field"><div class="label">Expediente firmado</div><div class="value">${cierreArchivo}</div></div>
          <div class="detail-field"><div class="label">HT</div><div class="value">${cierreHt}</div></div>
          <div class="detail-field"><div class="label">Oficio</div><div class="value">${cierreOficio}</div></div>
          <div class="detail-field"><div class="label">Carpeta de archivo</div><div class="value storage-path">${escapeHtml(expedienteCerrado.carpeta_archivo || "-")}</div></div>
        </div>
        ${expedienteCerrado.observacion ? `<p class="reception-observation"><b>Observación:</b> ${escapeHtml(expedienteCerrado.observacion)}</p>` : ""}
      ` : `<p class="muted small">El expediente está cerrado pero aún no se registró en Recepción. Regístrelo allí para adjuntar el PDF firmado, el HT y el Oficio.</p>`}
      <button type="button" id="btnAbrirRecepcionDesdeNota" class="btn-secondary" style="margin-top:10px">Abrir Recepción</button>
    </div>
    ` : ""}
  `;

  $("notaDetailContent").querySelectorAll("[data-ir-a]").forEach((boton) => {
    boton.classList.toggle("hidden", !buscarDestino($("notaDetailContent"), boton.dataset.irA));
  });
  $("btnDescargarImputacion")?.addEventListener("click", async (e) => {
    await handleDescargarImputacion(nota, e.currentTarget);
    refrescarCaso(nota.id);
  });
  $("btnDescargarActaDetalle")?.addEventListener("click", async (e) => {
    await handleDescargarActaNoDescargo(nota, e.currentTarget);
    refrescarCaso(nota.id);
  });
  $("btnRevisarCoherencia")?.addEventListener("click", () => void revisarAntesDeFirmar(nota, false));
  $("btnRevisarConIA")?.addEventListener("click", () => void revisarAntesDeFirmar(nota, true));
  $("btnAbrirRecepcionDesdeNota")?.addEventListener("click", async () => {
    showView("view-recepcion");
    await loadNotas();
    if (await loadExpedientesRemitidos()) mostrarEnRecepcion(nota);
  });
  $("btnRevisarImputacion")?.addEventListener("click", () => abrirRevision("imputacion", nota));
  $("btnRevisarActa")?.addEventListener("click", async (e) => {
    const boton = e.currentTarget;
    ocuparBoton(boton, true, "Revisando...");
    await testigoDelActa();
    ocuparBoton(boton, false);
    abrirRevision("acta", nota);
  });
  $("btnRevisarOrden")?.addEventListener("click", () => abrirRevision("orden", nota));
  // Registrar la notificación y el descargo lo puede hacer cualquier usuario
  // autenticado (cada oficial notifica en persona y marca su propio caso),
  // no solo admin como el resto de la edición de la nota.
  $("notificacionForm")?.addEventListener("submit", (e) => submitNotificacion(e, nota));
  $("descargoForm")?.addEventListener("submit", (e) => submitDescargo(e, nota));
  $("btnQuitarDescargo")?.addEventListener("click", () => quitarDescargo(nota));
  $("sancionForm")?.addEventListener("submit", (e) => submitSancion(e, nota));
  $("archivoLeveForm")?.addEventListener("submit", (e) => submitArchivoLeve(e, nota));
  $("btnRedactarIA")?.addEventListener("click", () => redactarConIA(nota));
  $("btnVerificarNotifIA")?.addEventListener("click", () => verificarNotificacionOrdenIA(nota));
  $("ordenNotifForm")?.addEventListener("submit", (e) => submitNotificacionOrden(e, nota));
  $("archivoNotifForm")?.addEventListener("submit", (e) => submitNotificacionArchivo(e, nota));
  if (nota.orden_notificada_at) void pintarApelacion(nota);
  $("btnGenerarOficioCaso")?.addEventListener("click", () => abrirOficio(nota));
  if (isAdmin) pintarArchivoDelCaso(nota);

  // Si no hubo descargo, al elegir el tercio se rellena el "Análisis y
  // Evaluación" con el párrafo estándar (venció el plazo...) cerrando según
  // el extremo (mínimo/medio/máximo) elegido. Solo se pisa el campo si sigue
  // vacío o si su contenido fue puesto por este mismo autocompletado (no si
  // el oficial ya escribió algo a mano).
  const analisisEl = $("sSancionAnalisis");
  if (analisisEl && !nota.fecha_descargo) {
    document.querySelectorAll('input[name="sancionTercio"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        const esVacioOAutocompletado = !analisisEl.value.trim() || analisisEl.dataset.autofilled === "true";
        if (esVacioOAutocompletado) {
          analisisEl.value = analisisSinDescargoDefault(nota.codigo_infraccion, radio.value);
          analisisEl.dataset.autofilled = "true";
        }
      });
    });
    // Un input real del usuario (no un .value asignado por JS) sí dispara este
    // evento, así que basta para distinguir "lo escribió el oficial" de
    // "lo puso el autocompletado".
    analisisEl.addEventListener("input", () => {
      analisisEl.dataset.autofilled = "false";
    });
    // Botón para poner/reemplazar con el párrafo estándar de "sin descargo"
    // (útil cuando quedó texto viejo de un descargo que se quitó por error).
    $("btnTextoEstandarSinDescargo")?.addEventListener("click", () => {
      const tercio = document.querySelector('input[name="sancionTercio"]:checked')?.value;
      if (!tercio) { $("sancionError").textContent = "Elija primero el tercio de la sanción."; $("sancionError").classList.remove("hidden"); return; }
      $("sancionError").classList.add("hidden");
      analisisEl.value = analisisSinDescargoDefault(nota.codigo_infraccion, tercio);
      analisisEl.dataset.autofilled = "true";
    });
  }

  // Con descargo: el análisis se redacta DESPUÉS de que el oficial marque la
  // sanción, para que la motive a ella y no a la que hubiera sugerido la IA.
  if (analisisEl && nota.fecha_descargo) {
    document.querySelectorAll('input[name="sancionTercio"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        const opcion = (opcionesTercio(nota.codigo_infraccion) || []).find(o => o.value === radio.value);
        void redactarAnalisisTrasMarcar(nota, opcion);
      });
    });
    analisisEl.addEventListener("input", () => { analisisEl.dataset.autofilled = "false"; });
  }

  activarAutoguardadoSancion(nota);

  if (isAdmin) {
    $("btnEliminarNota")?.addEventListener("click", () => eliminarNota(nota));
    $("investigadoForm")?.addEventListener("submit", (e) => submitInvestigado(e, nota));
    $("notasCasoForm")?.addEventListener("submit", (e) => submitNotasDelCaso(e, nota));
    $("btnQuitarReincorporacion")?.addEventListener("click", () => quitarReincorporacion(nota));
    $("codigoInfraccionForm")?.addEventListener("submit", (e) => submitCodigoInfraccion(e, nota.id));
    // El código sugerido no se guarda solo: lo confirma quien pulsa el botón, y se
    // guarda por el mismo camino que si lo hubiera escrito.
    $("btnUsarCodigoSugerido")?.addEventListener("click", (e) => {
      const codigo = e.currentTarget.dataset.codigo;
      if (!confirm(`¿Registrar el código ${codigo} en este expediente?`)) return;
      $("fCodigoInfraccionEdit").value = codigo;
      $("codigoInfraccionForm").requestSubmit();
    });
    $("puestoRolForm")?.addEventListener("submit", (e) => submitPuestoRol(e, nota.id));
    $("reincForm")?.addEventListener("submit", (e) => submitReincorporacion(e, nota.id));
    $("informeAdminForm")?.addEventListener("submit", (e) => submitInformeAdministrativo(e, nota));
    $("rArchivo")?.addEventListener("change", (e) => cotejarAdjunto(e.target,true));
    $("eArchivo")?.addEventListener("change", e => cotejarAdjunto(e.target,false));
    $("expForm")?.addEventListener("submit", (e) => submitExpediente(e, nota.id));
  }
}

async function submitNotificacion(e, nota) {
  e.preventDefault();
  const notaId = nota.id;
  const msgEl = $("notificacionMsg");
  msgEl.classList.add("hidden");
  const fecha = $("fNotificacion").value;
  if (!fecha) return;
  const motivo = problemaAlCambiar(nota, { imputacion_generada_at: fecha });
  if (motivo) { msgEl.textContent = `${motivo} Corrija la que esté mal.`; msgEl.classList.remove("hidden"); return; }
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  const { error } = await supabase.rpc("registrar_notificacion_imputacion", { p_nota_id: notaId, p_fecha: fecha });
  ocuparBoton(btn, false);
  if (error) { msgEl.textContent = "Error: " + error.message; msgEl.classList.remove("hidden"); return; }
  toast(`Firma registrada el ${formatDate(fecha)}. El plazo para el descargo vence el ${formatDate(fechaLimiteDescargo({ imputacion_generada_at: fecha }))}.`, "ok");
  refrescarCaso(notaId);
}

async function redactarConIA(nota) {
  const btn = $("btnRedactarIA");
  // Encargo dejado al registrar el descargo; si el oficial pulsa el botón él mismo,
  // no hay encargo y todo sigue pidiendo su clic.
  const encargo = encargoTrasDescargo;
  encargoTrasDescargo = null;
  const panel = $("sancionRevisionIA");
  const estado = $("sancionIAStatus");
  const error = $("sancionError");
  const resumen = $("sSancionDescargo");
  const analisis = $("sSancionAnalisis");
  const manual = $("sUsarResumenManual");
  const desdeCampo = !nota.archivo_descargo_path || manual?.checked;
  const resumenInicial = resumen.value;
  panel.replaceChildren();
  btn.disabled = true;
  if (manual) manual.disabled = true;
  estado.classList.remove("hidden");
  error.classList.add("hidden");
  try {
    estado.textContent = "Leyendo la fuente del descargo…";
    const documento = desdeCampo
      ? { textos: [resumen.value], etiqueta: "Resumen del formulario", pdf: false }
      : await leerFuenteDescargo(nota, msg => { estado.textContent = msg; }, panel);
    if (!desdeCampo) guardarTextoEscaneo(nota.id, nota.archivo_descargo_path, "descargo", documento.textos.map((t) => (typeof t === "string" ? t : t?.texto || "")));
    if (desdeCampo && esResumenDescargoInsuficiente(resumen.value)) {
      throw new Error("Escriba primero los argumentos que desea revisar en el campo del resumen.");
    }
    // Los datos de los anexos (DNI, CIP, grupo sanguíneo, sufragio) se quitan
    // antes de que los lea nadie: si no llegan, no pueden acabar en la Orden.
    let datosQuitados = 0;
    const paginas = documento.textos.map((texto, i) => {
      datosQuitados += contarDatosDeAnexos(texto);
      return { tipo: "D", texto: limpiarDatosDeAnexos(texto), pagina: i + 1,
        etiqueta: documento.pdf ? "Descargo, página " + (i + 1) : documento.etiqueta };
    });
    const ilegibles = paginas.filter(p => !p.texto?.trim()).map(p => p.pagina);
    if (ilegibles.length === paginas.length) throw new Error("El archivo carece de texto legible. Revise el original o elija analizar el resumen manual.");
    const directivas = directivasParaIA(state.directivas.length ? state.directivas : await listarDirectivas(supabase));
    const contexto = [{ tipo: "H", etiqueta: "Hecho consignado en el expediente", texto: buildCasoConcreto(nota) },
      ...directivas.map(d => ({ tipo: "N", etiqueta: [d.titulo, d.numero_documento].filter(Boolean).join(" · "), texto: d.contenido }))];
    const consultas = prepararConsultas(paginas, contexto);
    const puntos = [];
    let omitidos = 0;
    for (const [i, consulta] of consultas.entries()) {
      if (!btn.isConnected) return;
      estado.textContent = "Contrastando el descargo con sus fuentes (" + (i + 1) + " de " + consultas.length + ")…";
      const { data, error: fallo } = await supabase.functions.invoke("redactar-analisis", {
        body: { modo: "revision_con_fuentes", fuentes: consulta.fuentes.map(({ id, texto }) => ({ id, texto })) }
      });
      if (fallo) throw new Error(await mensajeErrorFuncion(fallo));
      if (data?.error) throw new Error(data.error);
      const revision = comprobarPuntos(data, consulta.fuentes);
      puntos.push(...revision.puntos);
      omitidos += revision.omitidos;
    }
    if (!puntos.length) throw new Error("No se encontró ningún argumento con una cita localizable. Revise el escrito original y complete el análisis manualmente.");
    // Se guarda para redactar el análisis cuando el oficial marque la sanción,
    // sin tener que releer y cotejar el escaneo otra vez.
    revisionDescargoActual = { notaId: nota.id, puntos, directivas };
    const urlOriginal = documento.pdf
      ? (await supabase.storage.from("notas").createSignedUrl(nota.archivo_descargo_path, 900)).data?.signedUrl : null;
    if (!btn.isConnected) return;
    const avisos = [];
    if (documento.parciales?.length) avisos.push("Falló el OCR en estas páginas. Se usó el texto parcial del PDF: " + documento.parciales.join(", ") + ".");
    if (documento.sinSegunda?.length) avisos.push("Estas páginas se leyeron con un solo lector, sin segunda lectura que las coteje: " + documento.sinSegunda.join(", ") + ". Compruebe cada cita en el documento original.");
    if (ilegibles.length) avisos.push("Páginas sin texto legible: " + ilegibles.join(", ") + ".");
    if (datosQuitados) avisos.push("Se ocultaron " + datosQuitados + " datos de los anexos (DNI, CIP, grupo sanguíneo y similares) para que no puedan entrar en la Orden.");
    if (omitidos) avisos.push("Se omitieron " + omitidos + " elementos cuya cita o fuente no pudo comprobarse.");
    if (consultas.some(c => c.contextoParcial)) avisos.push("El contraste utilizó una selección de fragmentos del expediente y las directivas.");
    if (desdeCampo) avisos.push("La fuente es el resumen del formulario. Contrástelo con el documento firmado.");
    panel.innerHTML = `<h4>Revisión del descargo</h4>
      ${avisos.map(a => `<p class="small">${escapeHtml(a)}</p>`).join("")}
      ${puntos.map(p => `<article class="detail-card">
        <p><b>${escapeHtml(p.fuente.etiqueta)}</b> · «${escapeHtml(p.cita)}»</p>
        <details><summary>Ver cita en contexto</summary><p>${textoConCita(p.fuente.texto, p.cita)}</p></details>
        ${urlOriginal ? `<a href="${escapeHtml(urlOriginal)}#page=${p.fuente.pagina}" target="_blank" rel="noopener">Abrir página ${p.fuente.pagina} del PDF</a>` : ""}
        ${p.contraste ? `<p><b>Fuente para contrastar</b> · ${escapeHtml(p.contraste.etiqueta)} · «${escapeHtml(p.contraste.cita)}»</p>` : ""}
        ${p.pregunta ? `<p><b>Por verificar</b> · ${escapeHtml(p.pregunta)}</p>` : ""}
      </article>`).join("")}
      <button type="button" class="btn-secondary">Usar en mi borrador</button>`;
    estado.textContent = "Compare las citas con el original y revise si falta algún argumento.";
    const aplicar = panel.querySelector("button");
    const incorporar = () => {
      if (manual && manual.checked !== desdeCampo) {
        estado.textContent = "La fuente cambió. Vuelva a analizar el descargo."; return;
      }
      if (desdeCampo && resumen.value !== resumenInicial) {
        estado.textContent = "El resumen usado como fuente cambió. Vuelva a analizarlo."; return;
      }
      // En el encadenado no hay nada que preguntar: el resumen estaba vacío o con la
      // frase de relleno y el análisis en blanco (lo decide lib/encadenado.js). La
      // frase de relleno no es texto del oficial, pero sí cuenta como contenido.
      const automatico = !!encargo?.aplicarSinPreguntar;
      if (!automatico && (resumen.value.trim() || analisis.value.trim()) &&
          !confirm("¿Reemplazar el resumen y el análisis del formulario con este borrador revisado?")) return;
      const borrador = textoDelBorrador(puntos);
      resumen.value = borrador.resumen;
      analisis.value = borrador.analisis;
      // Provisional: lo reemplazará el análisis que motive la sanción marcada.
      analisis.dataset.autofilled = "true";
      guardarBorrador(nota.id, "descargo", resumen.value);
      guardarBorrador(nota.id, "analisis", analisis.value);
      $("sSancionAvisoIA").checked = true;
      aplicar.disabled = true;
      const redactar = document.createElement("button");
      redactar.type = "button";
      redactar.className = "btn-secondary";
      redactar.textContent = "Proponer resumen del descargo";
      redactar.addEventListener("click", () => proponerResumenDelDescargo(nota, puntos, directivas, panel, redactar));
      panel.append(redactar);
      estado.textContent = "Borrador incorporado. Complete su valoración antes de guardar la orden.";
      // Encadenado: el resumen se pide solo. Marcar la sanción y generar la orden
      // siguen siendo del oficial, y el análisis se escribe después de que marque.
      if (encargo?.aplicarSinPreguntar) proponerResumenDelDescargo(nota, puntos, directivas, panel, redactar, true);
    };
    aplicar.addEventListener("click", incorporar);
    if (encargo?.aplicarSinPreguntar) incorporar();
  } catch (err) {
    estado.classList.add("hidden");
    error.textContent = err.message || "No se pudo completar la revisión.";
    error.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    if (manual) manual.disabled = false;
  }
}

// Primer tiempo: con el descargo ya leído y cotejado, se pide el RESUMEN. Nada
// más. El análisis no se escribe todavía porque aún no hay sanción que motivar.
async function proponerResumenDelDescargo(nota, puntos, directivas, panel, boton, automatico = false) {
  const estado = $("sancionIAStatus");
  const opciones = opcionesTercio(nota.codigo_infraccion) || [];
  const analisis = $("sSancionAnalisis");
  const resumen = $("sSancionDescargo");
  const inicial = { analisis: analisis.value, resumen: resumen.value };
  const antecedentes = antecedentesDelInvestigado(nota, state.notas);
  boton.disabled = true;
  estado.textContent = "Preparando el resumen del descargo y la sugerencia de tercio…";
  try {
    const evidencia = textoDelBorrador(puntos);
    const { data, error } = await supabase.functions.invoke("redactar-analisis", {
      body: {
        fase: "resumen",
        investigadoCompleto: nombreInvestigadoVisible(nota, true),
        codigoInfraccion: normalizarCodigoInfraccion(nota.codigo_infraccion),
        infraccionTexto: getInfraccion(nota.codigo_infraccion)?.infraccion || "",
        hechoResumen: buildCasoConcreto(nota), tercios: opciones,
        computoPlazo: textoComputoPlazo(nota),
        descargoNotas: limpiarDatosDeAnexos([...new Set([inicial.resumen, evidencia.resumen].filter(Boolean))].join("\n\n")),
        analisisNotas: [...new Set([evidencia.analisis, inicial.analisis].filter(Boolean))].join("\n\n"),
        directivas, antecedentes
      }
    });
    if (error) throw new Error(await mensajeErrorFuncion(error));
    if (!panel.isConnected || !boton.isConnected) return;
    if (data?.error) throw new Error(data.error);
    if (!data?.descargo_texto?.trim()) throw new Error("No se obtuvo un resumen del descargo.");
    const sugerido = opcionSugerida(opciones, data.tercio_value);
    const seccion = document.createElement("section");
    // El resumen sale de aquí, no del volcado de citas: aquel repetía "El escrito
    // señala «...»" una vez por cita y acababa dentro de la Orden.
    seccion.innerHTML = `<label>Propuesta de resumen del descargo
      <textarea rows="6"></textarea></label>
      <button type="button" class="btn-secondary">Usar este resumen</button>`;
    if (sugerido) mostrarSugerenciaTercio(nota, sugerido, data.tercio_razon, antecedentes);
    const caja = seccion.querySelector("textarea");
    caja.value = data.descargo_texto;
    const usar = seccion.querySelector("button");
    const aplicar = () => {
      if (resumen.value !== inicial.resumen) {
        estado.textContent = "El resumen cambió. Genere uno nuevo para incorporar sus cambios.";
        seccion.remove(); boton.disabled = false; return;
      }
      if (!automatico && !confirm("¿Ha revisado el resumen y desea usarlo en el formulario?")) return;
      resumen.value = caja.value;
      guardarBorrador(nota.id, "descargo", resumen.value);
      usar.disabled = true;
      estado.textContent = sugerenciaTercio?.notaId === nota.id
        ? "Resumen incorporado. Revise la sugerencia de tercio: acéptela o marque otro, y le preparo el análisis que lo motiva."
        : "Resumen incorporado. Marque ahora la sanción que corresponde y le preparo el análisis que la motiva.";
    };
    usar.addEventListener("click", aplicar);
    panel.append(seccion);
    estado.textContent = "Revise el resumen antes de incorporarlo.";
    // Encadenado: el resumen queda puesto para que el oficial lo lea. Marcar la
    // sanción y generar la orden siguen siendo suyos.
    if (automatico) aplicar();
  } catch (err) {
    estado.textContent = "No se pudo preparar el resumen. " + (err.message || "");
    boton.disabled = false;
  }
}

// Sugerencia de tercio de la IA, con su razón. Es solo una propuesta: no marca
// nada por su cuenta. El oficial la acepta con un clic (equivale a marcarla él)
// o elige otro tercio; en ambos casos el análisis se redacta para lo que él
// marque. La razón NO entra en la Orden: es para que decida informado.
let sugerenciaTercio = null;
function mostrarSugerenciaTercio(nota, opcion, razon, antecedentes) {
  const form = $("sancionForm");
  const primerRadio = form?.querySelector('input[name="sancionTercio"]');
  if (!form || !primerRadio) return;
  sugerenciaTercio = { notaId: nota.id, value: opcion.value, label: opcion.label };
  $("sugerenciaTercioIA")?.remove();
  const caja = document.createElement("div");
  caja.id = "sugerenciaTercioIA";
  caja.className = "ai-box";
  const cuantos = antecedentes.length;
  const notaAntecedentes = cuantos
    ? `Antecedentes considerados: ${cuantos} sanción(es) anterior(es) (${antecedentes.map((a) => `${a.codigo_infraccion} del ${formatDate(a.fecha_falta)}`).join("; ")}).`
    : "No se encontraron sanciones anteriores de esta persona.";
  caja.innerHTML = `<p><strong>🤖 Tercio sugerido por la IA:</strong> ${escapeHtml(opcion.label)}</p>
    ${razon?.trim() ? `<p><strong>Razón:</strong> ${escapeHtml(razon.trim())}</p>` : ""}
    <p class="muted small">${escapeHtml(notaAntecedentes)}${state.role === "admin" ? "" : " (Solo se revisan los casos que usted puede ver.)"} Es una sugerencia: la decisión es suya.</p>
    <div class="modal-actions" style="justify-content:flex-start">
      <button type="button" class="btn-primary" id="btnAceptarTercioIA">Aceptar esta sugerencia</button>
      <button type="button" class="btn-ghost" id="btnOtroTercio">Elegir otro tercio</button>
    </div>`;
  primerRadio.closest("label")?.before(caja);
  caja.querySelector("#btnAceptarTercioIA").addEventListener("click", () => {
    const radio = form.querySelector(`input[name="sancionTercio"][value="${CSS.escape(opcion.value)}"]`);
    if (!radio) return;
    radio.checked = true;
    radio.dispatchEvent(new Event("change", { bubbles: true }));
    caja.querySelector("#btnAceptarTercioIA").disabled = true;
  });
  caja.querySelector("#btnOtroTercio").addEventListener("click", () => {
    primerRadio.focus();
    primerRadio.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

// Segundo tiempo: el oficial marcó la sanción y RECIÉN entonces se redacta el
// análisis que la motiva. Así la motivación no puede concluir una sanción
// distinta de la que resuelve la Orden, que es causal de nulidad. La IA no elige
// nada aquí: recibe la sanción ya decidida y la fundamenta.
async function redactarAnalisisTrasMarcar(nota, opcion) {
  const revision = revisionDescargoActual;
  const analisis = $("sSancionAnalisis");
  if (!revision || revision.notaId !== nota.id || !opcion || !analisis) return;
  // Si el oficial escribió su análisis a mano, no se le toca.
  if (analisis.value.trim() && analisis.dataset.autofilled !== "true") return;
  const estado = $("sancionIAStatus");
  const resumen = $("sSancionDescargo");
  const previo = analisis.value;
  estado?.classList.remove("hidden");
  if (estado) estado.textContent = "Redactando el análisis que motiva " + opcion.label + "…";
  try {
    const { data, error } = await supabase.functions.invoke("redactar-analisis", {
      body: {
        fase: "analisis",
        investigadoCompleto: nombreInvestigadoVisible(nota, true),
        codigoInfraccion: normalizarCodigoInfraccion(nota.codigo_infraccion),
        infraccionTexto: getInfraccion(nota.codigo_infraccion)?.infraccion || "",
        hechoResumen: buildCasoConcreto(nota),
        tercios: opcionesTercio(nota.codigo_infraccion) || [],
        sancionDecidida: opcion.fragmento,
        computoPlazo: textoComputoPlazo(nota),
        descargoTexto: limpiarDatosDeAnexos(resumen?.value || ""),
        descargoNotas: limpiarDatosDeAnexos(resumen?.value || ""),
        analisisNotas: previo,
        directivas: revision.directivas, antecedentes: antecedentesDelInvestigado(nota, state.notas)
      }
    });
    if (error) throw new Error(await mensajeErrorFuncion(error));
    if (data?.error) throw new Error(data.error);
    if (!data?.analisis_texto?.trim()) throw new Error("No se obtuvo el análisis.");
    // Si mientras tanto cambió de sanción, manda la última: este texto ya no vale.
    if (document.querySelector('input[name="sancionTercio"]:checked')?.value !== opcion.value) return;
    if (!analisis.isConnected) return;
    // Tarda medio minuto: si entretanto el oficial escribió el suyo, no se le pisa.
    if (analisis.value !== previo) {
      if (estado) estado.textContent = "El análisis de la IA llegó, pero usted ya había escrito el suyo: se deja como está.";
      return;
    }
    analisis.value = analisisConPrincipios(data.analisis_texto, { presentoDescargo: !!nota.fecha_descargo });
    analisis.dataset.autofilled = "true";
    guardarBorrador(nota.id, "analisis", analisis.value);
    const aviso = $("sSancionAvisoIA");
    if (aviso) aviso.checked = true;
    if (estado) estado.textContent = "Análisis redactado para la sanción que marcó. Revíselo y genere la Orden de Sanción.";
  } catch (err) {
    if (estado) estado.textContent = "No se pudo redactar el análisis (" + (err.message || "") + "). Puede escribirlo usted y generar la Orden igual.";
  }
}

function textoConCita(texto, cita) {
  const inicio = texto.indexOf(cita);
  return escapeHtml(texto.slice(0, inicio)) + "<mark>" + escapeHtml(cita) + "</mark>" +
    escapeHtml(texto.slice(inicio + cita.length));
}

// Documentos que el legajo firmado debe contener para darse por completo. El
// descargo suele estar cargado aparte al registrarlo: se marca "yaConsta" para
// que la IA no lo cuente como faltante y quede claro que va adjunto.
function componentesEsperadosExpediente(nota) {
  const comps = [
    { etiqueta: "Inicio de Imputación de Infracción Leve", yaConsta: false },
    { etiqueta: "Notificación de la imputación al investigado", yaConsta: false },
  ];
  if (nota.fecha_descargo) {
    comps.push({ etiqueta: "Descargo firmado del investigado", yaConsta: !!nota.archivo_descargo_path });
  } else {
    comps.push({ etiqueta: "Acta de No Descargo", yaConsta: false });
  }
  comps.push({ etiqueta: "Orden de Sanción", yaConsta: false });
  comps.push({ etiqueta: "Cargo de notificación firmado por el investigado", yaConsta: false });
  return comps;
}

async function verificarNotificacionOrdenIA(nota) {
  const file = $("fOrdenNotifArchivo").files[0];
  const statusEl = $("ordenNotifIAStatus");
  if (!file) { statusEl.textContent = "Seleccione primero el PDF del legajo firmado."; statusEl.classList.remove("hidden"); return; }
  const btn = $("btnVerificarNotifIA");
  btn.disabled = true;
  btn.classList.add("is-busy");
  statusEl.classList.remove("hidden");
  statusEl.textContent = "Leyendo el archivo...";
  // Tarda: mientras tanto se pudo abrir otro caso, y la fecha leída caía en el formulario de ese.
  const vigente = () => statusEl.isConnected && $("fOrdenNotifArchivo")?.files[0] === file;
  try {
    const pdf = esPdf(file);
    if (!pdf && !file.type.startsWith("image/")) throw new Error("el archivo no es un PDF ni una foto");
    const textoDocumento = await (pdf ? extractPdfText : extractImagenTextoConOcr)(file, (msg) => { statusEl.textContent = msg; });
    if (!vigente()) return;

    statusEl.textContent = "Verificando con IA que el expediente esté completo...";
    const sancionImpuesta = nota.sancion_tipo === "amonestacion" ? "amonestación" : `${nota.sancion_dias} días de Sanción Simple`;
    const componentesEsperados = componentesEsperadosExpediente(nota);
    const { data, error } = await supabase.functions.invoke("revisar-documento-ia", {
      body: {
        tipo: "expediente_completo",
        investigadoCompleto: nombreInvestigadoVisible(nota, true),
        codigoInfraccion: normalizarCodigoInfraccion(nota.codigo_infraccion),
        sancionImpuesta,
        componentesEsperados,
        textoDocumento,
      },
    });
    if (error) throw new Error(await mensajeErrorFuncion(error));
    if (data?.error) throw new Error(data.error);
    if (!vigente()) return;
    // La fecha leída solo se pone si el campo está vacío; lo que escribió el oficial, manda.
    const leida = /^\d{4}-\d{2}-\d{2}$/.test(data?.fecha_detectada || "") ? data.fecha_detectada : "";
    const escrita = $("fOrdenNotifFecha").value;
    if (leida && !escrita) $("fOrdenNotifFecha").value = leida;
    const sobreLaFecha = !leida || leida === escrita ? ""
      : escrita ? `<br>En el papel se leyó la fecha ${formatDate(leida)} y usted escribió ${formatDate(escrita)}: compruebe cuál es.`
      : `<br>La fecha se tomó del papel (${formatDate(leida)}): compruébela antes de guardar.`;
    const faltantes = data?.faltantes || [];
    const observaciones = (data?.observaciones || []).join(" · ");
    statusEl.innerHTML = (data?.consistente
      ? `✓ El expediente está completo.${observaciones ? " <span class='muted'>" + escapeHtml(observaciones) + "</span>" : ""}`
      : `⚠ ${faltantes.length ? "Falta(n): <strong>" + faltantes.map(escapeHtml).join(", ") + "</strong>. " : ""}${observaciones ? escapeHtml(observaciones) : "Revise el PDF antes de guardar."}`) + sobreLaFecha;
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudo verificar con IA: " + (err.message || err);
  } finally {
    btn.disabled = false;
    btn.classList.remove("is-busy");
  }
}

async function submitNotificacionOrden(e, nota) {
  e.preventDefault();
  const errEl = $("ordenNotifError");
  errEl.classList.add("hidden");
  const mostrar = (m) => { errEl.textContent = m; errEl.classList.remove("hidden"); };
  const file = $("fOrdenNotifArchivo").files[0];
  const fecha = $("fOrdenNotifFecha").value;
  if (!file || !fecha) return;
  const motivo = problemaAlCambiar(nota, { orden_notificada_at: fecha });
  if (motivo) return mostrar(`${motivo} Corrija la que esté mal.`);
  const generada = fechaLima(nota.orden_sancion_generada_at);
  if (fecha < generada && !confirm(`La fecha de notificación (${formatDate(fecha)}) es anterior al día en que se generó la Orden (${formatDate(generada)}).\n\n¿Es la fecha en que el efectivo firmó?`)) return;
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Registrando...");
  try {
    const path = rutaDeSubida(nota.id, file.name, { prefijo: "expediente_firmado_" });
    const { error: upErr } = await supabase.storage.from("notas").upload(path, file);
    if (upErr) return mostrar("Error al subir archivo: " + upErr.message);

    const { error } = await supabase.rpc("registrar_notificacion_orden", {
      p_nota_id: nota.id,
      p_fecha: fecha,
      p_archivo_path: path,
      p_archivo_nombre: file.name,
    });
    if (error) {
      void supabase.storage.from("notas").remove([path]).catch(() => {});
      return mostrar("Error: " + error.message);
    }
    toast("Expediente firmado registrado.", "ok");
    refrescarCaso(nota.id);
  } finally {
    ocuparBoton(btn, false);
  }
}

async function submitNotificacionArchivo(e, nota) {
  e.preventDefault();
  const errEl = $("archivoNotifError");
  errEl.classList.add("hidden");
  const mostrar = (m) => { errEl.textContent = m; errEl.classList.remove("hidden"); };
  const file = $("fArchivoNotifArchivo").files[0];
  const fecha = $("fArchivoNotifFecha").value;
  if (!file || !fecha) return;
  if (fecha > hoyLima()) return mostrar("La fecha de notificación no puede ser posterior a hoy.");
  if (fecha < fechaLima(nota.archivo_leve_generada_at)) return mostrar("La fecha de notificación no puede ser anterior a la Resolución de Archivo.");
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Registrando...");
  try {
    const path = rutaDeSubida(nota.id, file.name, { prefijo: "cargo_archivo_" });
    const { error: upErr } = await supabase.storage.from("notas").upload(path, file);
    if (upErr) return mostrar("Error al subir el archivo: " + upErr.message);
    const { error } = await supabase.rpc("registrar_notificacion_archivo", {
      p_nota_id: nota.id, p_fecha: fecha, p_archivo_path: path, p_archivo_nombre: file.name,
    });
    if (error) {
      await supabase.storage.from("notas").remove([path]);
      return mostrar(/registrar_notificacion_archivo|schema cache|does not exist/i.test(error.message)
        ? "Falta aplicar en la base de datos el cambio de la notificación del archivo. Avise al administrador."
        : "Error: " + error.message);
    }
    toast("Notificación de la Resolución de Archivo registrada.", "ok");
    refrescarCaso(nota.id, { autoIA: false });
  } finally {
    ocuparBoton(btn, false);
  }
}

// Plazo para apelar la Orden (3 días hábiles) y registro de la apelación, que
// se presenta ante el superior. La tabla y el RPC ya existen y exigen haber
// entrado con token (verificación en dos pasos); sin él no se puede saber si
// hay apelación, así que no se afirma que la sanción esté firme.
async function pintarApelacion(nota) {
  const caja = $("apelacionCaso");
  if (!caja) return;
  let apelacion = null;
  let consultada = false;
  try {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal2") {
      const { data, error } = await supabase.from("apelaciones_expediente").select("*").eq("nota_id", nota.id).maybeSingle();
      if (!error) { apelacion = data; consultada = true; }
    }
  } catch (err) { console.error(err); }
  if ($("apelacionCaso") !== caja || state.currentNotaId !== nota.id) return;
  const est = estadoApelacion(nota, { apelacion });
  if (!est) { caja.textContent = ""; return; }
  const notificada = formatDate(fechaLima(nota.orden_notificada_at));
  const plazo = `Plazo para apelar: 3 días hábiles desde la notificación (${notificada}); vence el <strong>${formatDate(est.limite)}</strong>. La apelación se presenta ante el superior.`;
  const formulario = (titulo, aviso) => `
    <details class="reception-documents"${est.estado === "vigente" ? " open" : ""}>
      <summary class="btn-secondary">${titulo}</summary>
      <form id="apelacionForm" class="reception-documents-body">
        ${aviso ? `<p class="error small">${aviso}</p>` : ""}
        <label>Escrito de apelación con el cargo de presentación ante el superior (PDF)
          <input type="file" id="fApelacionArchivo" accept="application/pdf" required />
        </label>
        <p id="apelacionError" class="error hidden" role="alert"></p>
        <button type="submit" class="btn-primary">Registrar apelación</button>
      </form>
    </details>`;
  let html = `<h4>Apelación de la Orden de Sanción</h4><p class="muted small">${plazo}</p>`;
  if (apelacion) {
    const enlace = fileLinkHtml("apelaciones-expediente", apelacion.archivo_path, apelacion.archivo_nombre);
    html += `<p class="campo-guardado">✓ Apelación registrada el ${formatDate(fechaLima(apelacion.presentada_at))}, presentada ante el superior.</p>
      <div class="detail-field"><div class="label">Escrito de apelación</div><div class="value">${enlace}</div></div>
      ${est.fueraDePlazo ? `<p class="muted small">Se registró después del vencimiento del plazo: su admisibilidad la decide el superior.</p>` : ""}`;
  } else if (!consultada) {
    html += `<p class="muted small">${est.estado === "vigente" ? "⏳ El plazo está vigente." : "El plazo ya venció."} Para ver o registrar una apelación, entre con su token (verificación en dos pasos).</p>`;
  } else if (est.estado === "vigente") {
    html += `<p class="muted small">⏳ Plazo vigente. Si el efectivo apela, registre aquí su escrito.</p>` + formulario("Registrar apelación");
  } else {
    html += `<p class="campo-guardado">🔒 Sanción firme: el plazo venció el ${formatDate(est.limite)} sin apelación registrada.</p>`
      + formulario("¿Se presentó una apelación? Regístrela", "El plazo ya venció: la apelación se registra igual y su admisibilidad la decide el superior.");
  }
  caja.className = "";
  caja.innerHTML = html;
  $("apelacionForm")?.addEventListener("submit", (e) => submitApelacion(e, nota));
}

async function submitApelacion(e, nota) {
  e.preventDefault();
  const errEl = $("apelacionError");
  errEl.classList.add("hidden");
  const mostrar = (m) => { errEl.textContent = m; errEl.classList.remove("hidden"); };
  const file = $("fApelacionArchivo").files[0];
  if (!file) return;
  if (!esPdf(file)) return mostrar("Adjunte el escrito en PDF.");
  const uid = state.session?.user?.id;
  if (!uid) return mostrar("Vuelva a iniciar sesión.");
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Registrando...");
  try {
    const path = `${uid}/${nota.id}/apelacion_${Date.now()}.pdf`;
    const { error: upErr } = await supabase.storage.from("apelaciones-expediente").upload(path, file, { contentType: "application/pdf" });
    if (upErr) return mostrar("No se pudo subir el escrito: " + upErr.message);
    const { error } = await supabase.rpc("presentar_apelacion_expediente", {
      p_nota_id: nota.id, p_fecha_notificacion: fechaLima(nota.orden_notificada_at),
      p_archivo_path: path, p_archivo_nombre: file.name,
    });
    if (error) return mostrar("Error: " + error.message);
    toast("Apelación registrada.", "ok");
    await pintarApelacion(nota);
  } finally {
    ocuparBoton(btn, false);
  }
}

const AVISO_APOYO_IA = "El presente análisis fue redactado con apoyo de una herramienta de inteligencia artificial y revisado por el funcionario firmante.";

async function submitSancion(e, nota) {
  e.preventDefault();
  const errEl = $("sancionError");
  errEl.classList.add("hidden");
  const tercioValue = document.querySelector('input[name="sancionTercio"]:checked')?.value;
  let analisisTexto = $("sSancionAnalisis").value.trim();
  const descargoTexto = $("sSancionDescargo").value.trim();

  const fechaMal = motivoParaNoGenerar(nota);
  if (fechaMal) { errEl.textContent = fechaMal; errEl.classList.remove("hidden"); return; }
  if (!tercioValue) { errEl.textContent = "Seleccione la sanción a imponer."; errEl.classList.remove("hidden"); return; }
  if (!analisisTexto) { errEl.textContent = "Escriba el Análisis y Evaluación."; errEl.classList.remove("hidden"); return; }
  if (nota.fecha_descargo && esResumenDescargoInsuficiente(descargoTexto)) {
    errEl.textContent = "Falta el resumen del descargo. Use «Revisar descargo con fuentes» o escriba usted, en ese mismo campo, los puntos relevantes y argumentos de defensa antes de generar la orden.";
    errEl.classList.remove("hidden");
    return;
  }
  // El texto "no presentó descargo" contradice el descargo registrado.
  if (nota.fecha_descargo && ordenSinDescargoDesactualizada({ ...nota, orden_sancion_generada_at: true, sancion_descargo_resumen: descargoTexto, sancion_analisis: analisisTexto })) {
    errEl.textContent = "El texto dice que el investigado no presentó descargo, pero sí lo presentó. Use «Revisar descargo con fuentes» o escriba usted la evaluación del descargo.";
    errEl.classList.remove("hidden");
    return;
  }

  // La motivación y la decisión tienen que nombrar la misma sanción. El texto lo
  // redacta la IA y la sanción la marca el oficial, así que pueden separarse sin
  // que nadie lo note: una Orden que concluye una cosa y resuelve otra es
  // impugnable. Avisa y deja seguir, porque la decisión es del oficial.
  const opcionElegida = (opcionesTercio(nota.codigo_infraccion) || []).find(o => o.value === tercioValue);
  const coherencia = revisarCoherencia(analisisTexto, opcionElegida);
  if (!coherencia.coherente &&
      !confirm(coherencia.aviso + "\n\n¿Desea generar la orden de todas formas?")) return;

  // Transparencia hacia el investigado (art. 25.3 del Reglamento de la Ley 31814).
  if ($("sSancionAvisoIA")?.checked && !analisisTexto.includes(AVISO_APOYO_IA)) {
    analisisTexto = `${analisisTexto}

${AVISO_APOYO_IA}`;
  }

  const submitBtn = e.target.querySelector("button[type=submit]");
  const textoOriginal = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.classList.add("is-busy");
  submitBtn.textContent = "Generando...";
  try {
    const blob = await renderizarOrdenSancionDocx(nota, state.efectivos, { tercioValue, analisisTexto, descargoTexto });
    const nombreArchivo = nombreArchivoDocumento("ORDEN DE SANCION", nota);
    saveAs(blob, nombreArchivo);
    const copia = registrarVersionDocumento(nota.id, "orden_sancion", blob, nombreArchivo);
    const tipo = tercioValue === "amonestacion" ? "amonestacion" : "dias";
    const dias = tercioValue === "amonestacion" ? null : Number(tercioValue);
    const { error } = await supabase.rpc("registrar_sancion", {
      p_nota_id: nota.id,
      p_tipo: tipo,
      p_dias: dias,
      p_analisis: analisisTexto,
      p_descargo_resumen: descargoTexto,
    });
    if (error) { errEl.textContent = "Se generó el documento, pero no se pudo guardar la decisión: " + error.message; errEl.classList.remove("hidden"); return; }
    limpiarBorradoresNota(nota.id);
    void enviarAlertaSancionPendiente(nota.id);
    await copia; // para que el caso ya se dibuje con esta versión en la lista
    toast("Orden de Sanción generada. Cuando el efectivo la firme, suba aquí el expediente firmado.", "ok");
    refrescarCaso(nota.id);
  } catch (err) {
    console.error(err);
    errEl.textContent = err.message || "No se pudo generar la Orden de Sanción.";
    errEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.classList.remove("is-busy");
    submitBtn.textContent = textoOriginal;
  }
}

// Contraparte de submitSancion: cierra el caso SIN sanción (Anexo IV) en vez
// de con ella. Mutuamente excluyente con la Orden -- ver el guard en el HTML
// de la tarjeta ("!nota.orden_sancion_generada_at").
async function submitArchivoLeve(e, nota) {
  e.preventDefault();
  const errEl = $("archivoLeveError");
  errEl.classList.add("hidden");
  const motivoTexto = $("alMotivo").value.trim();

  const fechaMal = motivoParaNoGenerar(nota);
  if (fechaMal) { errEl.textContent = fechaMal; errEl.classList.remove("hidden"); return; }
  if (!motivoTexto) { errEl.textContent = "Escriba el motivo del archivo."; errEl.classList.remove("hidden"); return; }

  const submitBtn = e.target.querySelector("button[type=submit]");
  const textoOriginal = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.classList.add("is-busy");
  submitBtn.textContent = "Generando...";
  try {
    // Se reserva primero (idempotente: si esta nota ya tiene un número
    // asignado -por ejemplo, de un intento anterior sin terminar- devuelve
    // el mismo en vez de consumir uno nuevo) para poder usarlo al renderizar.
    const { data: resolucionNumero, error: errNumero } = await supabase.rpc("reservar_resolucion_archivo_leve", {
      p_nota_id: nota.id,
    });
    if (errNumero) { errEl.textContent = "No se pudo asignar el N.º de Resolución: " + errNumero.message; errEl.classList.remove("hidden"); return; }
    const blob = await renderizarArchivoLeveDocx(nota, state.efectivos, { motivoTexto, resolucionNumero });
    const nombreArchivo = nombreArchivoDocumento("ARCHIVO DEL PROCEDIMIENTO", nota);
    saveAs(blob, nombreArchivo);
    const copia = registrarVersionDocumento(nota.id, "archivo_leve", blob, nombreArchivo);
    const { error } = await supabase.rpc("registrar_archivo_leve", {
      p_nota_id: nota.id,
      p_motivo: motivoTexto,
    });
    if (error) { errEl.textContent = "Se generó el documento, pero no se pudo guardar la decisión: " + error.message; errEl.classList.remove("hidden"); return; }
    limpiarBorradoresNota(nota.id);
    await copia;
    toast(`Resolución de Archivo ${resolucionNumero} generada. Entréguela con cargo y registre la fecha de la firma.`, "ok");
    refrescarCaso(nota.id);
  } catch (err) {
    console.error(err);
    errEl.textContent = err.message || "No se pudo generar el Archivo del Procedimiento.";
    errEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.classList.remove("is-busy");
    submitBtn.textContent = textoOriginal;
  }
}

// Descarga el Informe Administrativo (infracción GRAVE G39 o MUY GRAVE MG32) — solo
// genera y descarga el .docx, sin guardar nada en la nota: es un documento de
// referencia hacia otra instancia, no cambia el estado del trámite leve.
// Descarga un archivo del bucket "notas" como Blob; null si no hay path o si
// falla (un anexo faltante no debe tumbar el paquete completo — se arma con
// lo que sí se pudo conseguir y se avisa cuáles faltaron).
async function descargarArchivoStorage(path) {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("notas").download(path);
  if (error || !data) return null;
  return data;
}

// Arma el ZIP completo del Informe Administrativo: el .docx recién generado
// + todas las Notas Informativas de la ausencia (falta original, cada
// "Continúan faltos" que tenga archivo, y la de reincorporación) + los Roles
// de Servicio guardados de cada día del periodo — listo para remitir al
// órgano disciplinario sin tener que ir a buscar cada PDF por separado.
async function generarPaqueteInformeZip(nota, firmantes) {
  const informeBlob = await renderizarInformeAdministrativoDocx(nota, state.efectivos, state.rolesServicio, firmantes);

  const pedidos = [];
  const agregar = (path, nombreSugerido, carpeta) => {
    if (path) pedidos.push({ path, nombreSugerido, carpeta });
  };

  // El nombre del anexo SIEMPRE empieza con categoría+fecha, nunca solo el
  // nombre original del archivo: varios documentos de un mismo caso (falta,
  // reincorporación, roles de servicio de días distintos) suelen venir del
  // mismo lote escaneado con el mismo nombre genérico (ej. "DIVCOP 1.pdf"),
  // y con solo ese nombre dos anexos distintos terminan pisándose entre sí
  // dentro del .zip (el segundo sobrescribe al primero, silenciosamente).
  agregar(nota.archivo_nota_path, `Falta ${nota.fecha_falta} - ${nota.archivo_nota_nombre || "nota.pdf"}`, "Notas Informativas");
  for (const s of entradasSeguimiento(nota)) {
    agregar(s.archivo_path, `Continua falto ${s.fecha} - ${s.archivo_nombre || "nota.pdf"}`, "Notas Informativas");
  }
  agregar(nota.archivo_reincorporacion_path, `Reincorporacion ${nota.fecha_reincorporacion} - ${nota.archivo_reincorporacion_nombre || "nota.pdf"}`, "Notas Informativas");

  // Sin reincorporación todavía, se cierra el rango con hoy (igual que hace
  // construirDatosInformeAdministrativo) para no dejar de adjuntar los roles
  // de servicio ya guardados de los días transcurridos.
  const fechaCierreZip = nota.fecha_reincorporacion || hoyLima();
  const sinRol = [];
  for (const fecha of diasDeAusencia(nota.fecha_falta, fechaCierreZip)) {
    const rol = rolParaFecha(state.rolesServicio, fecha);
    if (rol) agregar(rol.archivo_path, `Rol ${fecha} - ${rol.archivo_nombre || "rol.pdf"}`, "Roles de Servicio");
    else sinRol.push(formatDate(fecha));
  }

  const descargados = await Promise.all(pedidos.map(async (p) => ({ ...p, blob: await descargarArchivoStorage(p.path) })));
  const anexos = descargados.filter((p) => p.blob).map((p) => ({ nombre: `${p.carpeta}/${p.nombreSugerido}`, blob: p.blob }));
  const faltantes = descargados.filter((p) => !p.blob).map((p) => p.nombreSugerido);

  // renderizarInformeAdministrativoDocx ya cargó PizZip/Docxtemplater; este
  // segundo llamado a cargarDocxDeps() reusa esa misma carga en caché, no
  // vuelve a pedirla por red.
  const { PizZip } = await cargarDocxDeps();
  const zip = new PizZip();
  const nombreBase = `${(nota.grado || "").trim()} ${nombreCompletoVisible(nota.apellidos, nota.nombres)}`.replace(/\s+/g, " ").trim();
  // PizZip no acepta un Blob directo (lanza "Unsupported data given") — hay
  // que pasarle el ArrayBuffer ya leído.
  zip.file(`INFORME ADMINISTRATIVO - ${nombreBase}.docx`, await informeBlob.arrayBuffer());
  for (const a of anexos) zip.file(a.nombre, await a.blob.arrayBuffer());
  const zipBlob = zip.generate({ type: "blob", mimeType: "application/zip" });
  saveAs(zipBlob, `Informe ${nombreBase} - ${(nota.codigo_infraccion || "").trim()}.zip`.replace(/\s+/g, " ").trim());

  return { anexosIncluidos: anexos.length, faltantes, sinRol };
}

async function submitInformeAdministrativo(e, nota) {
  e.preventDefault();
  const errEl = $("informeAdminError");
  errEl.classList.add("hidden");
  const firmantes = {
    conforme: {
      grado: $("iaConformeGrado").value.trim(),
      nombre: $("iaConformeNombre").value.trim(),
      cargo: $("iaConformeCargo").value.trim(),
    },
    instructor: {
      grado: $("iaInstructorGrado").value.trim(),
      nombre: $("iaInstructorNombre").value.trim(),
    },
  };
  const submitBtn = e.target.querySelector("button[type=submit]");
  ocuparBoton(submitBtn, true, "Generando...");
  try {
    const { anexosIncluidos, faltantes, sinRol } = await generarPaqueteInformeZip(nota, firmantes);
    const pendientes = [
      faltantes.length ? `No se pudo incluir: ${faltantes.join(", ")} (verifique que el archivo se haya subido).` : "",
      sinRol.length ? `No hay rol de servicio guardado del ${sinRol.join(", ")}: súbalo en la pestaña Roles y vuelva a generar el informe.` : "",
    ].filter(Boolean);
    toast(`ZIP generado con el informe y ${anexosIncluidos} anexo(s). ${pendientes.join(" ")}`.trim(), pendientes.length ? "info" : "ok");
  } catch (err) {
    console.error(err);
    errEl.textContent = "Error: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally {
    ocuparBoton(submitBtn, false);
  }
}

// Encargo que submitDescargo deja a redactarConIA cuando el oficial registra el
// descargo con la casilla marcada. Se consume una sola vez.
let encargoTrasDescargo = null;
// La revisión con fuentes del descargo que está abierto, para redactar el
// análisis en cuanto el oficial marque la sanción.
let revisionDescargoActual = null;

async function submitDescargo(e, nota) {
  e.preventDefault();
  const notaId = nota.id;
  const errEl = $("descargoError");
  errEl.classList.add("hidden");
  const fecha = $("dFecha").value;
  const numero = $("dNumero").value.trim();
  const file = $("dArchivo").files[0];
  const mostrar = (m) => { errEl.textContent = m; errEl.classList.remove("hidden"); };
  const motivo = problemaAlCambiar(nota, { fecha_descargo: fecha });
  if (motivo) return mostrar(`${motivo} Corrija la que esté mal.`);
  const leerConIA = $("dLeerConIA")?.checked !== false;
  // Un segundo toque mientras sube el escaneo repetía la subida entera: el
  // expediente se quedaba con la última copia y la otra sobraba en el depósito.
  const submitBtn = e.target.querySelector("button[type=submit]");
  ocuparBoton(submitBtn, true, "Registrando...");
  try {
    let archivo_descargo_path = null;
    let archivo_descargo_nombre = null;
    if (file) {
      const path = rutaDeSubida(notaId, file.name, { prefijo: "descargo_" });
      const { error: upErr } = await supabase.storage.from("notas").upload(path, file);
      if (upErr) return mostrar("Error al subir archivo: " + upErr.message);
      archivo_descargo_path = path;
      archivo_descargo_nombre = file.name;
    }

    const { error } = await supabase.rpc("registrar_descargo", {
      p_nota_id: notaId,
      p_fecha: fecha,
      p_numero: numero,
      p_archivo_path: archivo_descargo_path,
      p_archivo_nombre: archivo_descargo_nombre,
    });

    if (error) {
      if (archivo_descargo_path) void supabase.storage.from("notas").remove([archivo_descargo_path]).catch(() => {});
      return mostrar("Error: " + error.message);
    }
    // Si desmarcó la casilla de IA, tampoco se lanza sola al volver a abrir el caso.
    try {
      if (leerConIA) localStorage.removeItem(claveSinIADescargo(notaId));
      else localStorage.setItem(claveSinIADescargo(notaId), "1");
    } catch (_) { /* sin almacenamiento */ }
    iaDescargoIntentada.add(notaId);
    await openNotaDetail(notaId, { autoIA: false });
    // Lo que antes había que pedir a mano, botón por botón: leer el escaneo,
    // cotejarlo y armar el borrador. Ahora lo pide el mismo clic de registrar.
    const paso = pasoTrasDescargo({
      pedido: leerConIA,
      archivo: !!archivo_descargo_path,
      resumen: $("sSancionDescargo")?.value || "",
      analisis: $("sSancionAnalisis")?.value || "",
    });
    const btnIA = $("btnRedactarIA");
    if (paso.leer && btnIA) { encargoTrasDescargo = paso; btnIA.click(); }
  } finally {
    ocuparBoton(submitBtn, false);
  }
}

// Deshace un descargo registrado por error (archivo de otro efectivo, fecha
// equivocada, etc.). Borra fecha, N.º, archivo y el resumen del descargo;
// no toca la sanción ni las versiones ya generadas.
async function quitarDescargo(nota) {
  if (!confirm(`¿Quitar el descargo registrado de ${nombreInvestigadoVisible(nota)}?\n\nSe borrará la fecha, el N.º, el archivo y el resumen del descargo de este expediente. El resto no cambia.`)) return;
  const btn = $("btnQuitarDescargo");
  ocuparBoton(btn, true, "Quitando...");
  const rutaArchivo = nota.archivo_descargo_path;
  const { error } = await supabase.rpc("quitar_descargo", { p_nota_id: nota.id });
  if (error) {
    ocuparBoton(btn, false);
    toast("No se pudo quitar el descargo: " + error.message);
    return;
  }
  // Mejor esfuerzo: borrar también el archivo del bucket (si la RLS lo permite).
  if (rutaArchivo) { try { await supabase.storage.from("notas").remove([rutaArchivo]); } catch (_) {} }
  // Tampoco debe quedar el borrador de este equipo: era el resumen del descargo equivocado.
  limpiarBorradoresNota(nota.id);
  iaDescargoIntentada.delete(nota.id);
  toast("Descargo quitado.", "ok");
  refrescarCaso(nota.id);
}

// «l 21», «L-21» y «L21» son el mismo código: se guarda siempre igual. null si no se reconoce
// y la persona prefiere corregirlo.
function codigoParaGuardar(escrito) {
  const codigo = escrito.toUpperCase().replace(/[\s.-]+/g, "");
  const conocido = !codigo || getInfraccion(codigo) || INFRACCIONES_GRAVES[codigo];
  return conocido || confirm(`El código «${codigo}» no está entre los que maneja esta aplicación. Con él no se podrá generar ningún documento.\n\n¿Guardarlo de todas formas?`) ? codigo : null;
}

async function submitCodigoInfraccion(e, notaId) {
  e.preventDefault();
  const msgEl = $("codigoInfraccionMsg");
  msgEl.classList.add("hidden");
  const codigo_infraccion = codigoParaGuardar($("fCodigoInfraccionEdit").value);
  if (codigo_infraccion === null) return;
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  const { error } = await supabase.from("notas_informativas").update({ codigo_infraccion }).eq("id", notaId);
  ocuparBoton(btn, false);
  if (error) { msgEl.textContent = "Error: " + error.message; msgEl.classList.remove("hidden"); return; }
  toast("Código guardado.", "ok");
  refrescarCaso(notaId);
}

async function submitPuestoRol(e, notaId) {
  e.preventDefault();
  const msgEl = $("puestoRolMsg");
  msgEl.classList.add("hidden");
  const puesto_rol = $("fPuestoRolEdit").value.trim() || null;
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  const { error } = await supabase.from("notas_informativas").update({ puesto_rol }).eq("id", notaId);
  ocuparBoton(btn, false);
  if (error) { msgEl.textContent = "Error: " + error.message; msgEl.classList.remove("hidden"); return; }
  toast("Puesto guardado.", "ok");
  refrescarCaso(notaId);
}

const avisoDocumentosViejos = (nota) => (nota.documentos?.length
  ? "\n\nYa hay documentos generados con los datos anteriores: después de corregir, vuelva a generarlos." : "");

// Lo que se leyó mal de una nota (o de su PDF) y el archivo que quedó sin subir. Antes no
// había cómo corregirlo: tocaba borrar el caso y registrarlo otra vez.
async function submitNotasDelCaso(e, nota) {
  e.preventDefault();
  const errEl = $("notasCasoError");
  errEl.classList.add("hidden");
  const mostrar = (m) => { errEl.textContent = m; errEl.classList.remove("hidden"); };
  const reincorporacion = nota.fecha_reincorporacion
    ? { fecha: $("ncReincFecha").value, hora: $("ncReincHora").value, numero: $("ncReincNumero").value.trim() } : null;
  const { cambios, frases } = cambiosDeLasNotas(nota, {
    fecha_falta: $("ncFecha").value, hora_falta: $("ncHora").value, numero_nota_falta: $("ncNumero").value.trim(),
    ...(reincorporacion && {
      fecha_reincorporacion: reincorporacion.fecha, hora_reincorporacion: reincorporacion.hora, numero_nota_reincorporacion: reincorporacion.numero,
    }),
  });
  const adjuntos = [
    { nombre: "Archivo de la nota de falta", file: $("ncArchivo").files[0], columna: "archivo_nota" },
    { nombre: "Archivo de la reincorporación", file: $("ncReincArchivo")?.files[0], columna: "archivo_reincorporacion" },
  ].filter((a) => a.file);
  if (!frases.length && !adjuntos.length) return mostrar("No ha cambiado ningún dato.");
  if (frases.length) {
    const motivo = problemaAlCambiar(nota, cambios)
      || (reincorporacion ? errorReincorporacion({ ...nota, ...cambios }, reincorporacion, state.notas) : "");
    if (motivo) return mostrar(motivo);
  }
  const lista = [...frases, ...adjuntos.map((a) => `${a.nombre}: ${a.file.name}`)].map((f) => `• ${f}`).join("\n");
  if (!confirm(`Se guardará en el caso de ${nombreInvestigadoVisible(nota, true)}:\n\n${lista}${frases.length ? avisoDocumentosViejos(nota) : ""}\n\n¿Guardar?`)) return;

  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  try {
    for (const { file, columna } of adjuntos) {
      const path = rutaDeSubida(nota.id, file.name, { prefijo: `${columna}_` });
      const { error: upErr } = await supabase.storage.from("notas").upload(path, file);
      if (upErr) return mostrar(`No se pudo subir «${file.name}»: ${upErr.message}`);
      Object.assign(cambios, { [`${columna}_path`]: path, [`${columna}_nombre`]: file.name });
    }
    const { error } = await supabase.from("notas_informativas").update(cambios).eq("id", nota.id);
    if (error) return mostrar("Error: " + error.message);
    toast("Caso corregido.", "ok");
    refrescarCaso(nota.id);
  } finally {
    ocuparBoton(btn, false);
  }
}

// Para la reincorporación que era de otra persona o de otra falta. Su PDF no se borra del
// almacén: el de una nota grupal lo comparten varios casos.
async function quitarReincorporacion(nota) {
  if (!confirm(`¿Quitar la reincorporación registrada de ${nombreInvestigadoVisible(nota, true)}?\n\nSe borrarán su fecha, hora, N.º de nota, observación y archivo adjunto de este expediente, para registrar la que corresponde. El resto no cambia.${avisoDocumentosViejos(nota)}`)) return;
  const btn = $("btnQuitarReincorporacion");
  ocuparBoton(btn, true, "Quitando...");
  const { error } = await supabase.from("notas_informativas").update({
    fecha_reincorporacion: null, hora_reincorporacion: null, numero_nota_reincorporacion: null, reincorporacion_observacion: null,
    archivo_reincorporacion_path: null, archivo_reincorporacion_nombre: null,
  }).eq("id", nota.id);
  ocuparBoton(btn, false);
  if (error) { toast("No se pudo quitar la reincorporación: " + error.message); return; }
  toast("Reincorporación quitada. Registre ahora la que corresponde.", "ok");
  refrescarCaso(nota.id);
}

async function submitInvestigado(e, nota) {
  e.preventDefault();
  const msgEl = $("investigadoMsg");
  msgEl.classList.add("hidden");
  const cambios = datosDelPadron($("fInvestigadoCip").value, state.efectivos);
  if (!cambios) {
    msgEl.textContent = "Ese CIP no está en Efectivos. Agréguelo primero en la pestaña Efectivos o revise el número.";
    msgEl.classList.remove("hidden");
    return;
  }
  if (!confirm(`El caso quedará a nombre de ${cambios.apellidos}, ${cambios.nombres} (CIP ${cambios.investigado_cip}).\n\nAhora está a nombre de ${nota.apellidos || ""}, ${nota.nombres || ""} (CIP ${nota.investigado_cip || "sin registrar"}).${avisoDocumentosViejos(nota)}\n\n¿Guardar?`)) return;
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  const { error } = await supabase.from("notas_informativas").update(cambios).eq("id", nota.id);
  ocuparBoton(btn, false);
  if (error) { msgEl.textContent = "Error: " + error.message; msgEl.classList.remove("hidden"); return; }
  toast(`Caso corregido: ${cambios.apellidos}, ${cambios.nombres}.`, "ok");
  refrescarCaso(nota.id);
}

async function eliminarNota(nota) {
  const cual = `${nombreInvestigadoVisible(nota, true)} (falta del ${formatDate(nota.fecha_falta)}, nota N.º ${nota.numero_nota_falta || "sin número"})`;
  if (!confirm(`¿Eliminar el caso de ${cual}?\n\nSe borra todo lo registrado en él${nota.orden_sancion_generada_at ? ", incluida su Orden de Sanción" : ""}. Esta acción no se puede deshacer.`)) return;
  const btn = $("btnEliminarNota");
  ocuparBoton(btn, true, "Eliminando...");
  const { error } = await supabase.from("notas_informativas").delete().eq("id", nota.id);
  ocuparBoton(btn, false);
  if (error) {
    toast(error.code === "23503" ? "Este caso ya está en el Archivo: no se puede eliminar." : "No se pudo eliminar: " + error.message);
    return;
  }
  toast(`Se eliminó el caso de ${cual}.`, "ok");
  showView("view-dashboard");
  loadNotas({ renovar: true });
}

async function submitReincorporacion(e, notaId) {
  e.preventDefault();
  const errEl = $("reincError");
  errEl.classList.add("hidden");
  const fecha = $("rFecha").value;
  const numero = $("rNumero").value.trim();
  const hora = $("rHora").value || null;
  const observacion = $("rObservacion").value.trim() || null;
  const file = $("rArchivo").files[0];
  const mostrar = (m) => { errEl.textContent = m; errEl.classList.remove("hidden"); };

  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Registrando...");
  try {
    // Se revisa contra lo que hay en la base ahora, no contra la lista cargada hace un rato.
    const { data: notaActual, error: errorNota } = await supabase
      .from("notas_informativas")
      .select("apellidos, fecha_falta, hora_falta, numero_nota_falta, codigo_infraccion, seguimiento_faltas, imputacion_generada_at")
      .eq("id", notaId)
      .single();
    if (errorNota) return mostrar("No se pudo comprobar el caso: " + errorNota.message);
    const motivo = errorReincorporacion(notaActual, { fecha, hora, numero }, state.notas)
      || problemaAlCambiar(notaActual, { fecha_reincorporacion: fecha, hora_reincorporacion: hora });
    if (motivo) return mostrar(motivo);

    let adjunto = {};
    if (file) {
      const path = rutaDeSubida(notaId, file.name, { prefijo: "reincorporacion_" });
      const { error: upErr } = await supabase.storage.from("notas").upload(path, file);
      if (upErr) return mostrar("Error al subir archivo: " + upErr.message);
      adjunto = { archivo_reincorporacion_path: path, archivo_reincorporacion_nombre: file.name };
    }

    const sugerido = notaActual.codigo_infraccion ? null
      : sugerirCodigoInfraccion(horasAusente({ ...notaActual, fecha_reincorporacion: fecha, hora_reincorporacion: hora }));

    const { error } = await supabase.from("notas_informativas").update({
      fecha_reincorporacion: fecha,
      numero_nota_reincorporacion: numero,
      hora_reincorporacion: hora,
      reincorporacion_observacion: observacion,
      ...(sugerido ? { codigo_infraccion: sugerido } : {}),
      ...adjunto,
    }).eq("id", notaId);
    if (error) return mostrar("Error: " + error.message);
    toast(`Reincorporación registrada.${sugerido ? ` Por las horas de ausencia se puso el código ${sugerido}: verifíquelo.` : ""}`, "ok");
    refrescarCaso(notaId);
  } finally {
    ocuparBoton(btn, false);
  }
}

async function submitExpediente(e, notaId) {
  e.preventDefault();
  const errEl = $("expError");
  errEl.classList.add("hidden");
  // Escrito siempre igual (045-2026): así se nota si ese oficio ya está en otro caso.
  const oficio = $("eOficio").value.trim();
  const numero_oficio = normalizarNumeroOficio(oficio) || oficio;
  const numero_ht = $("eHt").value.trim();
  const dias_sancion = $("eDias").value ? Number($("eDias").value) : null;
  const file = $("eArchivo").files[0];
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  try {
  const repetido = numero_oficio && await comprobarOficioLibre(notaId, numero_oficio).then(() => "", (err) => err.message);
  if (repetido) { errEl.textContent = repetido; errEl.classList.remove("hidden"); return; }

  // El expediente puede existir ya, subido en lote: entonces esto lo completa
  // (el oficio y la HT se generan después) en vez de crear un segundo.
  const { data: previo } = await supabase.from("expedientes")
    .select("id, archivo_expediente_path").eq("nota_id", notaId).maybeSingle();

  const fila = { nota_id: notaId, numero_oficio: numero_oficio || null, numero_ht: numero_ht || null, dias_sancion };

  // El archivo se sube ANTES de guardar la fila, para que el enlace entre en el
  // mismo guardado: antes se insertaba la fila y se enlazaba después con un
  // update, y sin política de UPDATE ese enlace se perdía en silencio.
  let subida = null;
  if (file) {
    const path = rutaDeSubida(notaId, file.name);
    const { error: upErr } = await supabase.storage.from("expedientes").upload(path, file);
    if (upErr) { errEl.textContent = "No se pudo subir el archivo: " + upErr.message; errEl.classList.remove("hidden"); return; }
    subida = { path, nombre: file.name };
    fila.archivo_expediente_path = path;
    fila.archivo_expediente_nombre = file.name;
  }

  const { error } = await supabase.from("expedientes").upsert(fila, { onConflict: "nota_id" });
  if (error) {
    if (subida) await supabase.storage.from("expedientes").remove([subida.path]);
    errEl.textContent = "Error: " + error.message;
    errEl.classList.remove("hidden");
    return;
  }

  // El archivo anterior se borra solo cuando el nuevo ya quedó guardado.
  if (subida && previo?.archivo_expediente_path && previo.archivo_expediente_path !== subida.path) {
    await supabase.storage.from("expedientes").remove([previo.archivo_expediente_path]);
  }
  toast("Expediente guardado.", "ok");
  refrescarCaso(notaId);
  } finally {
    ocuparBoton(btn, false);
  }
}

// ---------- Efectivos ----------
// Se cumple cuando terminó (bien o mal) la última carga del padrón: lo espera
// cargarNotasCompletas antes de pintar las tablas.
let padronListo = Promise.resolve();
function loadEfectivos(opciones) {
  const carga = cargarPadron(opciones);
  padronListo = carga.catch(() => {});
  return carga;
}
async function cargarPadron({ silencioso = false } = {}) {
  const usuario = state.session?.user?.id;
  let data;
  try {
    data = await leerTodasLasPaginas(() => supabase.from("efectivos")
      .select("*").order("apellidos_nombres", { ascending: true }).order("id"));
  } catch (error) {
    console.error(error);
    if (!silencioso) toast("No se pudo actualizar el padrón. Compruebe su conexión antes de generar documentos.");
    return false;
  }
  if (!usuario || usuario !== state.session?.user?.id) return false;
  state.efectivos = data || [];
  pintarEfectivosFiltrados();
  return true;
}

function renderEfectivosTable(list) {
  const tbody = $("efectivosTableBody");
  tbody.innerHTML = "";
  $("efectivosEmpty").textContent = state.efectivos.length ? "Ningún efectivo coincide con la búsqueda." : "No hay efectivos registrados.";
  $("efectivosEmpty").classList.toggle("hidden", list.length > 0);
  for (const ef of list) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(ef.grado || "")}</td>
      <td>${escapeHtml(ef.apellidos_nombres || "")}</td>
      <td>${escapeHtml(ef.cip || "")}</td>
      <td>${escapeHtml(ef.dni || "")}</td>
      <td class="row-actions"></td>
    `;
    if (state.role === "admin") {
      const problema = problemaDeFicha(ef);
      if (problema) tr.children[1].insertAdjacentHTML("beforeend", `<p class="rol-aviso small">⚠ ${problema} Con el dato así, sus documentos saldrían mal.</p>`);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn-secondary"; btn.textContent = "Corregir";
      btn.setAttribute("aria-label", `Corregir a ${ef.apellidos_nombres || ef.cip}`);
      btn.addEventListener("click", () => abrirModalEfectivo(ef));
      tr.lastElementChild.append(btn);
    }
    tbody.appendChild(tr);
  }
}

// La lista se actualiza sola cada minuto: tiene que seguir mostrando lo que se buscó.
function pintarEfectivosFiltrados() {
  renderEfectivosTable(state.efectivos.filter((ef) =>
    contieneTexto($("searchEfectivos").value, ef.cip, ef.dni, ef.apellidos_nombres, ef.grado)));
}
$("searchEfectivos").addEventListener("input", pintarEfectivosFiltrados);

// ---------- Roles de servicio (biblioteca por día) ----------
async function loadRolesServicio() {
  const { data, error } = await supabase
    .from("roles_servicio").select("*").order("fecha", { ascending: false });
  if (error) { console.error(error); toast("No se pudieron cargar los roles de servicio: " + error.message); return; }
  state.rolesServicio = data || [];
  renderRolesServicioTabla();
}

function renderRolesServicioTabla() {
  const tbody = $("rolesTableBody");
  if (!tbody) return;
  $("rolesEmpty").classList.toggle("hidden", state.rolesServicio.length > 0);
  tbody.innerHTML = state.rolesServicio.map((r) => {
    // Un rol guardado con otra fecha (pasó con el mes) no sirve ese día y confunde otro.
    const correcta = fechaCorrectaDelRol(r);
    const repetido = correcta && state.rolesServicio.some((o) => o.id !== r.id && o.fecha === correcta);
    const aviso = !correcta ? "" : `<p class="rol-aviso small">⚠ El documento dice <strong>${formatDate(correcta)}</strong>. ${repetido
      ? "Ese día ya tiene su rol: este está repetido y puede eliminarlo."
      : `<button type="button" class="btn-secondary btn-corregir-rol" data-id="${r.id}">Corregir fecha</button>`}</p>`;
    return `<tr>
      <td>${formatDate(r.fecha)}${r.fecha_fin && r.fecha_fin !== r.fecha ? ` a ${formatDate(r.fecha_fin)}` : ""}${aviso}</td>
      <td>${fileLinkHtml("notas", r.archivo_path, r.archivo_nombre)}</td>
      <td class="small muted">${formatDate(fechaLima(r.created_at))}</td>
      <td class="row-actions"><button type="button" class="btn-danger btn-borrar-rol" data-id="${r.id}" data-path="${escapeHtml(r.archivo_path)}">Eliminar</button></td>
    </tr>`;
  }).join("");
  tbody.querySelectorAll(".btn-borrar-rol").forEach((b) => b.addEventListener("click", () => eliminarRolServicio(b.dataset.id, b.dataset.path)));
  tbody.querySelectorAll(".btn-corregir-rol").forEach((b) => b.addEventListener("click", () => corregirFechaDelRol(b)));
}

async function corregirFechaDelRol(btn) {
  const rol = state.rolesServicio.find((r) => r.id === btn.dataset.id);
  const periodo = rol && periodoDelRol(rol.texto_extraido);
  if (!periodo) return;
  if (!confirm(`El rol está guardado con fecha ${formatDate(rol.fecha)}, pero el documento es del ${formatDate(periodo.inicio)}.\n\n¿Guardarlo con la fecha del documento?`)) return;
  ocuparBoton(btn, true, "Corrigiendo...");
  const { data, error } = await supabase.from("roles_servicio")
    .update({ fecha: periodo.inicio, fecha_fin: periodo.fin, updated_at: new Date().toISOString() }).eq("id", rol.id).select("id");
  ocuparBoton(btn, false);
  if (error || !data?.length) { toast("No se pudo corregir la fecha del rol: " + (error?.message || "la base no aceptó el cambio") + "."); return; }
  toast(`El rol quedó con fecha ${formatDate(periodo.inicio)}.`, "ok");
  await loadRolesServicio();
}

async function eliminarRolServicio(id, path) {
  const rol = state.rolesServicio.find((r) => r.id === id);
  if (!confirm(`¿Eliminar el rol de servicio del ${formatDate(rol?.fecha)}? Se borra también su archivo.`)) return;
  const { error } = await supabase.from("roles_servicio").delete().eq("id", id);
  if (error) { toast("No se pudo eliminar: " + error.message); return; }
  if (path) { try { await supabase.storage.from("notas").remove([path]); } catch (_) {} }
  loadRolesServicio();
}

// Subir uno o varios roles: se lee de qué día es cada archivo (lib/rolesLote.js), se revisa la lista y se
// guardan todos juntos.
let rolesPorSubir = [];
const ESTADO_DEL_ROL = {
  listo: ["pill-yes", "Listo"],
  reemplaza: ["pill-warning", "Reemplaza"],
  ya_esta: ["pill-info", "Ya está"],
  repetido: ["pill-danger", "Día repetido"],
  sin_fecha: ["pill-warning", "Falta la fecha"],
  error: ["pill-danger", "No se pudo leer"],
};
const cuantosRoles = (n) => (n === 1 ? "1 rol" : `${n} roles`);

function decirDeLosRoles(texto, error = "") {
  $("rolFormStatus").textContent = texto;
  $("rolFormStatus").classList.toggle("hidden", !texto);
  $("rolFormError").textContent = error;
  $("rolFormError").classList.toggle("hidden", !error);
}
function ocuparRoles(ocupado) {
  $("rolForm").querySelectorAll("input, button").forEach((el) => { el.disabled = ocupado; });
  if (!ocupado) pintarEstadoDeLosRoles();
}

function renderRolesPorSubir() {
  $("rolLista").innerHTML = rolesPorSubir.map((f, i) => `
    <div class="multi-efectivo-row" data-i="${i}">
      <div class="value" style="flex:1">
        <strong>${escapeHtml(f.nombre)}</strong> <span class="rol-estado"></span>
        <div class="muted small rol-origen"></div>
        ${f.error || f.origen === "documento" ? "" : `<label class="small" style="margin:6px 0 0">Fecha del rol (día en que arranca el servicio)
          <input type="date" class="rol-fecha" value="${escapeHtml(f.fecha || "")}" style="max-width:220px" /></label>`}
        <div class="small rol-motivo"></div>
      </div>
      <button type="button" class="btn-ghost rol-quitar" aria-label="Quitar «${escapeHtml(f.nombre)}» de la lista">Quitar</button>
    </div>`).join("");
  $("rolLista").querySelectorAll(".multi-efectivo-row").forEach((fila) => {
    const i = Number(fila.dataset.i);
    // Solo se repinta el estado: rehacer la fila mientras se escribe la fecha cortaría la escritura.
    fila.querySelector(".rol-fecha")?.addEventListener("change", (e) => {
      Object.assign(rolesPorSubir[i], { fecha: e.target.value || null, fechaFin: null, origen: "" });
      void revisarRolesPorSubir();
    });
    fila.querySelector(".rol-quitar").addEventListener("click", () => {
      rolesPorSubir.splice(i, 1);
      renderRolesPorSubir();
      decirDeLosRoles("");
      void revisarRolesPorSubir();
    });
  });
  pintarEstadoDeLosRoles();
}

function pintarEstadoDeLosRoles() {
  $("rolLista").querySelectorAll(".multi-efectivo-row").forEach((fila) => {
    const f = rolesPorSubir[fila.dataset.i];
    const [clase, etiqueta] = ESTADO_DEL_ROL[f.estado] || [];
    fila.querySelector(".rol-estado").innerHTML = etiqueta ? `<span class="pill ${clase}">${etiqueta}</span>` : "";
    fila.querySelector(".rol-origen").textContent = !f.origen ? ""
      : `Rol del ${formatDate(f.fecha)}${f.fechaFin && f.fechaFin !== f.fecha ? ` al ${formatDate(f.fechaFin)}` : ""}, ${ORIGEN_DE_LA_FECHA[f.origen]}.`;
    fila.querySelector(".rol-motivo").textContent = [f.motivo,
      f.otroDia && f.otroDia !== f.fecha ? `⚠ El nombre del archivo dice ${formatDate(f.otroDia)}: ábralo y compruebe de qué día es.` : ""].filter(Boolean).join(" ");
  });
  const listos = rolesPorSubir.filter(seGuarda).length;
  $("rolAcciones").classList.toggle("hidden", !rolesPorSubir.length);
  $("btnGuardarRoles").textContent = listos ? `Guardar ${cuantosRoles(listos)}` : "Guardar";
  $("btnGuardarRoles").disabled = !listos;
}

// Se pregunta a la base, no a la lista de pantalla: pudo subirlos otra persona. Si mientras responde cambió
// la lista, esa respuesta ya no vale.
let revisionDeRoles = 0;
async function revisarRolesPorSubir() {
  const turno = ++revisionDeRoles;
  const fechas = [...new Set(revisarLote(rolesPorSubir).filter((f) => !["error", "sin_fecha"].includes(f.estado)).map((f) => f.fecha))];
  const { data, error } = fechas.length
    ? await supabase.from("roles_servicio").select("fecha, archivo_nombre, texto_extraido").in("fecha", fechas)
    : { data: [] };
  if (turno !== revisionDeRoles) return false;
  if (error) {
    decirDeLosRoles("", `No se pudo comprobar qué roles ya están guardados (${error.message || error}). Revise la conexión y pulse «Guardar» para comprobarlo de nuevo.`);
    rolesPorSubir = revisarLote(rolesPorSubir);
    pintarEstadoDeLosRoles();
    return false;
  }
  rolesPorSubir = revisarLote(rolesPorSubir, data);
  pintarEstadoDeLosRoles();
  return true;
}

async function leerRolPorSubir(file, avisar) {
  try {
    avisar("leyendo...");
    if (!esPdf(file) && file.type && !file.type.startsWith("image/")) throw new Error("No es un PDF ni una foto.");
    const texto = esPdf(file) ? await extractPdfText(file, avisar) : await extractImagenTextoConOcr(file, avisar);
    let ia = null;
    if (!periodoDelRol(texto)) {
      avisar("buscando la fecha con la IA...");
      ia = await extraerPuestoRolIA(texto, "(verificación de fecha)", "").catch(() => null); // si no responde, queda el nombre
    }
    return { file, nombre: file.name, texto, ...fechaDelArchivo({ texto, nombre: file.name, ia, hoy: hoyLima() }) };
  } catch (err) {
    console.error(err);
    return { file, nombre: file.name, error: String(err.message || err) };
  }
}

$("rolArchivo")?.addEventListener("change", async (e) => {
  const enLista = (f) => rolesPorSubir.find((r) => r.file.name === f.name && r.file.size === f.size && r.file.lastModified === f.lastModified);
  const nuevos = [...e.target.files].filter((f) => !enLista(f) || enLista(f).error); // el que no se pudo leer se reintenta
  e.target.value = ""; // lo que vale es la lista: en el celular se agregan de uno en uno
  if (!nuevos.length) return;
  const seReintentan = new Set(nuevos.map(enLista));
  rolesPorSubir = rolesPorSubir.filter((r) => !seReintentan.has(r));
  decirDeLosRoles("");
  ocuparRoles(true);
  try {
    for (const [i, file] of nuevos.entries()) {
      const cual = nuevos.length > 1 ? `${i + 1} de ${nuevos.length} · ${file.name}` : file.name;
      rolesPorSubir.push(await leerRolPorSubir(file, (m) => decirDeLosRoles(`${cual}: ${m}`)));
    }
    rolesPorSubir.sort((a, b) => (a.fecha || "").localeCompare(b.fecha || "")); // primero lo que hay que completar
    renderRolesPorSubir();
    decirDeLosRoles("");
    if (await revisarRolesPorSubir()) {
      decirDeLosRoles(rolesPorSubir.some(seGuarda) ? "Revise la lista y pulse «Guardar»."
        : rolesPorSubir.every((f) => f.estado === "ya_esta") ? "Todo lo que eligió ya está guardado." : "Revise lo que se indica en la lista.");
    }
  } finally {
    ocuparRoles(false);
  }
});

$("btnVaciarRoles")?.addEventListener("click", () => {
  rolesPorSubir = [];
  renderRolesPorSubir();
  decirDeLosRoles("");
});

// Sube el archivo y lo registra en su día. El PDF reemplazado no se borra del almacén: si el cambio fue un
// error, se recupera.
async function guardarRol({ file, fecha, fechaFin, texto }) {
  const path = rutaDeSubida("roles_servicio", file.name, { prefijo: `${fecha}_` });
  const { error: alSubir } = await supabase.storage.from("notas").upload(path, file, { upsert: false });
  if (alSubir) throw alSubir;
  const { error } = await supabase.from("roles_servicio").upsert({
    fecha, fecha_fin: fechaFin || null, archivo_path: path, archivo_nombre: file.name,
    texto_extraido: texto, subido_por: state.session.user.id, updated_at: new Date().toISOString(),
  }, { onConflict: "fecha" });
  if (error) {
    void supabase.storage.from("notas").remove([path]).catch(() => {}); // no quedó registrado: no se deja suelto
    throw error;
  }
}

$("rolForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!rolesPorSubir.length) return;
  decirDeLosRoles("");
  ocuparRoles(true);
  try {
    // Otra vez contra la base: mientras se revisaba la lista pudo subirlos otra persona.
    if (!await revisarRolesPorSubir()) return;
    const listos = rolesPorSubir.filter(seGuarda);
    const reemplazos = listos.filter((f) => f.estado === "reemplaza");
    if (!listos.length) { decirDeLosRoles("", "No hay ningún rol listo para guardar: revise lo que se indica en la lista."); return; }
    if (reemplazos.length && !confirm(`Ya hay un rol guardado para:\n\n${reemplazos.map((f) => `• ${formatDate(f.fecha)}: ${f.guardado}`).join("\n")}\n\n¿${reemplazos.length === 1 ? "Reemplazarlo por el" : "Reemplazarlos por los"} de esta lista?`)) {
      decirDeLosRoles("No se guardó nada. Quite de la lista lo que no quiera reemplazar.");
      return;
    }
    const guardados = new Set(), fallidos = [];
    for (const [i, f] of listos.entries()) {
      decirDeLosRoles(`Guardando ${i + 1} de ${listos.length}: ${f.nombre}`);
      try { await guardarRol(f); guardados.add(f); }
      catch (err) { console.error(err); fallidos.push(`«${f.nombre}» (${err.message || err})`); }
    }
    rolesPorSubir = rolesPorSubir.filter((f) => !guardados.has(f) && f.estado !== "ya_esta");
    renderRolesPorSubir();
    decirDeLosRoles(guardados.size ? `✓ ${cuantosRoles(guardados.size)} guardado${guardados.size === 1 ? "" : "s"}.${rolesPorSubir.length ? " Lo que queda en la lista está por revisar." : ""}` : "",
      fallidos.length ? `No se pudo guardar ${fallidos.join(", ")}. Sigue en la lista: vuelva a pulsar «Guardar».` : "");
    await loadRolesServicio();
  } finally {
    ocuparRoles(false);
  }
});

// Alta y corrección de un efectivo en el padrón (solo admin; la RLS ya lo exige).
let efectivoAbierto = null; // el que se corrige; null si es nuevo
function cerrarModalEfectivo() { $("modalNuevoEfectivo").classList.add("hidden"); }
function abrirModalEfectivo(ef = null) {
  efectivoAbierto = ef;
  $("efectivoForm").reset();
  $("efectivoTitulo").textContent = ef ? "Corregir efectivo" : "Nuevo efectivo";
  $("efGrado").value = ef?.grado || "";
  $("efCip").value = ef?.cip || "";
  $("efDni").value = ef?.dni || "";
  $("efApellidosNombres").value = ef?.apellidos_nombres || "";
  $("efectivoFormError").classList.add("hidden");
  $("modalNuevoEfectivo").classList.remove("hidden");
  $("efGrado").focus();
}
$("btnNuevoEfectivo")?.addEventListener("click", () => abrirModalEfectivo());
$("btnCerrarModalEfectivo")?.addEventListener("click", cerrarModalEfectivo);
$("btnCancelarEfectivo")?.addEventListener("click", cerrarModalEfectivo);
$("modalNuevoEfectivo")?.addEventListener("click", (e) => { if (e.target === $("modalNuevoEfectivo")) cerrarModalEfectivo(); });

$("efectivoForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("efectivoFormError");
  errEl.classList.add("hidden");
  const anterior = efectivoAbierto;
  const { ficha, problema } = fichaDeEfectivo({
    grado: $("efGrado").value, cip: $("efCip").value, dni: $("efDni").value, apellidos_nombres: $("efApellidosNombres").value,
  }, state.efectivos, anterior?.id);
  if (problema) { errEl.textContent = problema; errEl.classList.remove("hidden"); return; }
  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  try {
    const { data, error } = await (anterior
      ? supabase.from("efectivos").update(ficha).eq("id", anterior.id)
      : supabase.from("efectivos").insert({ ...ficha, created_by: state.session.user.id })).select("id");
    if (error || !data?.length) {
      errEl.textContent = /duplicate key|unique/i.test(error?.message || "")
        ? `Ya existe un efectivo con ese CIP o DNI.`
        : "No se pudo guardar: " + (error?.message || "esa persona ya no está en Efectivos.");
      errEl.classList.remove("hidden");
      return;
    }
    cerrarModalEfectivo();
    await loadEfectivos();
    $("searchEfectivos").value = ficha.cip;
    pintarEfectivosFiltrados();
    // Cada caso guarda su propio nombre, CIP y DNI: corregir el padrón no los cambia.
    const casos = !anterior ? 0 : state.notas.filter((n) => n.investigado_cip === anterior.cip && !notaConcluida(n)
      && (n.investigado_cip !== ficha.cip || (n.investigado_dni || "") !== ficha.dni || avisoDelPadron(n, state.efectivos))).length;
    toast(!anterior ? "Efectivo agregado." : `Datos corregidos.${casos ? ` ${casos === 1 ? "Un caso en trámite conserva" : `${casos} casos en trámite conservan`} los anteriores: ábralo${casos === 1 ? "" : "s"} y use «Corregir a quién pertenece el caso».` : ""}`, "ok");
  } finally {
    ocuparBoton(btn, false);
  }
});

// ---------- Nueva nota modal ----------
let pdfCandidates = [];

$("btnNuevaNota").addEventListener("click", () => {
  $("notaForm").reset();
  $("lookupResult").classList.add("hidden");
  $("notaFormError").classList.add("hidden");
  $("pdfAutoStatus").classList.add("hidden");
  $("rolAutoStatus").classList.add("hidden");
  $("faltaAbiertaWarning").classList.add("hidden");
  pdfCandidates = [];
  renderCandidatesChecklist();
  // Quien registra la nota suele ser el mismo oficial que constató --
  // se autocompleta con sus propios datos (buscados por su CIP de sesión),
  // igual que en notificacion-imputacion-pnp; se puede editar si no aplica.
  // Se marca dataset.autofilled="true" para que, si luego se sube un PDF
  // y la IA detecta un oficial distinto, ese dato SÍ pueda reemplazar este
  // valor puesto por default (antes el autocompletado con el propio nombre
  // bloqueaba silenciosamente la detección real del PDF, porque esa lógica
  // solo llenaba el campo si estaba vacío).
  const yoMismo = state.cip ? state.efectivos.find((ef) => ef.cip === state.cip) : null;
  $("fOficialConstato").value = yoMismo ? `${yoMismo.grado || ""} ${yoMismo.apellidos_nombres || ""}`.replace(/\s+/g, " ").trim() : "";
  $("fOficialConstato").dataset.autofilled = yoMismo ? "true" : "false";
  $("modalNuevaNota").classList.remove("hidden");
});
$("fOficialConstato").addEventListener("input", () => {
  $("fOficialConstato").dataset.autofilled = "false";
});
$("btnCerrarModal").addEventListener("click", closeModal);
$("btnCancelarNota").addEventListener("click", closeModal);
function closeModal() { $("modalNuevaNota").classList.add("hidden"); }

// Avisa si la persona que se está por registrar ya tiene una nota abierta
// (sigue faltando, no se ha reincorporado): registrarla de nuevo aquí
// fragmentaría la misma ausencia en dos notas y el código de infracción
// (L21/L24/G39/MG32) saldría mal cuando por fin regrese. No bloquea el
// guardado — el oficial puede tener una razón real para crearla igual — solo
// avisa con lo que ya se sabe.
function verificarFaltaAbierta() {
  const warnEl = $("faltaAbiertaWarning");
  const apellidos = $("fApellidos").value.trim();
  if (!apellidos) { warnEl.classList.add("hidden"); return; }
  const numeroNotaFalta = $("fNumeroNotaFalta").value.trim();
  const nombres = $("fNombres").value.trim();
  // Un N.º que ya está guardado como reincorporación o "Continúan faltos" de
  // esta persona no es una falta nueva, aunque su expediente ya esté cerrado.
  const yaRegistrado = clasificarNotaEntrante({ apellidos, nombres, numero_nota_falta: numeroNotaFalta }, state.notas);
  if (yaRegistrado?.nota) {
    const como = yaRegistrado.motivo === "reincorporacion" ? "la reincorporación" : "un «Continúan faltos»";
    warnEl.textContent = `Este N.º de nota ya está registrado como ${como} del expediente N.º ${yaRegistrado.nota.numero_nota_falta || "-"} (falta del ${formatDate(yaRegistrado.nota.fecha_falta)}) de ${nombreCompletoVisible(apellidos, nombres)}. No es una falta nueva: no la cree aquí.`;
    warnEl.classList.remove("hidden");
    return;
  }
  const existente = faltaYaRegistrada(numeroNotaFalta, { apellidos, nombres });
  if (existente && !existente.fecha_reincorporacion) {
    warnEl.textContent = `${nombreCompletoVisible(existente.apellidos, existente.nombres)} ya tiene una nota abierta desde el ${formatDate(existente.fecha_falta)}${existente.numero_nota_falta ? ` (N.º ${existente.numero_nota_falta})` : ""}, todavía sin reincorporarse. Si sigue faltando, esta es la MISMA ausencia — no cree una nota nueva; regístrele la reincorporación cuando corresponda y el código de infracción se ajusta solo según el tiempo total ausente.`;
    warnEl.classList.remove("hidden");
  } else {
    warnEl.classList.add("hidden");
  }
}
$("fApellidos").addEventListener("blur", verificarFaltaAbierta);
$("fNombres").addEventListener("blur", verificarFaltaAbierta);

function renderCandidatesChecklist() {
  const container = $("multiplesEfectivos");
  const list = $("multiplesEfectivosList");
  if (pdfCandidates.length <= 1) {
    container.classList.add("hidden");
    list.innerHTML = "";
    return;
  }
  list.innerHTML = pdfCandidates.slice(1).map((c) => `
    <div class="multi-efectivo-row">
      <label class="checkbox-row"><input type="checkbox" class="multiCheck" checked /></label>
      <div class="grid-3">
        <input type="text" class="multiGrado" value="${escapeHtml(c.grado)}" placeholder="Grado" />
        <input type="text" class="multiApellidos" value="${escapeHtml(c.apellidos)}" placeholder="Apellidos" />
        <input type="text" class="multiNombres" value="${escapeHtml(c.nombres)}" placeholder="Nombres" />
      </div>
    </div>
  `).join("");
  container.classList.remove("hidden");
}

// ---------- Autocompletado desde PDF (Nota Informativa) ----------
const MESES_ABREV = {
  ENE: "01", FEB: "02", MAR: "03", ABR: "04", MAY: "05", JUN: "06",
  JUL: "07", AGO: "08", SET: "09", SEP: "09", OCT: "10", NOV: "11", DIC: "12",
};

// Antes esto usaba tesseract.js (OCR genérico corriendo en el navegador):
// lentísimo en documentos largos (minutos) y con errores frecuentes en
// escaneos reales (sellos, membretes, mala calidad). Ahora, cuando el PDF no
// tiene texto seleccionable, cada página se manda como imagen a la función
// "extraer-texto-vision" (Claude con visión) -- mucho más preciso, y corre
// en el servidor en vez de trabar el navegador del oficial.
const PAGINAS_POR_LOTE_VISION = 4;

function canvasABase64Jpeg(canvas) {
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

async function blobABase64(blob) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

// Una lectura con IA puede fallar de forma pasajera (la IA respondió en otro
// formato, la red se cortó). Se reintenta una vez y, si vuelve a fallar, el
// error lleva el motivo que dio el servidor en vez del genérico de Supabase.
async function transcribirConReintento(cuerpo) {
  let ultimo;
  for (let intento = 0; intento < 2; intento++) {
    const { data, error } = await supabase.functions.invoke("extraer-texto-vision", { body: cuerpo });
    if (!error && !data?.error) return data?.texto || "";
    ultimo = error ? new Error(await mensajeErrorFuncion(error)) : new Error(data.error);
    // Sin sesión, sin permiso o sin cuota no sirve repetir.
    const estado = error?.context?.status;
    if ([401, 403, 413, 429].includes(estado)) break;
  }
  throw ultimo;
}

async function transcribirPaginasConIA(paginas, onEstado) {
  const lotes = [];
  for (let i = 0; i < paginas.length; i += PAGINAS_POR_LOTE_VISION) {
    lotes.push(paginas.slice(i, i + PAGINAS_POR_LOTE_VISION));
  }
  const textos = [];
  for (let i = 0; i < lotes.length; i++) {
    const desde = i * PAGINAS_POR_LOTE_VISION + 1;
    const hasta = Math.min((i + 1) * PAGINAS_POR_LOTE_VISION, paginas.length);
    onEstado?.(paginas.length > 1
      ? `Transcribiendo con IA: página${hasta > desde ? "s" : ""} ${desde}${hasta > desde ? `-${hasta}` : ""} de ${paginas.length}...`
      : "Transcribiendo la imagen con IA...");
    textos.push(await transcribirConReintento({ paginas: lotes[i] }));
  }
  return textos.join("\n\n");
}

// Muchos escaneos traen una capa de texto pobre: pdf.js saca el membrete o
// la primera línea, pero no el cuerpo del descargo. No basta con "¿hay algo
// de texto?"; se mide si hay texto ÚTIL por página y si solo predominan
// datos de trámite (encabezado sin argumentos de defensa).
// "soloCabecera" (¿parece portada de trámite sin argumento de defensa?) solo
// tiene sentido para descargos: una nota de reincorporación, de falta, o un
// rol de servicio jamás van a "alegar" ni "sostener" nada aunque estén
// perfectamente completos, así que ese chequeo solo se activa cuando lo pide
// quien lee específicamente un descargo (verificarSoloCabecera=true) — si no,
// dispara falsos positivos en cualquier documento puramente factual/administrativo.
function textoPdfPareceIncompleto(textosPorPagina, verificarSoloCabecera = false) {
  const paginas = textosPorPagina.map((t) => String(t || "").replace(/\s+/g, " ").trim());
  const texto = paginas.join(" ");
  const letras = (texto.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) || []).length;
  const paginasConPocoTexto = paginas.filter((p) => (p.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) || []).length < 140).length;
  const soloCabecera = verificarSoloCabecera
    && /\b(administrado|sumilla|referencia|interpone descargo|notificaci[oó]n de presunta infracci[oó]n)\b/i.test(texto)
    && !/\b(alega|sostiene|manifiesta|señala|argumenta|solicita|pide|niega|reconoce|justifica|porque|adjunta|acredita|prueba)\b/i.test(texto);
  return letras < Math.max(450, paginas.length * 180)
    || paginasConPocoTexto / Math.max(paginas.length, 1) >= 0.6
    || soloCabecera;
}

// Renderiza y transcribe por lotes para que un descargo de muchas páginas no
// acumule todas las imágenes en memoria del navegador antes de llamar a la IA.
async function transcribirPdfConVisionIA(pdf, onEstado) {
  const textos = [];
  for (let inicio = 1; inicio <= pdf.numPages; inicio += PAGINAS_POR_LOTE_VISION) {
    const fin = Math.min(pdf.numPages, inicio + PAGINAS_POR_LOTE_VISION - 1);
    const paginas = [];
    for (let numero = inicio; numero <= fin; numero++) {
      const page = await pdf.getPage(numero);
      const viewport = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext("2d"), viewport, intent: "print" }).promise;
      paginas.push({ data: canvasABase64Jpeg(canvas), mediaType: "image/jpeg" });
    }
    onEstado?.(`Leyendo con IA las páginas ${inicio}-${fin} de ${pdf.numPages}...`);
    textos.push(await transcribirPaginasConIA(paginas));
  }
  return textos.join("\n\n");
}

async function extractPdfText(file, onEstado, { verificarSoloCabecera = false } = {}) {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const textosPorPagina = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    textosPorPagina.push(content.items.map((it) => it.str).join(" "));
  }
  const textoBase = textosPorPagina.join("\n");
  // También se activa cuando el OCR interno del PDF quedó incompleto: así la
  // IA con visión lee el documento real, no solo el encabezado. Si esa
  // revisión con IA falla (red, función caída), no se descarta el texto ya
  // extraído del PDF: es real y usable, aunque el heurístico haya sospechado.
  if (textoPdfPareceIncompleto(textosPorPagina, verificarSoloCabecera)) {
    onEstado?.("El texto interno del PDF parece incompleto. Revisando todas las páginas con IA...");
    try {
      return await transcribirPdfConVisionIA(pdf, onEstado);
    } catch (err) {
      console.error("La revisión con IA con visión falló; se usa el texto ya extraído del PDF:", err);
      // Un PDF escaneado (solo imagen) no trae texto propio: seguir con el texto
      // vacío hacía que la app "no detectara" nada sin decir por qué.
      const letras = (textoBase.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) || []).length;
      if (letras < 40) {
        throw new Error(`Este PDF es una imagen escaneada y no se pudo leer con IA (${err?.message || err}). Intente de nuevo en un momento; si sigue fallando, complete los datos a mano.`);
      }
      onEstado?.("No se pudo revisar con IA; se usa el texto ya extraído del PDF.");
    }
  }
  return textoBase;
}

// ---------------------------------------------------------------------------
// Expedientes firmados: leer por página y recortar
// ---------------------------------------------------------------------------

// Cuántos caracteres hacen creíble que una página traiga texto de verdad y no
// cuatro restos sueltos de la capa del escáner.
const MINIMO_TEXTO_POR_PAGINA = 120;

// Mismo tamaño de lote que el resto de la web. Un fajo de veinticinco hojas se
// lee en siete llamadas en vez de veinticinco: importa porque el tope diario de
// IA es de 300 llamadas para todo el sistema.
const PAGINAS_POR_LOTE_OCR = 4;

/**
 * Una página del PDF convertida en imagen para mandarla a transcribir. Se dibuja como para
 * imprimir (`intent`): el modo normal se detiene si la persona pasa a otra pestaña, y la
 * lectura de un escaneo largo no avanzaba hasta que volviera.
 */
async function imagenDePagina(page) {
  const viewport = page.getViewport({ scale: 1.8 });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext("2d"), viewport, intent: "print" }).promise;
  return { data: canvasABase64Jpeg(canvas), mediaType: "image/jpeg" };
}

/**
 * Transcribe un lote pidiendo que marque dónde acaba cada página.
 *
 * Devuelve un texto por página, o null si la cuenta no cuadró con las páginas
 * enviadas. Null no es un fallo: es la señal de que ese lote hay que repetirlo
 * de a una. Quedarse con un corte a medias sería peor que no cortar, porque
 * mandaría páginas de un expediente al expediente de otra persona.
 */
async function transcribirLoteSeparado(imagenes) {
  const { data, error } = await supabase.functions.invoke("extraer-texto-vision", {
    body: { paginas: imagenes, separar: true },
  });
  if (error) throw new Error(await mensajeErrorFuncion(error));
  if (data?.error) throw new Error(data.error);
  const paginas = data?.paginas;
  return Array.isArray(paginas) && paginas.length === imagenes.length ? paginas : null;
}

/**
 * Texto de cada página por separado, en orden.
 *
 * `extractPdfText` junta todo y, para leer un fajo, eso no sirve: hace falta
 * saber en qué página empieza cada expediente para poder recortarlo. Los
 * expedientes firmados que devuelve el investigado son escaneos sin capa de
 * texto, así que casi siempre se resuelve con reconocimiento óptico.
 *
 * Se manda de a cuatro páginas pidiendo una marca de corte entre ellas, y solo
 * si la marca no vuelve completa se repite ESE lote de a una. Así se conserva
 * el límite exacto entre páginas sin gastar una llamada por hoja.
 */
async function extraerTextoPorPagina(file, onEstado, revisarCabecera = false, onLecturaParcial) {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const textos = new Array(pdf.numPages).fill("");
  const porLeer = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const contenido = await page.getTextContent();
    const delPdf = contenido.items.map((it) => it.str).join(" ");
    if (delPdf.replace(/\s+/g, "").length >= MINIMO_TEXTO_POR_PAGINA && !(revisarCabecera && textoPdfPareceIncompleto([delPdf], true))) textos[i - 1] = delPdf;
    else porLeer.push({ numero: i, page, respaldo: delPdf });
  }

  for (let d = 0; d < porLeer.length; d += PAGINAS_POR_LOTE_OCR) {
    const lote = porLeer.slice(d, d + PAGINAS_POR_LOTE_OCR);
    const desde = lote[0].numero;
    const hasta = lote[lote.length - 1].numero;
    onEstado?.(`Leyendo con IA ${lote.length > 1 ? `las páginas ${desde}-${hasta}` : `la página ${desde}`} de ${pdf.numPages}...`);
    // Se dibujan solo las de este lote: tener veinticinco imágenes de escaneo
    // en memoria a la vez tumbaría el navegador del teléfono.
    const imagenes = [];
    for (const p of lote) imagenes.push(await imagenDePagina(p.page));

    let leidas = null;
    try {
      leidas = lote.length > 1 ? await transcribirLoteSeparado(imagenes) : [await transcribirPaginasConIA(imagenes)];
    } catch (err) {
      console.error(`No se pudo leer el lote ${desde}-${hasta} de ${file.name}:`, err);
    }

    if (leidas) {
      lote.forEach((p, k) => { textos[p.numero - 1] = leidas[k]; });
      continue;
    }

    // El lote no se dejó cortar: se repite de a una, que sí es exacto.
    onEstado?.(`Releyendo una por una las páginas ${desde}-${hasta}...`);
    for (const p of lote) {
      try {
        textos[p.numero - 1] = await transcribirPaginasConIA([await imagenDePagina(p.page)]);
      } catch (err) {
        // Una página ilegible no puede tumbar el archivo entero: se deja lo que
        // hubiera y la revisión avisará de lo que no se pudo leer.
        console.error(`No se pudo leer la página ${p.numero} de ${file.name}:`, err);
        textos[p.numero - 1] = p.respaldo;
        if (p.respaldo.trim()) onLecturaParcial?.(p.numero);
      }
    }
  }

  return textos;
}

/**
 * Saca de un PDF solo las páginas de un expediente, como archivo nuevo.
 *
 * Es imprescindible: un mismo escaneo trae los expedientes de varios efectivos
 * seguidos. Adjuntar el archivo entero a cada caso metería en el expediente de
 * cada uno los datos personales de todos los demás.
 */
async function recortarPdf(file, desde, hasta) {
  const { PDFDocument } = await import("https://esm.sh/pdf-lib@1.17.1");
  const origen = await PDFDocument.load(await file.arrayBuffer());
  const total = origen.getPageCount();
  const primera = Math.max(1, Math.min(desde, total));
  const ultima = Math.max(primera, Math.min(hasta, total));
  if (primera === 1 && ultima === total) return file;
  const destino = await PDFDocument.create();
  const indices = [];
  for (let i = primera - 1; i <= ultima - 1; i++) indices.push(i);
  for (const pagina of await destino.copyPages(origen, indices)) destino.addPage(pagina);
  return new Blob([await destino.save()], { type: "application/pdf" });
}

async function extractImagenTextoConOcr(blob, onEstado) {
  const base64 = await blobABase64(blob);
  return await transcribirPaginasConIA([{ data: base64, mediaType: blob.type || "image/jpeg" }], onEstado);
}

async function leerFuenteDescargo(nota, onEstado, panel) {
  const { data: blob, error } = await supabase.storage.from("notas").download(nota.archivo_descargo_path);
  if (error || !blob) throw new Error("No se pudo abrir el descargo registrado. Vuelva a intentar la lectura o elija el resumen manual.");
  const nombre = nota.archivo_descargo_nombre || nota.archivo_descargo_path;
  const pdf = /\.pdf$/i.test(nombre) || blob.type === "application/pdf";
  const textos = [];
  // `acuerdo` lo comparten todas las hojas: si el funcionario decide que no haga
  // falta detenerse en cada una, la decisión vale para el resto del documento.
  const acuerdo = {todas:false};
  const sinSegunda = [];
  await recorrerDocumento(blob,nombre,{pdfjs:pdfjsLib,invocar:invocarCotejo,
    vigente:() => panel.isConnected, estado:onEstado, revisarTexto:texto => textoPdfPareceIncompleto([texto],true),
    recibir:async pagina => {
      if (pagina.digital === undefined && !pagina.optico?.trim()) sinSegunda.push(pagina.numero);
      textos.push(await confirmarDescargo(pagina,panel,{avisar:onEstado,acuerdo}));
    }
  });
  if (!panel.isConnected) throw new Error("El expediente cambió.");
  return {textos,pdf,sinSegunda,etiqueta: /\.(md|markdown|txt)$/i.test(nombre) || blob.type.startsWith("text/")
    ? "Archivo de texto del descargo" : "Imagen del descargo"};
}

// Extrae los efectivos mencionados en la nota. Prioriza la lista con viñetas
// ("- GRADO PNP NOMBRE"), usada cuando hay varios efectivos faltos; si no hay
// viñetas, cae a la frase "... del/de los/de las GRADO PNP NOMBRE" y entre
// todas sus menciones toma la de más palabras (el PDF a veces pega el
// apellido sin espacio en una mención pero lo repite bien espaciado en otra).
function extractPersonCandidates(norm) {
  const bulletPattern = /-\s*([A-Z0-9./]{1,8})\s+PNP\.?\s+([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ]*(?:\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]{2,}){0,4})/g;
  const bullets = [...norm.matchAll(bulletPattern)];
  if (bullets.length) {
    return bullets.map((m) => ({ grado: m[1].trim(), nombreCompleto: m[2].trim() }));
  }
  const enumerados = faltosEnumerados(norm);
  if (enumerados.length) return enumerados.map((p) => ({ grado: p.grado, nombreCompleto: `${p.apellidos} ${p.nombres}` }));

  // Nota de "sigue faltando" (Continúan faltos): el investigado real aparece
  // recién después de "constató que", NO en el "da cuenta que" inicial (ese
  // suele nombrar a quien pasó revista ese día, no a quien falta) — p. ej.
  // "...da cuenta que, la ALFZ. PNP LUNA ROJAS..., al pasar lista...,
  // constató que el S3 PNP TORRES VEGA Luis Alberto, Continúan falto...".
  // Se ancla en "constató que" y se exige que el texto realmente hable de
  // una ausencia que continúa, para no disparar en otro tipo de nota.
  if (diceQueContinua(norm)) {
    const mConstato = norm.match(/constat[oó]\s+que\s+(?:el|la|los|las)?\s*([A-Z0-9./]{1,8})\s+PNP\.?\s+([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ]*(?:\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]+){0,4}?)(?=\s*,|\s+y\s+|\s*$)/i);
    if (mConstato) return [{ grado: mConstato[1].trim(), nombreCompleto: mConstato[2].trim() }];
  }

  // "el Comisario ... da cuenta que el/la GRADO PNP NOMBRE, GRADO PNP NOMBRE, ...
  // y GRADO PNP NOMBRE se <verbo>". Formato más estable entre notas de falta y
  // de reincorporación: a diferencia del ASUNTO (que a veces omite "PNP"), este
  // párrafo siempre antepone "PNP" a cada nombre. El artículo (el/la/los/las)
  // solo suele preceder al primer efectivo de la lista; los demás (separados
  // por comas, y el último por "y") normalmente no lo llevan, así que aquí es
  // opcional en vez de obligatorio.
  const mBloque = norm.match(/da\s+cuenta\s+que\s+([\s\S]*?)\s+se\s+\w+/i);
  if (mBloque) {
    const personPattern = /(?:(?:el|la|los|las)\s+)?([A-Z0-9./]{1,8})\s+PNP\s+([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ]*(?:\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]+){0,4}?)(?=\s*,|\s+y\s+|\s*$)/g;
    const personas = [...mBloque[1].matchAll(personPattern)];
    if (personas.length) {
      return personas.map((m) => ({ grado: m[1].trim(), nombreCompleto: m[2].trim() }));
    }
  }

  // Admite "del", "de la", "de los", "de las" y también "de" sin artículo.
  // El nombre termina en coma/punto, justo antes de la siguiente mención
  // "NOTA INFORMATIVA", o al final del texto (partes sin puntuación ahí).
  const prosePattern = /\bde(?:l|\s+la|\s+los|\s+las)?\s+([A-Z0-9./]{1,8}\s+PNP\s+[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ]*(?:\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]+){0,5})(?=[.,]|\s+NOTA\s+INFORMATIVA|\s*$)/gi;
  const matches = [...norm.matchAll(prosePattern)];
  let best = null;
  let bestWordCount = -1;
  for (const m of matches) {
    const raw = m[1].trim();
    const idxPnp = raw.toUpperCase().indexOf("PNP");
    if (idxPnp === -1) continue;
    const nombreCompleto = raw.slice(idxPnp + 3).trim();
    // «de personal PNP perteneciente a esta Comisaría»: no es una persona.
    if (!/^[A-ZÁÉÍÓÚÑ]/.test(nombreCompleto)) continue;
    const wordCount = nombreCompleto.split(/\s+/).filter(Boolean).length;
    if (wordCount > bestWordCount) {
      bestWordCount = wordCount;
      best = { grado: raw.slice(0, idxPnp).trim(), nombreCompleto };
    }
  }
  return best ? [best] : [];
}

// Extracción estructurada por IA (reemplaza al parser por expresiones
// regulares como método principal): manda el texto crudo del PDF/OCR a la
// Edge Function "extraer-nota-informativa" y devuelve el resultado ya
// normalizado a la misma forma que devolvía parseNotaInformativa/
// parseReincorporacion, para no tener que tocar el resto de los llamadores.
// Si la llamada falla (red caída, IA sin configurar, etc.) el llamador cae
// de vuelta al parser por patrones como respaldo — nunca deja al oficial sin
// autocompletado por un error transitorio.
async function extraerDatosNotaIA(texto, tipo) {
  const { data, error } = await supabase.functions.invoke("extraer-nota-informativa", {
    body: { tipo, texto },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

// A partir del texto del rol de servicio y del nombre del investigado, la IA
// devuelve el puesto/servicio que tenía asignado ese día.
async function extraerPuestoRolIA(texto, persona, fecha) {
  const { data, error } = await supabase.functions.invoke("extraer-nota-informativa", {
    body: { tipo: "rol_servicio", texto, persona, fecha },
  });
  if (error) throw new Error(await mensajeErrorFuncion(error));
  if (data?.error) throw new Error(data.error);
  return data;
}

// Igual que autocompletarPuestoDesdeRol pero usando el rol ya guardado en la
// biblioteca para la fecha de la falta (no hace falta volver a subir el PDF).
async function resolverPuestoDesdeRolGuardado() {
  if ($("fArchivoRol").files[0]) return; // si subió un archivo manual, ese manda
  const statusEl = $("rolAutoStatus");
  const fechaFalta = $("fFechaFalta").value;
  const persona = `${$("fApellidos").value.trim()} ${$("fNombres").value.trim()}`.trim();
  if (!fechaFalta || !persona) return;
  const rol = rolParaFecha(state.rolesServicio, fechaFalta, $("fHoraFalta").value);
  if (!rol) {
    statusEl.classList.remove("hidden");
    statusEl.textContent = `No hay rol de servicio guardado para el ${formatDate(fechaFalta)}. Súbalo en la pestaña «Roles» o adjunte uno aquí.`;
    return;
  }
  if (!rol.texto_extraido) return;
  statusEl.classList.remove("hidden");
  statusEl.textContent = "Buscando el puesto en el rol guardado...";
  try {
    const r = await extraerPuestoRolIA(rol.texto_extraido, persona, fechaFalta);
    // Si mientras tanto cambió la fecha o la persona, este puesto ya no es el suyo.
    if ($("fFechaFalta").value !== fechaFalta || `${$("fApellidos").value.trim()} ${$("fNombres").value.trim()}`.trim() !== persona) return;
    aplicarResultadoRolIA(r, fechaFalta, rol.texto_extraido);
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudo consultar el rol guardado: " + (err.message || err);
  }
}

// Vuelca el resultado de la IA del rol en el campo de puesto + avisos. La fecha del rol
// sale de su encabezado (lib/rolesServicio.js); la que dé la IA solo si no se pudo leer.
function aplicarResultadoRolIA(r, fechaFalta, textoRol) {
  const statusEl = $("rolAutoStatus");
  const periodo = periodoDelRol(textoRol);
  const ini = periodo?.inicio || r?.fecha_rol_inicio || null;
  const fin = periodo?.fin || r?.fecha_rol_fin || ini;
  const sinFecha = ini ? "" : " ⚠ No se pudo leer la fecha del rol: verifique usted que sea el del día de la falta.";
  if (ini && !rolCorrespondeA({ fecha: ini, fecha_fin: fin }, fechaFalta, $("fHoraFalta").value)) {
    $("fPuestoRol").value = "";
    const rango = fin && fin !== ini ? `${formatDate(ini)} a ${formatDate(fin)}` : formatDate(ini);
    statusEl.textContent = `⚠ Ese rol es del ${rango} y la falta es del ${formatDate(fechaFalta)}. Use el rol de servicio de ese día.`;
    return;
  }
  const SIT = {
    falto: "⚠ Figura en «FALTOS AL SERVICIO» del rol.",
    descanso_medico: "⚠ Figura con DESCANSO MÉDICO — ¿corresponde imputar?",
    vacaciones: "⚠ Figura de VACACIONES — la ausencia podría estar justificada.",
    permiso: "⚠ Figura con PERMISO — la ausencia podría estar justificada.",
    franco: "⚠ Figura de FRANCO.",
    suspension: "⚠ Figura con SUSPENSIÓN TEMPORAL DEL SERVICIO.",
  };
  if (r?.puesto) {
    $("fPuestoRol").value = r.puesto;
    statusEl.textContent = `✓ Puesto detectado${ini ? ` (rol del ${formatDate(ini)})` : ""}: ${r.puesto}. Verifíquelo.${sinFecha}`;
  } else if (r?.encontrado && r?.situacion && SIT[r.situacion]) {
    $("fPuestoRol").value = "";
    statusEl.textContent = `${SIT[r.situacion]}${r.detalle_novedad ? " (" + r.detalle_novedad + ")" : ""}${sinFecha}`;
  } else {
    statusEl.textContent = "No se ubicó a esta persona en el rol de ese día. Escriba el puesto a mano si corresponde.";
  }
}

async function autocompletarPuestoDesdeRol(file) {
  if (!file) return;
  const statusEl = $("rolAutoStatus");
  statusEl.classList.remove("hidden");
  const persona = `${$("fApellidos").value.trim()} ${$("fNombres").value.trim()}`.trim();
  if (!persona) { statusEl.textContent = "Complete primero los apellidos y nombres del investigado."; return; }
  const fechaFalta = $("fFechaFalta").value;
  if (!fechaFalta) { statusEl.textContent = "Complete primero la fecha de la falta: el rol debe ser el de ESE día."; return; }
  try {
    const texto = esPdf(file)
      ? await extractPdfText(file, (m) => { statusEl.textContent = m; })
      : await extractImagenTextoConOcr(file, (m) => { statusEl.textContent = m; });
    statusEl.textContent = "Buscando el puesto en el rol con IA...";
    const r = await extraerPuestoRolIA(texto, persona, fechaFalta);
    if ($("fArchivoRol").files[0] !== file) return;
    aplicarResultadoRolIA(r, fechaFalta, texto);
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudo leer el rol de servicio: " + (err.message || err);
  }
}

function normalizarResultadoFaltaIA(ia) {
  const candidates = (ia.candidatos || []).map((c) => ({
    grado: (c.grado || "").trim(),
    apellidos: (c.apellidos || "").trim(),
    nombres: (c.nombres || "").trim(),
  }));
  const result = {
    numero_nota_falta: ia.numero_nota || undefined,
    fecha_falta: ia.fecha || undefined,
    hora_falta: ia.hora || undefined,
    oficial_constato: ia.oficial_constato || undefined,
    candidates,
  };
  if (candidates.length) {
    result.grado = candidates[0].grado;
    result.apellidos = candidates[0].apellidos;
    result.nombres = candidates[0].nombres;
  }
  return result;
}

function normalizarResultadoReincorporacionIA(ia) {
  const candidates = (ia.candidatos || []).map((c) => ({
    grado: (c.grado || "").trim(),
    apellidos: (c.apellidos || "").trim(),
    nombres: (c.nombres || "").trim(),
  }));
  return {
    numero_nota_reincorporacion: ia.numero_nota || undefined,
    numero_nota_falta_ref: ia.numero_nota_referencia || undefined,
    fecha_reincorporacion: ia.fecha || undefined,
    hora_reincorporacion: ia.hora || undefined,
    candidates,
  };
}

// ---------- Parser por patrones (respaldo si la extracción por IA falla) ----------
function parseNotaInformativa(text) {
  const norm = text.replace(/\s+/g, " ");
  const result = {};

  // El símbolo "N°" varía mucho al venir de OCR (N°, Nº, No, N*, o directo "N
  // 123..." sin símbolo), así que se acepta cualquiera de esas variantes.
  const mNumero = norm.match(/NOTA\s+INFORMATIVA\s+N[°ºo*]?\.?\s*([0-9]+)/i);
  if (mNumero) result.numero_nota_falta = mNumero[1];

  // El OCR a veces confunde la "O" de un mes con el dígito "0" (p. ej. "AGO"
  // sale como "AG0"), así que el patrón admite ambos y luego se normaliza.
  const mFecha = norm.match(/d[ií]a\s+(\d{1,2})\s*(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AG[O0]|SET|SEP|[O0]CT|N[O0]V|DIC)\s*(\d{4})/i);
  if (mFecha) {
    const dd = mFecha[1].padStart(2, "0");
    const mm = MESES_ABREV[mFecha[2].toUpperCase().replace(/0/g, "O")];
    result.fecha_falta = `${mFecha[3]}-${mm}-${dd}`;
  }

  // Hora en que se pasó lista y se constató la ausencia.
  const mHora = norm.match(/a\s+horas\s+(\d{1,2}:\d{2})\s*,?\s*constat[oó]/i);
  if (mHora) result.hora_falta = mHora[1];

  result.candidates = extractPersonCandidates(norm).map((c) => ({
    grado: c.grado,
    ...splitApellidosNombres(c.nombreCompleto),
  }));
  if (result.candidates.length) {
    result.grado = result.candidates[0].grado;
    result.apellidos = result.candidates[0].apellidos;
    result.nombres = result.candidates[0].nombres;
  }

  // El oficial que constató suele mencionarse justo antes de la palabra "constató".
  // "PNP" puede venir con punto ("TNTE PNP. RIOS...") o sin él ("CMDTE. PNP REYES...").
  const namePattern = /((?:[A-ZÁÉÍÓÚÑ.]{2,}\.?\s+){1,3}PNP\.?\s+[A-Z][A-Za-zÁÉÍÓÚÑáéíóúñ]*(?:\s+[A-Z][A-Za-zÁÉÍÓÚÑáéíóúñ]*){0,3})/g;
  const idxConstato = norm.search(/constat[oó]/i);
  if (idxConstato !== -1) {
    let bestOficial = null;
    let m;
    while ((m = namePattern.exec(norm))) {
      if (m.index < idxConstato) bestOficial = m[1];
      else break;
    }
    if (bestOficial) {
      result.oficial_constato = bestOficial.replace(/\s*\bPNP\b\.?\s*/i, " ").replace(/\s+/g, " ").trim();
    }
  }

  const oficialLista = oficialQuePasoLista(text);
  if (oficialLista) result.oficial_constato = oficialLista;
  const oficialCorr = oficialCorregidoDesdeTexto(text);
  if (oficialCorr) result.oficial_constato = oficialCorr;

  return result;
}

// Algunas Notas Informativas son una "Corrección de información" de otra: en
// el cuerpo repiten el párrafo original (con el dato equivocado) y luego
// aclaran, p. ej., que el oficial que dio cuenta de los faltos no fue el que
// figuraba, "debiendo consignarse al CAP. PNP X, quien se encontraba como
// Oficial de Permanencia". Tanto la IA como el parser por patrones leen el
// nombre del párrafo original; esta función detecta la corrección y devuelve
// el oficial correcto (mismo formato "GRADO. APELLIDOS Nombres", sin "PNP").
function oficialCorregidoDesdeTexto(texto) {
  const t = (texto || "").replace(/\s+/g, " ");
  if (!/correcci[oó]n|error\s+material|se\s+consign[oó]\s+de\s+manera\s+err[oó]nea/i.test(t)) return null;
  // El terminador no incluye "." a secas para no cortar en el punto de la
  // abreviatura del grado ("CAP.", "MY.", "TNTE."); se corta en coma, punto
  // y coma, o las palabras que suelen seguir al nombre.
  const patrones = [
    /debiendo\s+consignars?e\s+(?:a\s+|al\s+)?(.{3,80}?)(?:\s*[,;]|\s+quien|\s+como|\s+el\s+mismo|\s+siendo|$)/i,
    /siendo\s+lo\s+correcto\s+(?:el\s+|la\s+)?(.{3,80}?)(?:\s*[,;]|\s+quien|\s+como|$)/i,
    /lo\s+correcto\s+es\s+(?:el\s+|que\s+sea\s+)?(.{3,80}?)(?:\s*[,;]|\s+quien|\s+como|$)/i,
    /en\s+lugar\s+de\s+.+?\s+debe(?:r[ií]a)?\s+(?:decir|consignarse|ser)\s+(.{3,80}?)(?:\s*[,;]|\s+quien|$)/i,
  ];
  for (const re of patrones) {
    const m = t.match(re);
    // "PNP" puede venir pegado al apellido si el PDF se extrajo sin espacio
    // ("PNPQUISPE"), así que no se exige límite de palabra; y al limpiarlo se
    // quita también ese "PNP" pegado como prefijo del nombre.
    if (m && /PNP/i.test(m[1])) {
      return m[1].replace(/\s*\bPNP\b\.?\s*/i, " ").replace(/\bPNP\.?/i, "").replace(/\s+/g, " ").trim();
    }
  }
  return null;
}

function parseReincorporacion(text) {
  const norm = text.replace(/\s+/g, " ");
  const result = {};

  // El propio número de nota aparece primero; el número de la nota de falta
  // original referenciada en "REF." aparece como la segunda mención.
  const notaNumberMatches = [...norm.matchAll(/NOTA\s+INFORMATIVA\s+N[°ºo*]?\.?\s*([0-9]+)/gi)];
  if (notaNumberMatches[0]) result.numero_nota_reincorporacion = notaNumberMatches[0][1];
  if (notaNumberMatches[1]) result.numero_nota_falta_ref = notaNumberMatches[1][1];

  // Ancla en "se incorporó/incorporaron/reincorporó/reincorporaron" y acota el
  // tramo hasta "quien(es) se encontraba(n)", que es donde arranca la mención
  // de la falta ORIGINAL (con su propia fecha, que no debe confundirse con esta).
  const mActo = norm.match(/se\s+(?:re)?incorpor\w*([\s\S]*?)(?:quien(?:es)?\s+se\s+encontrab|$)/i);
  const tramo = mActo ? mActo[1] : norm;

  // El año puede venir abreviado a 2 dígitos (p. ej. "11AGO26"). El OCR a
  // veces confunde la "O" de un mes con el dígito "0" (p. ej. "AG0"), así que
  // el patrón admite ambos y luego se normaliza antes de buscar en el mapa.
  const mFecha = tramo.match(/(\d{1,2})\s*(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AG[O0]|SET|SEP|[O0]CT|N[O0]V|DIC)\s*(\d{2,4})/i);
  if (mFecha) {
    const dd = mFecha[1].padStart(2, "0");
    const mm = MESES_ABREV[mFecha[2].toUpperCase().replace(/0/g, "O")];
    let yyyy = mFecha[3];
    if (yyyy.length === 2) yyyy = (Number(yyyy) >= 70 ? "19" : "20") + yyyy;
    result.fecha_reincorporacion = `${yyyy}-${mm}-${dd}`;
  }

  const mHora = tramo.match(/(?:a\s+las|las)\s+(\d{1,2}:\d{2})/i);
  if (mHora) result.hora_reincorporacion = mHora[1];

  return result;
}

async function invocarCotejo(data) {
  const r = await supabase.functions.invoke("extraer-texto-vision", {
    body:{comparar:true,paginas:[{data,mediaType:"image/jpeg"}]}
  });
  if (r.error) throw new Error(await mensajeErrorFuncion(r.error));
  if (r.data?.error) throw new Error(r.data.error);
  return r.data;
}

async function cotejarAdjunto(input, reincorporacion) {
  const form = input.form;
  const panel = form.querySelector(reincorporacion ? "#rCotejo" : "#eCotejo");
  const estado = form.querySelector(reincorporacion ? "#reincAutoStatus" : "#eOcrEstado");
  const file = input.files[0];
  const campos = reincorporacion ? ["rFecha"] : ["eOficio","eHt","eDias"];
  panel.replaceChildren();
  for (const id of [...campos, ...(reincorporacion ? ["rNumero","rHora"] : [])]) {
    const el = form.querySelector("#" + id);
    if (el.dataset.lecturaArchivo === el.value) el.value = "";
    delete el.dataset.lecturaArchivo;
  }
  estado.textContent = "";
  if (!file) return;
  const vigente = () => input.isConnected && input.files[0] === file;
  const avisar = msg => { if (vigente()) estado.textContent = msg; };
  estado.classList.remove("hidden");
  avisar("Leyendo documento…");
  let encontrados = 0;
  const textos = [];
  try {
    await recorrerDocumento(file,file.name,{pdfjs:pdfjsLib,invocar:invocarCotejo,vigente,estado:avisar,
      revisarTexto: texto => textoPdfPareceIncompleto([texto]),
      recibir: pagina => {
        encontrados += mostrarCampos(pagina, campos, panel, form);
        if (reincorporacion) textos.push(pagina.digital ?? (pagina.glm || pagina.optico));
      }
    });
    if (!vigente()) return;
    if (reincorporacion && textos.some(Boolean)) {
      const texto = textos.join("\n\n");
      let datos;
      try { datos = normalizarResultadoReincorporacionIA(await extraerDatosNotaIA(texto, "reincorporacion")); }
      catch { datos = parseReincorporacion(texto); }
      if (!vigente()) return;
      for (const [id, valor] of [["rNumero",datos.numero_nota_reincorporacion],["rHora",datos.hora_reincorporacion]]) {
        const el = form.querySelector("#"+id);
        if (valor && !el.value) { el.value = valor; el.dataset.lecturaArchivo = el.value; }
      }
    }
    avisar(encontrados ? "Revise los valores de cada página y elija cuáles usar antes de guardar."
      : "Sin valores identificados para estos campos. Puede completarlos manualmente.");
  } catch (err) {
    avisar("Lectura incompleta. " + (err.message || "") + " Puede completar el formulario manualmente.");
  }
}

async function autocompletarDesdeArchivo(file) {
  const statusEl = $("pdfAutoStatus");
  pdfCandidates = [];
  renderCandidatesChecklist();
  // También la foto de la nota: antes solo se leía si era PDF.
  const pdf = esPdf(file);
  if (!file || !(pdf || /^image\//.test(file.type))) {
    statusEl.classList.add("hidden");
    return;
  }
  statusEl.textContent = pdf ? "Leyendo PDF..." : "Leyendo la foto...";
  statusEl.classList.remove("hidden");
  const vigente = () => $("fArchivoNota").files[0] === file;
  try {
    const avisar = (msg) => { if (vigente()) statusEl.textContent = msg; };
    const text = pdf ? await extractPdfText(file, avisar) : await extractImagenTextoConOcr(file, avisar);
    if (!vigente()) return;
    let data;
    try {
      statusEl.textContent = "Interpretando el contenido con IA...";
      data = normalizarResultadoFaltaIA(await extraerDatosNotaIA(text, "falta"));
    } catch (iaErr) {
      console.error("Extracción por IA falló, se usa el reconocimiento por patrones como respaldo:", iaErr);
      data = parseNotaInformativa(text);
    }
    if (!vigente()) return; // se eligió otro archivo o se cerró la ventana
    // Quien pasó lista ("da cuenta que el ALFZ. PNP ..., al pasar lista") manda
    // sobre la IA, que a veces toma al Comisario que da cuenta.
    const oficialLista = oficialQuePasoLista(text);
    if (oficialLista) data.oficial_constato = oficialLista;
    // Si es una Nota de "Corrección", el oficial que constató del párrafo
    // original está equivocado: la corrección es autoritativa y pisa lo que
    // haya extraído la IA o el parser (y lo que ya estuviera en el campo).
    const oficialCorr = oficialCorregidoDesdeTexto(text);
    if (oficialCorr) {
      data.oficial_constato = oficialCorr;
      $("fOficialConstato").value = oficialCorr;
      $("fOficialConstato").dataset.autofilled = "false";
    }
    if (data.grado && !$("fGrado").value) $("fGrado").value = data.grado;
    if (data.apellidos && !$("fApellidos").value) $("fApellidos").value = data.apellidos;
    if (data.nombres && !$("fNombres").value) $("fNombres").value = data.nombres;
    if (data.fecha_falta && !$("fFechaFalta").value) $("fFechaFalta").value = data.fecha_falta;
    if (data.numero_nota_falta && !$("fNumeroNotaFalta").value) $("fNumeroNotaFalta").value = data.numero_nota_falta;
    if (data.hora_falta && !$("fHoraFalta").value) $("fHoraFalta").value = data.hora_falta;
    if (data.oficial_constato && (!$("fOficialConstato").value || $("fOficialConstato").dataset.autofilled === "true")) {
      $("fOficialConstato").value = data.oficial_constato;
      $("fOficialConstato").dataset.autofilled = "false";
    }
    pdfCandidates = data.candidates || [];
    renderCandidatesChecklist();
    if (Object.keys(data).length) {
      let msg = "Datos autocompletados desde el archivo. Verifique antes de guardar (falta el código de infracción).";
      if (pdfCandidates.length > 1) {
        msg += ` Se detectaron ${pdfCandidates.length} efectivos en este archivo — revise la lista de abajo y desmarque los que no correspondan; se creará una nota para cada uno marcado.`;
      }
      statusEl.textContent = msg;
    } else {
      statusEl.textContent = "No se pudieron extraer datos del archivo. Complete el formulario manualmente.";
    }
  } catch (err) {
    console.error(err);
    if (!vigente()) return;
    reportarError("aviso", { mensaje: err?.message || String(err) });
    statusEl.textContent = `No se pudo leer el archivo automáticamente${err?.message ? `: ${err.message}` : "."} Complete el formulario manualmente si hace falta.`;
  }
}

$("btnBuscarEfectivo").addEventListener("click", async () => {
  const term = $("lookupCipDni").value.replace(/\D+/g, "");
  const resultEl = $("lookupResult");
  resultEl.classList.remove("hidden");
  if (!term) { resultEl.textContent = "Escriba el CIP o el DNI (solo números)."; return; }
  // Primero el padrón ya cargado; a la base solo si ahí no está (puede ser recién agregado).
  let encontrados = state.efectivos.filter((ef) => String(ef.cip || "") === term || String(ef.dni || "") === term);
  if (!encontrados.length) {
    const { data, error } = await supabase.from("efectivos").select("*").or(`cip.eq.${term},dni.eq.${term}`).limit(2);
    if (error) { resultEl.textContent = "No se pudo buscar. Compruebe su conexión."; return; }
    encontrados = data || [];
  }
  if (encontrados.length !== 1) {
    resultEl.textContent = encontrados.length
      ? "Hay más de un efectivo con ese número. Revíselos en la pestaña «Efectivos» o escriba el nombre a mano."
      : "No se encontró un efectivo con ese CIP/DNI.";
    return;
  }
  const data = encontrados[0];
  const { apellidos, nombres } = splitApellidosNombres(data.apellidos_nombres);
  $("fGrado").value = data.grado || "";
  $("fApellidos").value = apellidos;
  $("fNombres").value = nombres;
  resultEl.textContent = `Encontrado: ${data.grado || ""} ${data.apellidos_nombres || ""}`;
  verificarFaltaAbierta();
  void resolverPuestoDesdeRolGuardado();
});

$("fArchivoNota").addEventListener("change", (e) => {
  autocompletarDesdeArchivo(e.target.files[0]);
});
$("fArchivoRol").addEventListener("change", (e) => {
  autocompletarPuestoDesdeRol(e.target.files[0]);
});
// Al fijar la fecha de la falta (o cambiar de investigado), si NO se adjuntó un
// rol manual, se usa el rol de esa fecha ya guardado en la biblioteca.
$("fFechaFalta").addEventListener("change", () => { void resolverPuestoDesdeRolGuardado(); });
$("fHoraFalta").addEventListener("change", () => { void resolverPuestoDesdeRolGuardado(); });
$("fApellidos").addEventListener("blur", () => { void resolverPuestoDesdeRolGuardado(); });

$("notaForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("notaFormError");
  errEl.classList.add("hidden");

  const oficialConstatoTexto = $("fOficialConstato").value.trim() || null;
  const compartido = {
    fecha_falta: $("fFechaFalta").value,
    numero_nota_falta: $("fNumeroNotaFalta").value.trim(),
    hora_falta: $("fHoraFalta").value || null,
    codigo_infraccion: codigoParaGuardar($("fCodigoInfraccion").value),
    oficial_constato: oficialConstatoTexto,
    // Se resuelve y guarda ya en la creación (mismo emparejamiento que usa
    // el resto de la app): es lo que la política de RLS usa para decidir
    // qué notas puede ver cada oficial, así que sin esto la nota quedaría
    // invisible para el propio oficial que constató la falta.
    oficial_constato_cip: buscarOficialConstato(oficialConstatoTexto, state.efectivos)?.cip || null,
    created_by: state.session.user.id,
  };

  if (compartido.codigo_infraccion === null) return;

  const [fechaMal] = problemasDeFechas(compartido);
  if (fechaMal) { errEl.textContent = `${fechaMal.texto} Revísela.`; errEl.classList.remove("hidden"); return; }

  const personas = [{
    grado: $("fGrado").value.trim(),
    apellidos: $("fApellidos").value.trim(),
    nombres: $("fNombres").value.trim(),
  }];

  if (pdfCandidates.length > 1) {
    document.querySelectorAll("#multiplesEfectivosList .multi-efectivo-row").forEach((row) => {
      if (!row.querySelector(".multiCheck").checked) return;
      personas.push({
        grado: row.querySelector(".multiGrado").value.trim(),
        apellidos: row.querySelector(".multiApellidos").value.trim(),
        nombres: row.querySelector(".multiNombres").value.trim(),
      });
    });
  }

  // El CIP/DNI del investigado se guarda ya en la nota, con el padrón que solo
  // el admin (quien crea las notas) tiene cargado. Así la Orden de Sanción se
  // puede generar después sin volver a consultar el padrón completo.
  const puestoRol = $("fPuestoRol").value.trim() || null;
  const payloads = personas.map((p) => {
    const ef = ubicarInvestigado(p, state.efectivos)?.efectivo;
    return { ...compartido, ...p, investigado_cip: ef?.cip || null, investigado_dni: ef?.dni || null, puesto_rol: puestoRol };
  });

  const btn = e.target.querySelector("button[type=submit]");
  ocuparBoton(btn, true, "Guardando...");
  try {
    const { data: inserted, error } = await supabase
      .from("notas_informativas")
      .insert(payloads)
      .select();

    if (error) { errEl.textContent = "Error: " + error.message; errEl.classList.remove("hidden"); return; }

    const file = $("fArchivoNota").files[0];
    if (file && inserted?.length) {
      const path = rutaDeSubida(inserted[0].id, file.name);
      const { error: upErr } = await supabase.storage.from("notas").upload(path, file);
      const { error: linkErr } = upErr ? { error: upErr } : await supabase.from("notas_informativas")
        .update({ archivo_nota_path: path, archivo_nota_nombre: file.name })
        .in("id", inserted.map((n) => n.id));
      // La nota ya quedó guardada: solo falta su PDF. Antes esto fallaba en silencio.
      if (linkErr) toast(`La nota se guardó, pero su archivo no se pudo adjuntar (${linkErr.message || "error de red"}). Adjúntelo desde el expediente, en «Corregir o completar las notas».`, "error", 12000);
    }

    toast(inserted?.length > 1 ? `Se registraron ${inserted.length} notas.` : "Nota registrada.", "ok");
    pdfCandidates = [];
    closeModal();
    loadNotas({ renovar: true });
  } finally {
    ocuparBoton(btn, false);
  }
});

// Los tres lotes de PDF (faltas, continúan faltos y reincorporaciones) suben igual.
const subirANotas = async (ruta, archivo) => (await supabase.storage.from("notas").upload(ruta, archivo)).error;
function avisarArchivosNoSubidos(fallidos) {
  const aviso = avisoArchivosNoSubidos(fallidos);
  if (aviso) toast(aviso);
}

// ---------- Reincorporación desde PDF (uno o varios archivos) ----------
let reincLoteFilas = [];

// Sin espacios: así "ESPINARCALLAHUA Arturo" (PDF) coincide con "ESPINAR CALLAHUA Arturo".
function normalizarNombre(apellidos, nombres) {
  return claveNombre(apellidos, nombres);
}

// Empareja primero por el N.º de la nota de falta original (campo REF. del PDF
// de reincorporación) porque es exacto; si no está disponible, cae al nombre.
// Si varias notas pendientes comparten ese N.º (falta grupal con varios
// efectivos aún no reincorporados), se desambigua por nombre entre ellas:
// primero por nombre completo exacto, y si no coincide (el PDF de
// reincorporación a veces abrevia u omite el segundo nombre, o lo escribe con
// una variante como "Patrick" vs "Patrik") por apellidos exactos únicamente,
// que rara vez varían entre ambos documentos.
// El REF. de una nota de "sigue faltando" apunta al N.º de la nota de falta
// ORIGINAL — un dato mucho más confiable que el nombre para encontrar el
// expediente correcto (sobre todo con reincidentes: la misma persona puede
// tener varios expedientes YA CERRADOS, y adivinar por nombre podría pegar la
// nota en el episodio equivocado). La IA de extracción solo saca este N.º
// para tipo "reincorporacion" (así está su instrucción), así que aquí se
// extrae por patrón directo del texto: el N.º de esta nota es la primera
// mención de "NOTA INFORMATIVA N°", el REF. es la segunda.
function extraerNumeroReferencia(text) {
  const matches = [...(text || "").replace(/\s+/g, " ").matchAll(/NOTA\s+INFORMATIVA\s+N[°ºo*]?\.?\s*([0-9]+)/gi)];
  return matches[1]?.[1] || null;
}

// A diferencia de buscarNotaPendiente (que solo mira expedientes abiertos,
// correcto para Reincorporación), "Continúan faltos" también debe poder
// registrarse sobre un expediente que YA se cerró mientras tanto (Hans puede
// subir el seguimiento de un día intermedio después de haber cerrado el caso
// con la reincorporación). Si el REF. coincide con un N.º de nota de falta
// en todo el historial (abierto o cerrado), se usa ese — pero una nota de
// falta grupal reporta a VARIAS personas bajo el mismo N.º (una fila por
// efectivo), así que si el número solo no alcanza para desambiguar, se
// desambigua por nombre DENTRO de ese grupo (nunca contra todo el
// historial, para no pegar el seguimiento al tocayo de otro expediente). Si
// no hay REF. o nada de esto resuelve, se cae al comportamiento de siempre
// (solo pendientes, por nombre).
function buscarNotaPorSeguimiento(numeroFaltaRef, candidate) {
  if (numeroFaltaRef) {
    const porNumero = state.notas.filter((n) => mismoNumeroNota(n.numero_nota_falta, numeroFaltaRef));
    if (porNumero.length === 1) return porNumero[0];
    if (porNumero.length > 1 && candidate) {
      const objetivo = normalizarNombre(candidate.apellidos, candidate.nombres);
      const exactos = porNumero.filter((n) => normalizarNombre(n.apellidos, n.nombres) === objetivo);
      if (exactos.length === 1) return exactos[0];
      const apellidosCand = claveNombre(candidate.apellidos);
      const porApellidos = porNumero.filter((n) => claveNombre(n.apellidos) === apellidosCand);
      if (porApellidos.length === 1) return porApellidos[0];
    }
  }
  return buscarNotaPendiente(numeroFaltaRef, candidate);
}

// Personas de una nota de falta sin el oficial que pasó lista (ver
// sinElOficial en lib/nombresNota.js). Si no queda nadie, una fila vacía
// para que el usuario la complete antes de guardar.
function listaSinElOficial(candidates, doc, norm) {
  const lista = (candidates && candidates.length)
    ? candidates
    : [{ grado: doc.grado || "", apellidos: doc.apellidos || "", nombres: doc.nombres || "" }];
  const quedan = sinElOficial(lista, doc.oficial_constato, norm);
  return quedan.length ? quedan : [{ grado: "", apellidos: "", nombres: "" }];
}

// La regla vive en lib/nombresNota.js (elegirNotaPendiente), con sus pruebas.
function buscarNotaPendiente(numeroFaltaRef, candidate, fechaReincorporacion = "") {
  return elegirNotaPendiente(state.notas, numeroFaltaRef, candidate, fechaReincorporacion);
}

function renderReincLoteList() {
  const el = $("rlLista");
  if (!reincLoteFilas.length) { el.innerHTML = ""; return; }
  el.innerHTML = reincLoteFilas.map((f) => {
    const nombreLinea = f.candidate
      ? escapeHtml(nombreInvestigadoVisible(f.candidate, true))
      : "No se detectó un efectivo en este archivo";
    const ya = f.yaReincorporada;
    const yaTexto = ya
      ? `${escapeHtml(formatDate(ya.nota.fecha_reincorporacion))}${ya.nota.numero_nota_reincorporacion ? ` con la nota N.º ${escapeHtml(ya.nota.numero_nota_reincorporacion)}` : ""} (falta del ${escapeHtml(formatDate(ya.nota.fecha_falta))})`
      : "";
    const pill = f.nota
      ? `<span class="pill pill-yes">Nota encontrada${f.matchPor === "numero" ? " (por N.º de nota)" : " (por nombre)"} — falta ${formatDate(f.nota.fecha_falta)} · N.º ${escapeHtml(f.nota.numero_nota_falta || "-")}</span>`
      : ya
        ? (ya.mismaNota
          ? `<span class="pill pill-info">Ya registrada con esta misma nota: reincorporación del ${yaTexto} — no hace falta volver a registrarla</span>`
          : `<span class="pill pill-warning">Ya figura reincorporado el ${yaTexto} — no queda una falta pendiente que actualizar</span>`)
        : `<span class="pill pill-no">No se encontró una nota pendiente que corresponda</span>`;
    return `
      <div class="multi-efectivo-row">
        <label class="checkbox-row"><input type="checkbox" class="rlCheck" ${f.nota ? "checked" : "disabled"} /></label>
        <div class="value" style="flex:1">
          <div>${nombreLinea} <span class="muted small">(${escapeHtml(f.file.name)})</span></div>
          <div style="display:flex; gap:8px; margin-top:6px">
            <input type="date" class="rlFechaRow" value="${escapeHtml(f.fecha_reincorporacion)}" style="flex:1" />
            <input type="time" class="rlHoraRow" value="${escapeHtml(f.hora_reincorporacion)}" style="flex:1" />
            <input type="text" class="rlNumeroRow" value="${escapeHtml(f.numero_nota_reincorporacion)}" placeholder="N.º nota de reincorporación" style="flex:1" />
          </div>
          ${pill}
          ${f.aviso ? `<p class="error small" style="margin:6px 0 0">⚠ ${escapeHtml(f.aviso)}</p>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

$("btnReincorporacionLote").addEventListener("click", () => {
  $("rlArchivo").value = "";
  $("rlStatus").classList.add("hidden");
  $("rlError").classList.add("hidden");
  reincLoteFilas = [];
  renderReincLoteList();
  $("modalReincorporacionLote").classList.remove("hidden");
});
$("btnCerrarModalReinc").addEventListener("click", closeReincLoteModal);
$("btnCancelarReincLote").addEventListener("click", closeReincLoteModal);
function closeReincLoteModal() { $("modalReincorporacionLote").classList.add("hidden"); }

$("rlArchivo").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  const statusEl = $("rlStatus");
  reincLoteFilas = [];
  renderReincLoteList();
  if (!files.length) {
    statusEl.classList.add("hidden");
    return;
  }
  statusEl.textContent = `Leyendo ${files.length} archivo(s)...`;
  statusEl.classList.remove("hidden");
  try {
    const filas = [];
    for (const file of files) {
      if (!esPdf(file)) { toast(`${file.name}: no es un PDF, no se leyó.`); continue; }
      let text;
      try {
        text = await extractPdfText(file, (msg) => { statusEl.textContent = `${file.name}: ${msg}`; });
      } catch (err) {
        // Un archivo que no se pudo leer no debe frenar a los demás del lote.
        toast(`${file.name}: ${err.message || err}`, "error", 12000);
        continue;
      }
      const norm = text.replace(/\s+/g, " ");
      let doc, candidates;
      try {
        statusEl.textContent = `${file.name}: interpretando el contenido con IA...`;
        const ia = normalizarResultadoReincorporacionIA(await extraerDatosNotaIA(text, "reincorporacion"));
        doc = ia;
        candidates = ia.candidates;
      } catch (iaErr) {
        console.error("Extracción por IA falló, se usa el reconocimiento por patrones como respaldo:", iaErr);
        doc = parseReincorporacion(text);
        candidates = extractPersonCandidates(norm).map((c) => ({ grado: c.grado, ...splitApellidosNombres(c.nombreCompleto) }));
      }
      // La IA y el lector por patrones a veces se saltan a alguien cuando la lista
      // viene sin coma entre uno y otro ("... Marcos R.P S2 PNP MENDOZA ...").
      // Se completa con quienes el propio texto nombra como "GRADO PNP APELLIDOS
      // Nombres" en el párrafo de los reincorporados: así nadie queda fuera.
      // También se leen los del ASUNTO: hay notas cuyo cuerpo nombra a otro efectivo por error de
      // copia (07/12/2026) y entonces no se encontraba a los que de verdad se reincorporaron.
      const leidos = reincorporadosDeLaNota(norm);
      candidates = completarCandidatos(candidates, leidos.personas);
      const nombres = (lista) => lista.map((p) => `${p.grado} ${p.apellidos}`).join(", ");
      const aviso = leidos.soloAsunto.length || leidos.soloCuerpo.length
        ? `En esta nota el ASUNTO y el párrafo I no nombran a las mismas personas${leidos.soloAsunto.length ? ` (solo en el ASUNTO: ${nombres(leidos.soloAsunto)})` : ""}${leidos.soloCuerpo.length ? ` (solo en el párrafo I: ${nombres(leidos.soloCuerpo)})` : ""}. Verifique con el documento a quién corresponde antes de guardar.`
        : "";
      const base = {
        file,
        fecha_reincorporacion: doc.fecha_reincorporacion || "",
        numero_nota_reincorporacion: doc.numero_nota_reincorporacion || "",
        hora_reincorporacion: doc.hora_reincorporacion || "",
        aviso,
      };
      if (candidates.length) {
        for (const candidate of candidates) {
          let nota = buscarNotaPendiente(doc.numero_nota_falta_ref, candidate, base.fecha_reincorporacion);
          // Dos filas del lote nunca cierran la misma falta (p. ej. el mismo PDF subido dos veces).
          if (nota && filas.some((f) => f.nota?.id === nota.id)) nota = null;
          // Sin falta pendiente: ¿es que ya se le registró la reincorporación?
          const yaReincorporada = nota ? null : buscarReincorporada(state.notas, candidate, { numeroNota: base.numero_nota_reincorporacion, fecha: base.fecha_reincorporacion });
          filas.push({ ...base, candidate, nota, yaReincorporada, matchPor: nota && doc.numero_nota_falta_ref && mismoNumeroNota(nota.numero_nota_falta, doc.numero_nota_falta_ref) ? "numero" : "nombre" });
        }
      } else {
        const nota = buscarNotaPendiente(doc.numero_nota_falta_ref, null, base.fecha_reincorporacion);
        filas.push({ ...base, candidate: null, nota, matchPor: "numero" });
      }
    }
    reincLoteFilas = filas;
    renderReincLoteList();

    const encontrados = filas.filter((f) => f.nota).length;
    const yaRegistrados = filas.filter((f) => !f.nota && f.yaReincorporada).length;
    statusEl.textContent = `Se procesaron ${files.length} archivo(s): ${encontrados} de ${filas.length} coinciden con notas pendientes de reincorporación${yaRegistrados ? ` y ${yaRegistrados} ya estaban reincorporados` : ""}. Verifique antes de guardar.`;
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudieron leer algunos archivos automáticamente.";
  }
});

$("btnGuardarReincLote").addEventListener("click", async (e) => {
  const errEl = $("rlError");
  errEl.classList.add("hidden");
  const btnLote = e.currentTarget;

  const rows = [...document.querySelectorAll("#rlLista .multi-efectivo-row")];
  const seleccionados = rows
    .map((row, i) => ({ row, fila: reincLoteFilas[i] }))
    .filter(({ row, fila }) => row.querySelector(".rlCheck").checked && fila?.nota);

  if (!seleccionados.length) {
    errEl.textContent = "No hay notas coincidentes seleccionadas para actualizar.";
    errEl.classList.remove("hidden");
    return;
  }

  for (const { row, fila } of seleccionados) {
    const fecha = row.querySelector(".rlFechaRow").value;
    const numero = row.querySelector(".rlNumeroRow").value.trim();
    if (!fecha || !numero) {
      errEl.textContent = `Complete fecha y N.º de nota para ${nombreInvestigadoVisible(fila.nota)}.`;
      errEl.classList.remove("hidden");
      return;
    }
    const hora = row.querySelector(".rlHoraRow").value || null;
    const motivo = errorReincorporacion(fila.nota, { fecha, hora, numero }, state.notas)
      || problemaAlCambiar(fila.nota, { fecha_reincorporacion: fecha, hora_reincorporacion: hora });
    if (motivo) {
      errEl.textContent = `${nombreInvestigadoVisible(fila.nota)}: ${motivo} Desmarque esa fila o corrija los datos.`;
      errEl.classList.remove("hidden");
      return;
    }
  }

  ocuparBoton(btnLote, true, "Guardando...");
  try {
  const { subidos, fallidos } = await subirUnaVez(seleccionados.map(({ fila }) => fila.file), "lote", subirANotas);

  const sinGuardar = [];
  let ultimoError = null;
  for (const { row, fila } of seleccionados) {
    const fecha = row.querySelector(".rlFechaRow").value;
    const numero = row.querySelector(".rlNumeroRow").value.trim();
    const hora = row.querySelector(".rlHoraRow").value || null;
    const archivo = subidos.get(fila.file);
    let codigo_infraccion;
    if (!fila.nota.codigo_infraccion) {
      const sugerido = sugerirCodigoInfraccion(horasAusente({ ...fila.nota, fecha_reincorporacion: fecha, hora_reincorporacion: hora }));
      if (sugerido) codigo_infraccion = sugerido;
    }
    const { error } = await supabase.from("notas_informativas").update({
      fecha_reincorporacion: fecha,
      numero_nota_reincorporacion: numero,
      hora_reincorporacion: hora,
      ...(codigo_infraccion ? { codigo_infraccion } : {}),
      ...(archivo ? { archivo_reincorporacion_path: archivo.path, archivo_reincorporacion_nombre: archivo.nombre } : {}),
    }).eq("id", fila.nota.id);
    if (error) {
      ultimoError = error;
      sinGuardar.push(Object.assign(fila, { fecha_reincorporacion: fecha, numero_nota_reincorporacion: numero, hora_reincorporacion: hora || "" }));
    }
  }

  const guardadas = seleccionados.length - sinGuardar.length;
  if (guardadas) toast(guardadas === 1 ? "Reincorporación registrada." : `Se registraron ${guardadas} reincorporaciones.`, "ok");
  avisarArchivosNoSubidos(fallidos);
  loadNotas({ renovar: true });
  if (sinGuardar.length) {
    // La ventana sigue abierta solo con las que faltan, para reintentar.
    reincLoteFilas = sinGuardar;
    renderReincLoteList();
    errEl.textContent = `No se pudieron guardar las de la lista (${ultimoError.message}). Vuelva a intentarlo.`;
    errEl.classList.remove("hidden");
    return;
  }
  reincLoteFilas = [];
  closeReincLoteModal();
  } finally {
    ocuparBoton(btnLote, false);
  }
});

// ---------- Continúan faltos (nota de "sigue faltando" de un día intermedio) ----------
// A diferencia de "Faltas (PDF grupal)" (que crea una nota nueva) y de
// "Reincorporación" (que la cierra), esta opción es explícita para el caso de
// en medio: la persona YA tiene una nota abierta y este PDF solo confirma que
// sigue faltando. No crea ni cierra nada — solo agrega una entrada a
// `seguimiento_faltas` de la nota abierta, para que el Informe Administrativo
// pueda citar el N.º de nota real de ese día si la ausencia llega a escalar.
let continuanFaltosLoteFilas = [];

function renderContinuanFaltosLoteList() {
  const el = $("cfLista");
  if (!continuanFaltosLoteFilas.length) { el.innerHTML = ""; return; }
  el.innerHTML = continuanFaltosLoteFilas.map((f) => {
    const nombreLinea = f.candidate
      ? escapeHtml(nombreInvestigadoVisible(f.candidate, true))
      : "No se detectó un efectivo en este archivo";
    const pill = f.nota
      ? `<span class="pill pill-yes">Expediente encontrado (${f.nota.fecha_reincorporacion ? "ya reincorporado, se agrega igual al historial" : "abierto"}) — falta desde ${formatDate(f.nota.fecha_falta)} · N.º ${escapeHtml(f.nota.numero_nota_falta || "-")}</span>`
      : `<span class="pill pill-no">No se encontró un expediente que corresponda a esta persona — no se puede registrar</span>`;
    return `
      <div class="multi-efectivo-row">
        <label class="checkbox-row"><input type="checkbox" class="cfCheck" ${f.nota ? "checked" : "disabled"} /></label>
        <div class="value" style="flex:1">
          <div>${nombreLinea} <span class="muted small">(${escapeHtml(f.file.name)})</span></div>
          <div style="display:flex; gap:8px; margin-top:6px">
            <input type="date" class="cfFechaRow" value="${escapeHtml(f.fecha)}" style="flex:1" />
            <input type="text" class="cfNumeroRow" value="${escapeHtml(f.numero_nota)}" placeholder="N.º de nota" style="flex:1" />
            <input type="text" class="cfOficialRow" value="${escapeHtml(f.oficial_constato)}" placeholder="Quién pasó revista" style="flex:1" />
          </div>
          ${pill}
        </div>
      </div>
    `;
  }).join("");
}

$("btnContinuanFaltosLote")?.addEventListener("click", () => {
  $("cfArchivo").value = "";
  $("cfStatus").classList.add("hidden");
  $("cfError").classList.add("hidden");
  continuanFaltosLoteFilas = [];
  renderContinuanFaltosLoteList();
  $("modalContinuanFaltosLote").classList.remove("hidden");
});
$("btnCerrarModalContinuanFaltos")?.addEventListener("click", closeContinuanFaltosLoteModal);
$("btnCancelarContinuanFaltosLote")?.addEventListener("click", closeContinuanFaltosLoteModal);
function closeContinuanFaltosLoteModal() { $("modalContinuanFaltosLote").classList.add("hidden"); }

$("cfArchivo")?.addEventListener("change", async (e) => {
  const files = [...e.target.files];
  const statusEl = $("cfStatus");
  continuanFaltosLoteFilas = [];
  renderContinuanFaltosLoteList();
  if (!files.length) { statusEl.classList.add("hidden"); return; }
  statusEl.textContent = `Leyendo ${files.length} archivo(s)...`;
  statusEl.classList.remove("hidden");
  try {
    const filas = [];
    for (const file of files) {
      if (!esPdf(file)) { toast(`${file.name}: no es un PDF, no se leyó.`); continue; }
      let text;
      try {
        text = await extractPdfText(file, (msg) => { statusEl.textContent = `${file.name}: ${msg}`; });
      } catch (err) {
        // Un archivo que no se pudo leer no debe frenar a los demás del lote.
        toast(`${file.name}: ${err.message || err}`, "error", 12000);
        continue;
      }
      const norm = text.replace(/\s+/g, " ");
      let doc, candidates;
      try {
        statusEl.textContent = `${file.name}: interpretando el contenido con IA...`;
        doc = normalizarResultadoFaltaIA(await extraerDatosNotaIA(text, "falta"));
        candidates = doc.candidates;
      } catch (iaErr) {
        console.error("Extracción por IA falló, se usa el reconocimiento por patrones como respaldo:", iaErr);
        doc = parseNotaInformativa(text);
        candidates = (doc.candidates && doc.candidates.length)
          ? doc.candidates
          : extractPersonCandidates(norm).map((c) => ({ grado: c.grado, ...splitApellidosNombres(c.nombreCompleto) }));
      }
      const numeroRef = extraerNumeroReferencia(text);
      // Quien pasó revista manda sobre la IA (que a veces toma al Comisario).
      const oficialLista = oficialQuePasoLista(text);
      if (oficialLista) doc.oficial_constato = oficialLista;
      const base = {
        file,
        fecha: doc.fecha_falta || "",
        numero_nota: doc.numero_nota_falta || "",
        oficial_constato: doc.oficial_constato || "",
      };
      const lista = listaSinElOficial(candidates, doc, norm);
      for (const c of lista) {
        const candidate = { grado: (c.grado || "").trim(), apellidos: (c.apellidos || "").trim(), nombres: (c.nombres || "").trim() };
        const nota = buscarNotaPorSeguimiento(numeroRef, candidate.apellidos ? candidate : null);
        filas.push({ ...base, candidate: candidate.apellidos ? candidate : null, nota });
      }
    }
    continuanFaltosLoteFilas = filas;
    renderContinuanFaltosLoteList();
    const encontrados = filas.filter((f) => f.nota).length;
    statusEl.textContent = `Se procesaron ${files.length} archivo(s): ${encontrados} de ${filas.length} coinciden con un expediente abierto. Verifique antes de guardar.`;
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudieron leer algunos archivos automáticamente.";
  }
});

$("btnGuardarContinuanFaltosLote")?.addEventListener("click", async (e) => {
  const errEl = $("cfError");
  errEl.classList.add("hidden");
  const btnLote = e.currentTarget;

  const rows = [...document.querySelectorAll("#cfLista .multi-efectivo-row")];
  const seleccionados = rows
    .map((row, i) => ({ row, fila: continuanFaltosLoteFilas[i] }))
    .filter(({ row, fila }) => row.querySelector(".cfCheck").checked && fila?.nota);

  if (!seleccionados.length) {
    errEl.textContent = "No hay expedientes coincidentes seleccionados para registrar.";
    errEl.classList.remove("hidden");
    return;
  }
  for (const { row, fila } of seleccionados) {
    const fecha = row.querySelector(".cfFechaRow").value;
    const numero = row.querySelector(".cfNumeroRow").value.trim();
    const motivo = !fecha || !numero ? "Complete la fecha y el N.º de nota." : problemaDeContinuacion(fila.nota, fecha);
    if (motivo) {
      errEl.textContent = `${nombreInvestigadoVisible(fila.nota)}: ${motivo}`;
      errEl.classList.remove("hidden");
      return;
    }
  }

  ocuparBoton(btnLote, true, "Guardando...");
  try {
    // Cada PDF se sube una sola vez (puede cubrir a varias personas del mismo
    // grupo) y el path se guarda en la entrada de seguimiento de cada quien,
    // para que el Informe Administrativo pueda incluirlo en el ZIP de anexos.
    const { subidos, fallidos } = await subirUnaVez(seleccionados.map(({ fila }) => fila.file), "seguimiento", subirANotas);

    // Se acumula en memoria por nota (no se relee de la base entre vueltas):
    // si varias filas seleccionadas apuntan al MISMO expediente (p. ej. tres
    // "Continúan faltos" distintos de la misma persona, subidos juntos), cada
    // una debe sumarse a lo que ya llevan las anteriores de esta misma tanda,
    // no partir de "fila.nota.seguimiento_faltas" desactualizado -- si no, el
    // último UPDATE pisa a los anteriores y se pierden todas las entradas
    // menos la última (bug real encontrado 2026-09-15: así se perdieron 2 de
    // 3 registros de un mismo efectivo).
    const acumulado = new Map();
    for (const { row, fila } of seleccionados) {
      const fecha = row.querySelector(".cfFechaRow").value;
      const numero = row.querySelector(".cfNumeroRow").value.trim();
      const oficial = row.querySelector(".cfOficialRow").value.trim();
      const base = acumulado.get(fila.nota.id) || fila.nota.seguimiento_faltas;
      acumulado.set(fila.nota.id, agregarSeguimiento(base, { fecha, numero_nota: numero, oficial_constato: oficial, archivo: subidos.get(fila.file) }));
      Object.assign(fila, { fecha, numero_nota: numero, oficial_constato: oficial }); // lo corregido a mano, por si hay que reintentar
    }

    const sinGuardar = new Map();
    for (const [notaId, entradas] of acumulado) {
      const { error } = await supabase.from("notas_informativas").update({ seguimiento_faltas: entradas }).eq("id", notaId);
      if (error) sinGuardar.set(notaId, error);
    }
    const guardados = acumulado.size - sinGuardar.size;
    if (guardados) toast(`Seguimiento registrado en ${guardados} expediente(s).`, "ok");
    avisarArchivosNoSubidos(fallidos);
    loadNotas({ renovar: true });
    if (sinGuardar.size) {
      // La ventana sigue abierta solo con lo que falta, para reintentar.
      continuanFaltosLoteFilas = seleccionados.map(({ fila }) => fila).filter((f) => sinGuardar.has(f.nota.id));
      renderContinuanFaltosLoteList();
      errEl.textContent = `No se pudieron guardar los de la lista (${[...sinGuardar.values()][0].message}). Vuelva a intentarlo.`;
      errEl.classList.remove("hidden");
      return;
    }
    continuanFaltosLoteFilas = [];
    closeContinuanFaltosLoteModal();
  } finally {
    ocuparBoton(btnLote, false);
  }
});

// ---------- Faltas desde PDF (uno o varios archivos), en lote ----------
// Equivalente a la reincorporación en lote, pero para el inicio del trámite:
// cada PDF de nota de falta -- uno por efectivo o uno grupal con varios --
// crea una nota nueva por cada efectivo. El código de infracción se completa
// después, en cada expediente (depende del tiempo ausente, que aún no se sabe).
let faltasLoteFilas = [];

// ¿Ya hay una nota para esta persona con este mismo N.º de nota de falta, o
// que siga abierta (todavía no se reincorpora)? Evita duplicar si el mismo
// PDF grupal se sube dos veces, si la falta ya se registró a mano, o —el caso
// más importante— si la persona SIGUE faltando y la unidad emite una nota
// nueva cada día para el mismo hecho (con N.º distinto cada vez). Mientras no
// se reincorpore, cualquier "falta" nueva de esa persona es la MISMA ausencia
// que continúa, nunca una segunda: crear otra nota ahí perdería la fecha/hora
// de inicio real y el código de infracción (L21/L24/G39/MG32) saldría mal
// cuando por fin regrese. Sin N.º y ya reincorporada, cualquier nota previa de
// esa persona igual cuenta como posible duplicado (se marca para que el
// oficial decida).
function faltaYaRegistrada(numeroNotaFalta, candidate) {
  if (!candidate || !candidate.apellidos) return null;
  const objetivo = normalizarNombre(candidate.apellidos, candidate.nombres);
  const apellidosObj = claveNombre(candidate.apellidos);
  return state.notas.find((n) => {
    const mismoNombre = normalizarNombre(n.apellidos, n.nombres) === objetivo ||
      (!candidate.nombres && claveNombre(n.apellidos) === apellidosObj);
    if (!mismoNombre) return false;
    if (!n.fecha_reincorporacion) return true;
    if (numeroNotaFalta && n.numero_nota_falta) return mismoNumeroNota(n.numero_nota_falta, numeroNotaFalta);
    return true;
  }) || null;
}

// Texto del aviso cuando una fila del lote NO es una falta nueva sino el
// seguimiento de un expediente que ya existe (ver lib/seguimiento.js).
function pillNoNuevaHtml(noNueva) {
  const origen = noNueva.nota
    ? `expediente N.º ${escapeHtml(noNueva.nota.numero_nota_falta || "-")} (falta del ${escapeHtml(formatDate(noNueva.nota.fecha_falta))})`
    : noNueva.fila
      ? `expediente de la nota N.º ${escapeHtml(noNueva.fila.numero_nota_falta || "-")} de este mismo lote`
      : "";
  const texto = {
    reincorporacion: `Este N.º ya está registrado como la reincorporación del ${origen} — no es una falta nueva, no se creará una nota`,
    seguimiento: `Este N.º ya está registrado como «Continúan faltos» del ${origen} — no es una falta nueva, no se creará una nota`,
    continuacion: `Es un «Continúa faltando» del ${origen}: se agregará a «Continúan faltos» de ese expediente (no crea una nota nueva)`,
    continua_sin_madre: `Dice que continúa faltando, pero no hay un expediente abierto de esta persona al que agregarlo. Registre primero su falta original; márquelo solo si de verdad es una falta nueva`,
    repetida_en_lote: `Ya viene antes en este mismo lote (${origen}) — no se creará dos veces`,
  }[noNueva.motivo];
  const clase = noNueva.motivo === "continuacion" ? "pill-info" : "pill-warning";
  return `<span class="pill ${clase}">${texto}</span>`;
}

// Motivos por los que una fila NO puede crear una nota: el N.º ya está
// registrado con seguridad. "continua_sin_madre" es solo un aviso (queda sin
// marcar pero se puede forzar) porque el aviso puede fallar con PDF mixtos.
const MOTIVOS_FILA_BLOQUEADA = new Set(["reincorporacion", "seguimiento", "repetida_en_lote"]);

function renderFaltasLoteList() {
  const el = $("flLista");
  if (!faltasLoteFilas.length) { el.innerHTML = ""; return; }
  el.innerHTML = faltasLoteFilas.map((f, i) => {
    const dup = f.duplicada;
    const sigueFaltando = dup && !dup.fecha_reincorporacion;
    const pill = f.noNueva
      ? pillNoNuevaHtml(f.noNueva)
      : dup
      ? sigueFaltando
        ? `<span class="pill pill-warning">Sigue faltando desde el ${escapeHtml(formatDate(dup.fecha_falta))}${dup.numero_nota_falta ? ` (N.º ${escapeHtml(dup.numero_nota_falta)})` : ""} — no se creará una nota nueva, es la misma ausencia</span>`
        : `<span class="pill pill-warning">Ya existe una nota de esta persona${dup.numero_nota_falta ? ` (N.º ${escapeHtml(dup.numero_nota_falta)})` : ""} — no se creará de nuevo</span>`
      : `<span class="pill pill-yes">Se creará una nota nueva</span>`;
    return `
      <div class="multi-efectivo-row" data-idx="${i}">
        <label class="checkbox-row"><input type="checkbox" class="flCheck" ${f.noNueva ? (f.noNueva.motivo === "continuacion" ? "checked" : "") : (dup ? "" : "checked")} ${f.noNueva && MOTIVOS_FILA_BLOQUEADA.has(f.noNueva.motivo) ? "disabled" : ""} /></label>
        <div class="value" style="flex:1">
          <div style="display:flex; gap:8px">
            <input type="text" class="flGrado" value="${escapeHtml(f.grado || "")}" placeholder="Grado" style="flex:1" />
            <input type="text" class="flApellidos" value="${escapeHtml(f.apellidos || "")}" placeholder="Apellidos" style="flex:2" />
            <input type="text" class="flNombres" value="${escapeHtml(f.nombres || "")}" placeholder="Nombres" style="flex:2" />
          </div>
          <div style="display:flex; gap:8px; margin-top:6px">
            <input type="date" class="flFechaRow" value="${escapeHtml(f.fecha_falta || "")}" style="flex:1" />
            <input type="time" class="flHoraRow" value="${escapeHtml(f.hora_falta || "")}" style="flex:1" />
            <input type="text" class="flNumeroRow" value="${escapeHtml(f.numero_nota_falta || "")}" placeholder="N.º nota de falta" style="flex:1" />
          </div>
          <div class="muted small" style="margin-top:4px">Oficial que constató: ${escapeHtml(f.oficial_constato || "—")} · Archivo: ${escapeHtml(f.file.name)}</div>
          ${pill}
        </div>
      </div>
    `;
  }).join("");
}

$("btnFaltasLote").addEventListener("click", () => {
  $("flArchivo").value = "";
  $("flStatus").classList.add("hidden");
  $("flError").classList.add("hidden");
  faltasLoteFilas = [];
  renderFaltasLoteList();
  $("modalFaltasLote").classList.remove("hidden");
});
$("btnCerrarModalFaltas").addEventListener("click", closeFaltasLoteModal);
$("btnCancelarFaltasLote").addEventListener("click", closeFaltasLoteModal);
function closeFaltasLoteModal() { $("modalFaltasLote").classList.add("hidden"); }

$("flArchivo").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  const statusEl = $("flStatus");
  faltasLoteFilas = [];
  renderFaltasLoteList();
  if (!files.length) { statusEl.classList.add("hidden"); return; }
  statusEl.textContent = `Leyendo ${files.length} archivo(s)...`;
  statusEl.classList.remove("hidden");
  try {
    const filas = [];
    for (const file of files) {
      if (!esPdf(file)) { toast(`${file.name}: no es un PDF, no se leyó.`); continue; }
      let text;
      try {
        text = await extractPdfText(file, (msg) => { statusEl.textContent = `${file.name}: ${msg}`; });
      } catch (err) {
        // Un archivo que no se pudo leer no debe frenar a los demás del lote.
        toast(`${file.name}: ${err.message || err}`, "error", 12000);
        continue;
      }
      const norm = text.replace(/\s+/g, " ");
      let doc, candidates;
      try {
        statusEl.textContent = `${file.name}: interpretando el contenido con IA...`;
        doc = normalizarResultadoFaltaIA(await extraerDatosNotaIA(text, "falta"));
        candidates = doc.candidates;
      } catch (iaErr) {
        console.error("Extracción por IA falló, se usa el reconocimiento por patrones como respaldo:", iaErr);
        doc = parseNotaInformativa(text);
        candidates = (doc.candidates && doc.candidates.length)
          ? doc.candidates
          : extractPersonCandidates(norm).map((c) => ({ grado: c.grado, ...splitApellidosNombres(c.nombreCompleto) }));
      }
      // Quien pasó lista manda sobre la IA (que a veces toma al Comisario que
      // "da cuenta"); y en una Nota de "Corrección", el oficial que indica el
      // cuerpo manda sobre el del párrafo original que copia.
      const oficialLista = oficialQuePasoLista(text);
      if (oficialLista) doc.oficial_constato = oficialLista;
      const oficialCorr = oficialCorregidoDesdeTexto(text);
      if (oficialCorr) doc.oficial_constato = oficialCorr;
      const base = {
        file,
        fecha_falta: doc.fecha_falta || "",
        hora_falta: doc.hora_falta || "",
        numero_nota_falta: doc.numero_nota_falta || "",
        oficial_constato: doc.oficial_constato || "",
        // N.º de la nota a la que este PDF dice responder ("REF."), si lo trae:
        // permite reconocer un "Continúan faltos" en vez de tomarlo por una
        // falta nueva.
        referencia: extraerNumeroReferencia(text),
        // El texto dice que la persona "continúa faltando" (la misma señal que
        // usa extractPersonCandidates): es un seguimiento, no una falta nueva,
        // aunque el REF. no se haya podido leer.
        esContinua: diceQueContinua(norm),
      };
      const lista = listaSinElOficial(candidates, doc, norm);
      for (const c of lista) {
        filas.push({
          ...base,
          grado: (c.grado || "").trim(),
          apellidos: (c.apellidos || "").trim(),
          nombres: (c.nombres || "").trim(),
          duplicada: faltaYaRegistrada(base.numero_nota_falta, c),
        });
      }
    }
    // Se clasifica DESPUÉS de leer todos los archivos: una nota que continúa a
    // otra puede venir en el mismo lote que su madre (que todavía no está en
    // la base) y en cualquier orden.
    for (const f of filas) f.noNueva = clasificarNotaEntrante(f, state.notas, filas);
    faltasLoteFilas = filas;
    renderFaltasLoteList();
    const nuevas = filas.filter((f) => !f.duplicada && !f.noNueva).length;
    const continuan = filas.filter((f) => f.noNueva?.motivo === "continuacion").length;
    statusEl.textContent = `Se procesaron ${files.length} archivo(s): ${filas.length} persona(s), ${nuevas} nueva(s)${continuan ? ` y ${continuan} «Continúa faltando» (se agregan a su expediente)` : ""}. Verifique los datos y desmarque lo que no corresponda antes de guardar.`;
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudieron leer algunos archivos automáticamente.";
  }
});

$("btnGuardarFaltasLote").addEventListener("click", async (e) => {
  const errEl = $("flError");
  errEl.classList.add("hidden");
  const btnLote = e.currentTarget;
  const rows = [...document.querySelectorAll("#flLista .multi-efectivo-row")];
  const seleccionados = rows
    .map((row, i) => ({ row, fila: faltasLoteFilas[i] }))
    .filter(({ row }) => row.querySelector(".flCheck").checked);

  if (!seleccionados.length) {
    errEl.textContent = "No hay faltas marcadas para registrar.";
    errEl.classList.remove("hidden");
    return;
  }

  // Dos tipos de fila: las faltas NUEVAS (crean una nota) y los "Continúa
  // faltando" (se agregan a `seguimiento_faltas` del expediente que continúan,
  // sin crear nada). Subir un "continúa" por aquí ya no deja una nota de más.
  const registros = [];
  const continuaciones = [];
  for (const { row, fila } of seleccionados) {
    const fecha_falta = row.querySelector(".flFechaRow").value;
    const numero_nota_falta = row.querySelector(".flNumeroRow").value.trim();
    if (fila.noNueva?.motivo === "continuacion") {
      const motivo = !fecha_falta || !numero_nota_falta ? "Complete la fecha y el N.º de nota." : problemaDeContinuacion(fila.noNueva.nota, fecha_falta);
      if (motivo) {
        errEl.textContent = `«Continúa faltando» de ${nombreInvestigadoVisible(fila)}: ${motivo}`;
        errEl.classList.remove("hidden");
        return;
      }
      continuaciones.push({ fila, file: fila.file, fecha: fecha_falta, numero_nota: numero_nota_falta, oficial_constato: fila.oficial_constato || null, destino: fila.noNueva });
      continue;
    }
    const grado = row.querySelector(".flGrado").value.trim();
    const apellidos = row.querySelector(".flApellidos").value.trim();
    const nombres = row.querySelector(".flNombres").value.trim();
    const hora_falta = row.querySelector(".flHoraRow").value || null;
    if (!apellidos || !nombres || !fecha_falta || !numero_nota_falta) {
      errEl.textContent = `Complete apellidos, nombres, fecha y N.º de nota para ${apellidos || "(sin apellido)"} ${nombres}.`;
      errEl.classList.remove("hidden");
      return;
    }
    const [fechaMal] = problemasDeFechas({ fecha_falta, hora_falta });
    if (fechaMal) {
      errEl.textContent = `${apellidos} ${nombres}: ${fechaMal.texto} Revísela.`;
      errEl.classList.remove("hidden");
      return;
    }
    registros.push({ fila, file: fila.file, grado, apellidos, nombres, fecha_falta, hora_falta, numero_nota_falta, oficial_constato: fila.oficial_constato || null });
  }

  // Un "continúa" cuya falta original viene en ESTE mismo lote necesita que esa
  // falta también esté marcada; si no, no habría a qué agregarlo.
  const sinMadre = continuaciones.find((c) => c.destino.fila && !registros.some((r) => r.fila === c.destino.fila));
  if (sinMadre) {
    errEl.textContent = `El «Continúa faltando» de ${nombreInvestigadoVisible(sinMadre.fila)} pertenece a la falta N.º ${sinMadre.destino.fila.numero_nota_falta || "-"} de este mismo lote, que no está marcada. Márquela también, o desmarque este.`;
    errEl.classList.remove("hidden");
    return;
  }

  ocuparBoton(btnLote, true, "Registrando...");
  try {
  // Cada PDF se sube una sola vez; el path se enlaza a todas sus notas.
  const faltasSubidas = await subirUnaVez(registros.map((r) => r.file), "lote_faltas", subirANotas);
  // Los "continúa" se guardan donde ya los guarda «Continúan faltos» (carpeta
  // `seguimiento/`), para que el Informe Administrativo los incluya en el .zip.
  const seguimientosSubidos = await subirUnaVez(continuaciones.map((c) => c.file), "seguimiento", subirANotas);

  // Puesto según el rol guardado de cada fecha (best-effort; si no hay rol o la
  // IA no ubica a la persona, queda null y se puede completar luego en el detalle).
  const puestosRol = await Promise.all(registros.map(async (r) => {
    const rol = rolParaFecha(state.rolesServicio, r.fecha_falta, r.hora_falta || "");
    if (!rol?.texto_extraido) return null;
    try {
      const ia = await extraerPuestoRolIA(rol.texto_extraido, `${r.apellidos} ${r.nombres}`, r.fecha_falta);
      return ia?.puesto || null;
    } catch { return null; }
  }));

  const payloads = registros.map((r, i) => {
    const ef = ubicarInvestigado(r, state.efectivos)?.efectivo;
    return {
      grado: r.grado,
      apellidos: r.apellidos,
      nombres: r.nombres,
      fecha_falta: r.fecha_falta,
      hora_falta: r.hora_falta,
      numero_nota_falta: r.numero_nota_falta,
      codigo_infraccion: "",
      oficial_constato: r.oficial_constato,
      // Igual que en la creación individual: es lo que usa la RLS para decidir
      // qué notas ve cada oficial.
      oficial_constato_cip: buscarOficialConstato(r.oficial_constato, state.efectivos)?.cip || null,
      investigado_cip: ef?.cip || null,
      investigado_dni: ef?.dni || null,
      puesto_rol: puestosRol[i],
      created_by: state.session.user.id,
    };
  });

  let inserted = [];
  if (registros.length) {
    const { data, error } = await supabase
      .from("notas_informativas")
      .insert(payloads)
      .select();

    if (error) {
      errEl.textContent = "No se pudieron registrar las faltas: " + error.message;
      errEl.classList.remove("hidden");
      return;
    }
    inserted = data || [];

    let sinArchivo = 0;
    for (let i = 0; i < inserted.length; i++) {
      const archivo = faltasSubidas.subidos.get(registros[i].file);
      if (!archivo) continue;
      const { error: linkErr } = await supabase.from("notas_informativas")
        .update({ archivo_nota_path: archivo.path, archivo_nota_nombre: archivo.nombre })
        .eq("id", inserted[i].id);
      if (linkErr) { sinArchivo++; console.error(linkErr); }
    }
    if (sinArchivo) toast(`${sinArchivo} nota(s) se guardaron sin su PDF por un error al enlazarlo. Adjúntelo desde cada expediente, en «Corregir o completar las notas».`, "error", 12000);
  }

  // "Continúa faltando": se suma a `seguimiento_faltas` del expediente al que
  // pertenece -- el que ya estaba en la base o el que se acaba de crear arriba
  // desde este mismo lote. Se acumula en memoria por expediente para que varias
  // filas del mismo no se pisen entre sí (mismo cuidado que en «Continúan faltos»).
  const idPorFila = new Map(registros.map((r, i) => [r.fila, inserted[i]?.id]));
  const acumulado = new Map();
  let continuanAgregados = 0;
  for (const c of continuaciones) {
    const notaBase = c.destino.nota || null;
    const id = notaBase ? notaBase.id : idPorFila.get(c.destino.fila);
    if (!id) continue;
    const previas = acumulado.get(id) || (notaBase && Array.isArray(notaBase.seguimiento_faltas) ? notaBase.seguimiento_faltas : []);
    acumulado.set(id, agregarSeguimiento(previas, { ...c, archivo: seguimientosSubidos.subidos.get(c.file) }));
    continuanAgregados++;
  }
  let errorContinua = null;
  for (const [id, entradas] of acumulado) {
    const { error } = await supabase.from("notas_informativas").update({ seguimiento_faltas: entradas }).eq("id", id);
    if (error) errorContinua = error;
  }

  const partes = [];
  if (inserted.length) partes.push(`${inserted.length} nota(s) nueva(s)`);
  if (continuanAgregados) partes.push(`${continuanAgregados} «Continúa faltando» agregado(s) a su expediente`);
  if (errorContinua) toast("No se pudieron guardar algunos «Continúa faltando»: " + errorContinua.message);
  else if (partes.length) toast(`Registrado: ${partes.join(" y ")}.`, "ok");
  avisarArchivosNoSubidos([...faltasSubidas.fallidos, ...seguimientosSubidos.fallidos]);

  faltasLoteFilas = [];
  closeFaltasLoteModal();
  loadNotas({ renovar: true });
  } finally {
    ocuparBoton(btnLote, false);
  }
});

// ---------- Directivas internas ----------
async function loadDirectivasView() {
  try {
    state.directivas = await listarDirectivas(supabase);
  } catch (err) {
    console.error(err);
    state.directivas = [];
  }
  renderDirectivasList(state.directivas);
}

function renderDirectivasList(list) {
  const container = $("directivasList");
  if (!container) return;
  $("directivasEmpty").classList.toggle("hidden", list.length > 0);
  const isAdmin = state.role === "admin";
  container.innerHTML = list.map((d) => `
    <div class="directiva-card" data-id="${d.id}">
      <div class="directiva-card-header">
        <h3>${escapeHtml(d.titulo)}${d.numero_documento ? ` <span class="muted small">(${escapeHtml(d.numero_documento)})</span>` : ""}</h3>
        <span class="pill ${d.activa ? "pill-yes" : "pill-inactive"}">${d.activa ? "Activa" : "Inactiva"}</span>
      </div>
      <div class="directiva-contenido">${escapeHtml(d.contenido)}</div>
      ${isAdmin ? `
        <div class="directiva-actions">
          <button type="button" class="btn-secondary btn-editar-directiva">Editar</button>
          <button type="button" class="btn-danger btn-eliminar-directiva">Eliminar</button>
        </div>
      ` : ""}
    </div>
  `).join("");

  if (!isAdmin) return;
  container.querySelectorAll(".btn-editar-directiva").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.closest(".directiva-card").dataset.id;
      const directiva = state.directivas.find((d) => String(d.id) === id);
      if (directiva) abrirModalDirectiva(directiva);
    });
  });
  container.querySelectorAll(".btn-eliminar-directiva").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      const id = e.currentTarget.closest(".directiva-card").dataset.id;
      if (!confirm("¿Eliminar esta directiva? Esta acción no se puede deshacer.")) return;
      try {
        await eliminarDirectiva(supabase, id);
        loadDirectivasView();
      } catch (err) {
        toast("No se pudo eliminar: " + (err.message || err));
      }
    });
  });
}

function abrirModalDirectiva(directiva) {
  $("directivaForm").reset();
  $("dvId").value = directiva?.id || "";
  $("dvTitulo").value = directiva?.titulo || "";
  $("dvNumero").value = directiva?.numero_documento || "";
  $("dvContenido").value = directiva?.contenido || "";
  $("dvActiva").checked = directiva ? !!directiva.activa : true;
  $("dvArchivoStatus").classList.add("hidden");
  $("directivaError").classList.add("hidden");
  $("directivaModalTitulo").textContent = directiva ? "Editar directiva" : "Nueva directiva";
  $("modalDirectiva").classList.remove("hidden");
}
function closeModalDirectiva() { $("modalDirectiva").classList.add("hidden"); }

$("btnNuevaDirectiva")?.addEventListener("click", () => abrirModalDirectiva(null));
$("btnCerrarModalDirectiva")?.addEventListener("click", closeModalDirectiva);
$("btnCancelarDirectiva")?.addEventListener("click", closeModalDirectiva);

$("dvArchivo")?.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  const statusEl = $("dvArchivoStatus");
  if (!file) { statusEl.classList.add("hidden"); return; }
  statusEl.textContent = "Leyendo archivo...";
  statusEl.classList.remove("hidden");
  try {
    let texto = "";
    if (esPdf(file)) {
      texto = await extractPdfText(file, (msg) => { statusEl.textContent = msg; });
    } else if (file.type.startsWith("image/")) {
      texto = await extractImagenTextoConOcr(file, (msg) => { statusEl.textContent = msg; });
    }
    texto = texto.trim();
    if (texto) {
      if (!$("dvContenido").value.trim()) $("dvContenido").value = texto;
      statusEl.textContent = "Texto extraído del archivo con IA. Revíselo antes de guardar — puede tener errores puntuales en fragmentos poco legibles.";
    } else {
      statusEl.textContent = "No se pudo extraer texto del archivo. Péguelo usted mismo en el campo de abajo.";
    }
  } catch (err) {
    console.error(err);
    statusEl.textContent = "No se pudo leer el archivo automáticamente. Péguelo usted mismo en el campo de abajo.";
  }
});

$("directivaForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("directivaError");
  errEl.classList.add("hidden");
  const id = $("dvId").value || null;
  const titulo = $("dvTitulo").value.trim();
  const numero_documento = $("dvNumero").value.trim();
  const contenido = $("dvContenido").value.trim();
  const activa = $("dvActiva").checked;
  if (!titulo || !contenido) return;

  const submitBtn = e.target.querySelector("button[type=submit]");
  ocuparBoton(submitBtn, true, "Guardando...");
  try {
    const savedId = await guardarDirectiva(supabase, { id, titulo, numero_documento, contenido, activa, userId: state.session.user.id });
    $("dvId").value = savedId; // si lo que falla es el archivo, reintentar no crea otra igual
    const file = $("dvArchivo").files[0];
    if (file) {
      const { path, nombre } = await subirArchivoDirectiva(supabase, savedId, file);
      await guardarDirectiva(supabase, { id: savedId, titulo, numero_documento, contenido, activa, archivo_path: path, archivo_nombre: nombre });
    }
    closeModalDirectiva();
    loadDirectivasView();
  } catch (err) {
    console.error(err);
    errEl.textContent = "Error: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally {
    ocuparBoton(submitBtn, false);
  }
});

// ---------- Cumplimiento: documentos institucionales y firma electrónica ----------
// Firma electrónica simple: el firmante ya está autenticado (con su CIP o su
// correo, como cualquier ingreso a la app); al hacer clic en "Firmar" queda un
// registro inalterable de quién, con qué cargo, cuándo, y sobre qué versión
// exacta del texto. Si el admin edita el contenido, sube la versión y cada
// firmante debe volver a firmar — una firma vieja nunca se reinterpreta como
// válida para un texto que esa persona no llegó a leer.
function fechaHoraFirma(iso) {
  if (!iso) return "";
  const [anio, mes, dia] = fechaLima(iso).split("-");
  return `${dia}/${mes}/${anio} ${horaLima(iso)}`;
}

async function loadCumplimientoView() {
  try {
    [state.cumplimientoDocs, state.cumplimientoFirmas] = await Promise.all([
      listarDocumentosInstitucionales(supabase),
      listarFirmasDocumentos(supabase),
    ]);
  } catch (err) {
    console.error(err);
    state.cumplimientoDocs = [];
    state.cumplimientoFirmas = [];
  }
  renderCumplimientoLista();
}

function renderCumplimientoLista(containerId = "cumplimientoLista") {
  const container = $(containerId);
  if (!container) return;
  const list = state.cumplimientoDocs;
  if (containerId === "cumplimientoLista") $("cumplimientoEmpty").classList.toggle("hidden", list.length > 0);
  const isAdmin = state.role === "admin";
  const miId = state.session?.user?.id;

  container.innerHTML = list.map((d) => {
    const firmasDoc = state.cumplimientoFirmas.filter((f) => f.documento_id === d.id);
    const firmasVigentes = firmasDoc.filter((f) => f.documento_version === d.version);
    const firmasObsoletas = firmasDoc.length - firmasVigentes.length;
    const miFirma = firmasVigentes.find((f) => f.firmante_id === miId);

    return `
    <div class="directiva-card cumplimiento-card" data-id="${d.id}" data-version="${d.version}">
      <div class="directiva-card-header">
        <h3>${escapeHtml(d.titulo)}</h3>
        <span class="pill ${miFirma ? "pill-yes" : "pill-warning"}">${miFirma ? "Firmado por usted" : "Pendiente de su firma"}</span>
      </div>
      <div class="directiva-contenido">${escapeHtml(d.contenido)}</div>
      ${isAdmin ? `<div class="directiva-actions"><button type="button" class="btn-secondary btn-editar-documento-institucional">Editar contenido</button></div>` : ""}
      <div class="firmas-lista">
        <h4 class="firmas-titulo">Firmas registradas — versión ${d.version}</h4>
        ${firmasVigentes.length ? firmasVigentes.map((f) => `
          <div class="firma-item">${svgIco("check")}<span><strong>${escapeHtml(f.firmante_nombre)}</strong>${f.firmante_grado ? ` — ${escapeHtml(f.firmante_grado)}` : ""} · ${escapeHtml(f.firmante_cargo)}<br><span class="muted small">${fechaHoraFirma(f.firmado_at)}</span></span></div>
        `).join("") : `<p class="muted small">Nadie ha firmado esta versión todavía.</p>`}
        ${firmasObsoletas > 0 ? `<p class="muted small">${firmasObsoletas} firma(s) de una versión anterior del texto, ya no vigente.</p>` : ""}
      </div>
      ${miFirma ? "" : `
        <form class="firma-form" data-documento-id="${d.id}" data-version="${d.version}">
          <label>Grado <input type="text" class="firma-grado-input" placeholder="Ej. Comandante PNP" /></label>
          <label>Nombre y apellidos <input type="text" class="firma-nombre-input" required placeholder="Ej. REYES MEDINA, Jorge Luis" /></label>
          <label>Cargo <input type="text" class="firma-cargo-input" required placeholder="Ej. Jefe de la unidad" /></label>
          <p class="firma-error error hidden" role="alert"></p>
          <button type="submit" class="btn-primary">${svgIco("firmar")}Firmar</button>
        </form>
      `}
    </div>
  `;
  }).join("");

  if (isAdmin) {
    container.querySelectorAll(".btn-editar-documento-institucional").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = e.currentTarget.closest(".cumplimiento-card").dataset.id;
        const doc = state.cumplimientoDocs.find((d) => String(d.id) === id);
        if (doc) abrirModalDocumentoInstitucional(doc);
      });
    });
  }

  container.querySelectorAll(".firma-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = form.querySelector(".firma-error");
      errEl.classList.add("hidden");
      const documentoId = form.dataset.documentoId;
      const version = Number(form.dataset.version);
      const grado = form.querySelector(".firma-grado-input").value.trim();
      const nombre = form.querySelector(".firma-nombre-input").value.trim();
      const cargo = form.querySelector(".firma-cargo-input").value.trim();
      if (!nombre || !cargo) return;

      const submitBtn = form.querySelector("button[type=submit]");
      ocuparBoton(submitBtn, true, "Firmando...");
      try {
        await firmarDocumento(supabase, { documentoId, version, firmanteId: state.session.user.id, nombre, grado, cargo });
        toast("Firma registrada.", "ok");
        if (container.id === "politicasLista") await politicasAlDia();
        else await loadCumplimientoView();
      } catch (err) {
        console.error(err);
        errEl.textContent = "Error: " + (err.message || err);
        errEl.classList.remove("hidden");
        ocuparBoton(submitBtn, false);
      }
    });
  });
}

function abrirModalDocumentoInstitucional(doc) {
  $("documentoInstitucionalForm").reset();
  $("diId").value = doc.id;
  $("diContenido").value = doc.contenido;
  $("documentoInstitucionalError").classList.add("hidden");
  $("documentoInstitucionalModalTitulo").textContent = `Editar: ${doc.titulo}`;
  $("modalDocumentoInstitucional").classList.remove("hidden");
}
function closeModalDocumentoInstitucional() { $("modalDocumentoInstitucional").classList.add("hidden"); }

$("btnCerrarModalDocumentoInstitucional")?.addEventListener("click", closeModalDocumentoInstitucional);
$("btnCancelarDocumentoInstitucional")?.addEventListener("click", closeModalDocumentoInstitucional);

$("documentoInstitucionalForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("documentoInstitucionalError");
  errEl.classList.add("hidden");
  const id = $("diId").value;
  const contenido = $("diContenido").value.trim();
  if (!contenido) return;
  const doc = state.cumplimientoDocs.find((d) => String(d.id) === id);
  if (!doc) return;

  const submitBtn = e.target.querySelector("button[type=submit]");
  ocuparBoton(submitBtn, true, "Guardando...");
  try {
    await actualizarContenidoDocumentoInstitucional(supabase, { id, contenido, version: doc.version, userId: state.session.user.id });
    closeModalDocumentoInstitucional();
    toast("Nueva versión guardada. Cada firmante deberá volver a firmar.", "ok");
    await loadCumplimientoView();
  } catch (err) {
    console.error(err);
    errEl.textContent = "Error: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally {
    ocuparBoton(submitBtn, false);
  }
});

// ---------- Políticas al entrar (web) ----------
// Igual que la app Android: un fallo de carga o una lista vacía no cuentan como
// conformidad. Solo se continúa con todas las políticas firmadas en su versión vigente.
async function politicasAlDia() {
  let pendientes = null;
  try {
    [state.cumplimientoDocs, state.cumplimientoFirmas] = await Promise.all([
      listarDocumentosInstitucionales(supabase),
      listarFirmasDocumentos(supabase),
    ]);
    const miId = state.session?.user?.id;
    if (state.cumplimientoDocs.length) {
      pendientes = state.cumplimientoDocs.filter((d) => !state.cumplimientoFirmas.some((f) =>
        f.documento_id === d.id && f.documento_version === d.version && f.firmante_id === miId));
    }
  } catch (err) {
    console.error(err);
    state.cumplimientoDocs = [];
    state.cumplimientoFirmas = [];
  }
  if (pendientes && !pendientes.length && $("view-politicas").classList.contains("hidden")) return true;
  $("topbar").classList.add("hidden");
  showView("view-politicas");
  const listas = !!pendientes;
  $("politicasEstado").textContent = !listas
    ? "No se pudieron cargar las políticas. Compruebe su conexión y reintente."
    : pendientes.length
      ? `Falta firmar ${pendientes.length} de ${state.cumplimientoDocs.length} documento(s).`
      : "Todas las políticas están firmadas. Ya puede continuar.";
  $("politicasReintentar").classList.toggle("hidden", listas);
  $("politicasContinuar").disabled = !listas || pendientes.length > 0;
  if (listas) renderCumplimientoLista("politicasLista");
  else $("politicasLista").replaceChildren();
  return false;
}

$("politicasContinuar").addEventListener("click", () => {
  $("view-politicas").classList.add("hidden");
  if (state.session) onAuthed(state.session);
});
$("politicasReintentar").addEventListener("click", () => { void politicasAlDia(); });
$("politicasSalir").addEventListener("click", () => { void supabase.auth.signOut(); });

// ---------- Inicio sencillo en celular (usuarios) ----------
// El mismo inicio que la app Android: dos accesos grandes en lugar de pestañas.
function usaInicioSencillo() {
  return !EN_APP_ANDROID && state.role !== "admin" && window.matchMedia("(max-width: 700px)").matches;
}

$("btnInicioSencillo").addEventListener("click", () => showView("view-inicio"));
async function abrirAsistente(modo) {
  const vista = document.querySelector(".view:not(.hidden)")?.id || "view-dashboard";
  const usuario = state.session?.user?.id;
  try {
    const { abrirPanelAgente } = await import("./lib/panelAgentes.js");
    if (!usuario || usuario !== state.session?.user?.id) return;
    const id = state.currentNotaId;
    const { origenDetalle, alturaOrigen } = state;
    abrirPanelAgente({db:supabase, state, modo, id, showView,
      volver:async () => {
        if (vista !== "view-nota-detail") { showView(vista); return; }
        await openNotaDetail(id);
        Object.assign(state, { origenDetalle, alturaOrigen });
      },
      abrirNota:async notaId => { await openNotaDetail(notaId); state.origenDetalle = "view-agentes"; }});
  } catch { toast("No se pudo abrir el asistente. Actualice la página y vuelva a intentar."); }
}
$("inicioJornada")?.addEventListener("click", () => abrirAsistente("jornada"));
$("btnJornada")?.addEventListener("click", () => abrirAsistente("jornada"));
$("btnParteMensual")?.addEventListener("click", () => abrirAsistente("parte"));
$("btnRevisarExpediente")?.addEventListener("click", () => abrirAsistente("expediente"));
$("inicioPendientes").addEventListener("click", () => { showView("view-dashboard"); loadNotas(); });
$("inicioSubir").addEventListener("click", () => abrirSubirExpediente());
$("subirBuscar").addEventListener("input", () => renderSubirExpediente());

async function abrirSubirExpediente() {
  showView("view-subir");
  $("subirEstado").textContent = "Consultando sus expedientes…";
  renderSubirExpediente();
  const ok = await loadNotas();
  $("subirEstado").textContent = ok === false ? "No se pudieron actualizar los expedientes. Compruebe su conexión." : "";
  renderSubirExpediente();
}

// [clase, texto, orden]: primero lo que ya se puede subir, después lo que todavía no y al
// final lo terminado. Sin la Orden no hay legajo que firmar, y aun así decía «Pendiente de subir».
function estadoSubida(n) {
  if (n.archivo_orden_notificacion_path && n.orden_notificada_at) return ["pill-yes", "Expediente subido", 2];
  if (n.archivo_leve_generada_at) return ["pill-yes", "Archivado sin sanción", 2];
  if (n.orden_sancion_generada_at) return ["pill-warning", "Pendiente de subir", 0];
  return ["pill-neutral", `Todavía no toca: ${estadoDeNota(n).toLowerCase()}`, 1];
}

function renderSubirExpediente() {
  const lista = $("subirLista");
  const filas = (state.notas || [])
    .filter((n) => contieneTexto($("subirBuscar").value, nombreInvestigadoVisible(n, true), n.numero_nota_falta, n.investigado_cip))
    .sort((a, b) => estadoSubida(a)[2] - estadoSubida(b)[2]);
  lista.innerHTML = filas.map((n) => {
    const [clase, texto] = estadoSubida(n);
    return `<article class="detail-card subir-item">
      <div>
        <h3>${escapeHtml(nombreInvestigadoVisible(n, true))}</h3>
        <p class="muted small">Nota ${escapeHtml(n.numero_nota_falta || "sin número")} · Falta: ${escapeHtml(formatDate(n.fecha_falta))}</p>
        <span class="pill ${clase}">${escapeHtml(texto)}</span>
      </div>
      <button type="button" class="btn-secondary" data-abrir-nota="${escapeHtml(n.id)}">Abrir</button>
    </article>`;
  }).join("") || `<p class="muted">${state.notas?.length ? "No hay coincidencias." : "No hay expedientes disponibles para su perfil."}</p>`;
  lista.querySelectorAll("[data-abrir-nota]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    try { await openNotaDetail(b.dataset.abrirNota); } finally { b.disabled = false; }
  }));
}

// ---------- Token Digital desde la web (iPhone y navegadores) ----------
// Usa una app de códigos estándar (Google/Microsoft Authenticator, Contraseñas de iPhone).
// Es el mismo segundo factor de Supabase que verifica la pantalla «Código del token».
async function tokenVerificado() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return null;
  return (data?.all || []).some((f) => f.factor_type === "totp" && f.status === "verified");
}

async function actualizarAvisoToken() {
  // Quien aún entra con su cuenta de CIP la va a cambiar por Google: activar un token
  // en una cuenta que se retirará solo lo confundiría después.
  const cuentaPorRetirar = esCuentaCip(state.email) && state.role !== "admin";
  const falta = !EN_APP_ANDROID && !cuentaPorRetirar && (await tokenVerificado()) === false;
  $("btnActivarToken").classList.toggle("hidden", !falta);
  $("inicioAvisoToken").classList.toggle("hidden", !falta);
}

async function quitarTokensSinVerificar() {
  const { data } = await supabase.auth.mfa.listFactors();
  for (const f of data?.all || []) {
    if (f.factor_type === "totp" && f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
}

async function abrirActivarToken() {
  $("tokenPasoQr").classList.remove("hidden");
  $("tokenPasoCodigos").classList.add("hidden");
  $("tokenActivarError").classList.add("hidden");
  $("tokenNuevoCodigo").value = "";
  $("tokenQrImagen").removeAttribute("src");
  $("tokenSecreto").textContent = "";
  $("modalToken").classList.remove("hidden");
  try {
    await quitarTokensSinVerificar();
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Web ${new Date().toISOString()}` });
    if (error) throw error;
    state.tokenNuevoId = data.id;
    const qr = String(data.totp.qr_code || "");
    const svg = qr.startsWith("data:") ? qr.slice(qr.indexOf(",") + 1) : qr;
    $("tokenQrImagen").src = svg.trim().startsWith("<")
      ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
      : qr;
    $("tokenSecreto").textContent = data.totp.secret;
    $("tokenNuevoCodigo").focus();
  } catch (err) {
    $("tokenActivarError").textContent = "No se pudo preparar el token: " + (err.message || err);
    $("tokenActivarError").classList.remove("hidden");
  }
}

async function cerrarActivarToken() {
  $("modalToken").classList.add("hidden");
  // Un token preparado y no confirmado no debe quedar a medias en la cuenta.
  if (state.tokenNuevoId) {
    state.tokenNuevoId = null;
    try { await quitarTokensSinVerificar(); } catch (err) { console.warn(err); }
  }
  void actualizarAvisoToken();
}

async function copiarTexto(texto) {
  try { await navigator.clipboard.writeText(texto); toast("Copiado.", "ok"); }
  catch { toast("No se pudo copiar. Anótelo a mano."); }
}

$("btnActivarToken").addEventListener("click", abrirActivarToken);
$("inicioActivarToken").addEventListener("click", abrirActivarToken);
$("btnCerrarModalToken").addEventListener("click", cerrarActivarToken);
$("btnCancelarToken").addEventListener("click", cerrarActivarToken);
$("btnTerminarToken").addEventListener("click", cerrarActivarToken);
$("tokenCopiarSecreto").addEventListener("click", () => copiarTexto($("tokenSecreto").textContent));
$("tokenCopiarCodigos").addEventListener("click", () =>
  copiarTexto([...$("tokenCodigosLista").children].map((li) => li.textContent).join("\n")));

$("btnConfirmarToken").addEventListener("click", async (e) => {
  const errEl = $("tokenActivarError");
  errEl.classList.add("hidden");
  const code = $("tokenNuevoCodigo").value.trim();
  if (!state.tokenNuevoId) return;
  if (!/^\d{6}$/.test(code)) {
    errEl.textContent = "El código son 6 dígitos.";
    errEl.classList.remove("hidden");
    return;
  }
  const btn = e.currentTarget;
  ocuparBoton(btn, true, "Activando...");
  try {
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: state.tokenNuevoId, code });
    if (error) {
      errEl.textContent = "Código incorrecto o vencido. Escriba el que muestra la app en este momento.";
      errEl.classList.remove("hidden");
      return;
    }
    state.tokenNuevoId = null;
    $("tokenPasoQr").classList.add("hidden");
    $("tokenPasoCodigos").classList.remove("hidden");
    $("tokenCodigosLista").replaceChildren();
    $("tokenCodigosError").classList.add("hidden");
    const { data: codigos, error: errCodigos } = await supabase.rpc("generar_codigos_recuperacion");
    if (errCodigos || !Array.isArray(codigos)) {
      $("tokenCodigosError").textContent = "El token quedó activo, pero no se pudieron generar los códigos de recuperación. Pida ayuda al administrador.";
      $("tokenCodigosError").classList.remove("hidden");
    } else {
      for (const c of codigos) { const li = document.createElement("li"); li.textContent = c; $("tokenCodigosLista").appendChild(li); }
    }
  } catch (err) {
    errEl.textContent = "Error: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally {
    ocuparBoton(btn, false);
  }
});

// Recuperación: un código de un solo uso quita el token perdido (el servidor
// limita los intentos) y la persona vuelve a activar uno nuevo.
$("tokenRecuperacionCodigo").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); $("tokenRecuperacionUsar").click(); }
});
$("tokenPerdido").addEventListener("click", () => {
  $("tokenRecuperacion").classList.toggle("hidden");
  $("tokenRecuperacionCodigo").focus();
});
$("tokenRecuperacionUsar").addEventListener("click", async (e) => {
  const errEl = $("tokenError");
  errEl.classList.add("hidden");
  const codigo = $("tokenRecuperacionCodigo").value.trim();
  if (!codigo) return;
  const btn = e.currentTarget;
  ocuparBoton(btn, true, "Verificando...");
  try {
    const { data, error } = await supabase.rpc("usar_codigo_recuperacion", { p_codigo: codigo });
    if (error) throw error;
    if (data !== "ok") {
      errEl.textContent = data === "bloqueado"
        ? "Demasiados intentos. Espere una hora o pida ayuda al administrador."
        : "Código de recuperación incorrecto o ya usado.";
      errEl.classList.remove("hidden");
      return;
    }
    $("tokenRecuperacionCodigo").value = "";
    $("tokenRecuperacion").classList.add("hidden");
    toast("Se quitó el token anterior. Active uno nuevo desde «Activar token».", "ok", 9000);
    const { data: renovada } = await supabase.auth.refreshSession();
    if (renovada?.session) await onAuthed(renovada.session);
  } catch (err) {
    errEl.textContent = "Error: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally {
    ocuparBoton(btn, false);
  }
});

// ---------- Archivo: un folder manila por caso ----------
// El código del folder es el N.º de oficio de remisión (o de la Resolución si se
// archivó sin sanción). El legajo PDF lleva el mismo código, así que el físico y
// el digital se encuentran el uno al otro.
const MEMORIA_UBICACION = "archivo-ubicacion";
let casoQueSeArchiva = null;
let archivando = false;

// Tabla aún no creada en el servidor: se avisa en vez de fallar en silencio.
const faltaTablaArchivo = (error) => ["42P01", "PGRST205", "PGRST200"].includes(error?.code);

/** Un número de oficio no se repite entre casos: dos folders con el mismo rótulo se confunden. */
async function comprobarOficioLibre(notaId, numero) {
  const { data, error } = await supabase.from("expedientes")
    .select("nota_id").eq("numero_oficio", numero).neq("nota_id", notaId).limit(1);
  if (error) throw new Error("No se pudo comprobar si el número de oficio ya se usó. Reintente.");
  if (data?.length) throw new Error(`El oficio ${numero} ya figura en otro caso. Revise el número.`);
}

/** El número escrito al generar el oficio queda en el caso: de ahí sale el rótulo del folder. */
async function guardarNumeroOficio(notaId, numero) {
  try {
    const { data: previo, error: errPrevio } = await supabase.from("expedientes")
      .select("id").eq("nota_id", notaId).maybeSingle();
    if (errPrevio) throw errPrevio;
    const { error } = previo
      ? await supabase.from("expedientes").update({ numero_oficio: numero }).eq("id", previo.id)
      : await supabase.from("expedientes").insert({ nota_id: notaId, numero_oficio: numero });
    if (error) throw error;
  } catch (err) {
    console.error("No se pudo guardar el número de oficio:", err);
    toast(`El oficio se generó, pero su número no quedó guardado. Anótelo en el recuadro «Expediente» del caso: ${numero}.`, "error", 12000);
  }
}

async function leerArchivados() {
  const { data, error } = await supabase.from("archivo_expedientes").select("*");
  if (error) throw error;
  return data || [];
}

async function abrirArchivo() {
  const estado = $("archivoEstado");
  estado.textContent = "Consultando el archivo…";
  const ok = await loadNotas();
  try {
    state.archivados = await leerArchivados();
    estado.textContent = ok === false ? "No se pudieron actualizar los expedientes; lo mostrado puede no estar al día." : "";
  } catch (err) {
    state.archivados = [];
    estado.textContent = faltaTablaArchivo(err)
      ? "El archivo todavía no está activado en el servidor. Falta aplicar la actualización «archivo-expedientes»."
      : "No se pudo consultar el archivo. Compruebe su conexión y vuelva a intentar.";
  }
  pintarArchivo();
}

function filaDeArchivo(nota, extra) {
  return `<article class="archivo-item">
    <div>
      <strong>${escapeHtml(nombreInvestigadoVisible(nota, true))}</strong>
      <p class="muted small">Falta: ${escapeHtml(formatDate(nota.fecha_falta))} · ${escapeHtml(nota.codigo_infraccion || "sin código")}</p>
    </div>
    ${extra}
  </article>`;
}

function pintarArchivo() {
  const notas = state.notas || [];
  const archivados = state.archivados || [];
  const pendientes = casosPorArchivar(notas, state.remisiones || [], archivados)
    .map((n) => ({ n, codigo: codigoDeArchivo(n, expedienteDe(n)) }))
    .sort((a, b) => compararCodigos(a.codigo, b.codigo));
  $("archivoPendientesN").textContent = String(pendientes.length);
  $("archivoPendientes").innerHTML = pendientes.map(({ n, codigo }) => filaDeArchivo(n, `
      <span class="pill ${codigo ? "pill-yes" : "pill-warning"}">${escapeHtml(codigo || "sin número")}</span>
      <button type="button" class="btn-primary" data-archivar="${escapeHtml(n.id)}">Archivar</button>`)).join("")
    || `<p class="muted">No hay casos terminados esperando su folder.</p>`;
  $("archivoPendientes").querySelectorAll("[data-archivar]").forEach((b) =>
    b.addEventListener("click", () => abrirArchivar(notas.find((n) => n.id === b.dataset.archivar))));

  const porId = new Map(notas.map((n) => [n.id, n]));
  const filas = archivados
    .map((a) => ({ a, n: porId.get(a.nota_id) || { id: a.nota_id } }))
    .filter(({ a, n }) => contieneTexto($("archivoBuscar").value, a.codigo, nombreInvestigadoVisible(n, true), n.investigado_cip, a.ubicacion))
    .sort((x, y) => compararCodigos(x.a.codigo, y.a.codigo));
  $("archivoLista").innerHTML = filas.map(({ a, n }) => filaDeArchivo(n, `
      <span class="pill pill-yes">${escapeHtml(a.codigo)}</span>
      <span class="muted small">${escapeHtml(a.ubicacion || "sin ubicación")} · ${escapeHtml(String(a.folios))} folios</span>
      <span class="archivo-acciones">
        <button type="button" class="btn-secondary" data-legajo="${escapeHtml(a.id)}">Legajo</button>
        <button type="button" class="btn-ghost" data-rotulo="${escapeHtml(a.id)}">Rótulo</button>
      </span>`)).join("")
    || `<p class="muted">${archivados.length ? "Sin coincidencias." : "Todavía no hay expedientes archivados."}</p>`;
  $("archivoLista").querySelectorAll("[data-legajo]").forEach((b) => b.addEventListener("click", () =>
    abrirLegajo(archivados.find((a) => a.id === b.dataset.legajo), b)));
  $("archivoLista").querySelectorAll("[data-rotulo]").forEach((b) => b.addEventListener("click", () => {
    const a = archivados.find((x) => x.id === b.dataset.rotulo);
    imprimirRotulo(porId.get(a.nota_id) || {}, a);
  }));
}
$("archivoBuscar").addEventListener("input", pintarArchivo);

/** Tarjeta «Archivo» dentro del caso: dónde está el folder, o el botón para archivarlo. */
function pintarArchivoDelCaso(nota) {
  const caja = $("archivoCaso");
  if (!caja) return;
  const data = nota.archivo;
  if (data) {
    caja.innerHTML = `<div class="detail-card">
      <h3>Archivo</h3>
      <div class="detail-grid">
        <div class="detail-field"><div class="label">Folder</div><div class="value">${escapeHtml(data.codigo)}</div></div>
        <div class="detail-field"><div class="label">Ubicación</div><div class="value">${escapeHtml(data.ubicacion || "-")}</div></div>
        <div class="detail-field"><div class="label">Folios</div><div class="value">${escapeHtml(String(data.folios))}</div></div>
        <div class="detail-field"><div class="label">Archivado</div><div class="value">${escapeHtml(formatDate(fechaLima(data.archivado_at)))}</div></div>
      </div>
      <div class="archivo-acciones">
        <button type="button" class="btn-secondary" id="btnLegajoCaso">Descargar legajo</button>
        <button type="button" class="btn-ghost" id="btnRotuloCaso">Imprimir rótulo</button>
      </div>
    </div>`;
    $("btnLegajoCaso").addEventListener("click", (e) => abrirLegajo(data, e.currentTarget));
    $("btnRotuloCaso").addEventListener("click", () => imprimirRotulo(nota, data));
  } else if (listoParaArchivar(nota, state.remisiones || [])) {
    caja.innerHTML = `<div class="detail-card">
      <h3>Archivo</h3>
      <p class="muted small">El trámite terminó. Guárdelo en su folder manila: se arma el legajo PDF y se imprime el rótulo.</p>
      <button type="button" class="btn-primary" id="btnArchivarCaso">Archivar</button>
    </div>`;
    $("btnArchivarCaso").addEventListener("click", () => abrirArchivar(nota));
  } else caja.innerHTML = "";
}

function abrirArchivar(nota) {
  if (!nota || archivando) return;
  casoQueSeArchiva = nota;
  const codigo = codigoDeArchivo(nota, expedienteDe(nota));
  const [tipo, numero] = codigo ? codigo.split(" ") : [nota.archivo_leve_generada_at ? "RES" : "OF", ""];
  $("arCaso").textContent = `${nombreInvestigadoVisible(nota, true)} · falta del ${formatDate(nota.fecha_falta)}`;
  $("arTipo").value = tipo;
  $("arNumero").value = numero;
  let ubicacion = "";
  try { ubicacion = localStorage.getItem(MEMORIA_UBICACION) || ""; } catch { /* sin memoria */ }
  $("arUbicacion").value = ubicacion;
  $("arFolios").value = "";
  $("arObservacion").value = "";
  $("arError").classList.add("hidden");
  const remision = (state.remisiones || []).find((r) => r.nota_id === nota.id);
  const piezas = piezasDelLegajo(nota, remision);
  const fuera = adjuntosFueraDelLegajo(nota, remision);
  $("arPiezas").textContent = (piezas.length
    ? `El legajo unirá: ${piezas.map((p) => p.titulo).join(", ")}.`
    : "Este caso no tiene documentos en PDF para armar el legajo.")
    + (fuera.length ? ` No entrará, porque no está en PDF: ${fuera.join(", ")}. Si debe quedar en el legajo, súbalo antes en PDF.` : "");
  $("modalArchivar").classList.remove("hidden");
  $("arNumero").focus();
}

function cerrarArchivar() {
  if (archivando) return;
  $("modalArchivar").classList.add("hidden");
  casoQueSeArchiva = null;
}
$("btnCerrarArchivar").addEventListener("click", cerrarArchivar);
$("btnCancelarArchivar").addEventListener("click", cerrarArchivar);

/** Texto apto para la fuente estándar del PDF: sin caracteres que no puede dibujar. */
const textoPdf = (t) => String(t ?? "").normalize("NFC").replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  .replace(/[–—]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");

/** Une las piezas en un solo PDF con portada e índice. */
async function armarLegajo(nota, piezas, archivo) {
  const { PDFDocument, StandardFonts } = await import("https://esm.sh/pdf-lib@1.17.1");
  const legajo = await PDFDocument.create();
  const fuente = await legajo.embedFont(StandardFonts.Helvetica);
  const negrita = await legajo.embedFont(StandardFonts.HelveticaBold);
  const portada = legajo.addPage([595, 842]);
  const indice = [];
  for (const pieza of piezas) {
    const { data, error } = await supabase.storage.from(pieza.bucket).download(pieza.ruta);
    if (error || !data) throw new Error(`No se pudo leer «${pieza.titulo}». No se archivó nada.`);
    const origen = await PDFDocument.load(await data.arrayBuffer(), { ignoreEncryption: true });
    const desde = legajo.getPageCount() + 1;
    const paginas = await legajo.copyPages(origen, origen.getPageIndices());
    paginas.forEach((p) => legajo.addPage(p));
    const hasta = legajo.getPageCount();
    indice.push(`${pieza.titulo}  ·  ${desde === hasta ? `pág. ${desde}` : `págs. ${desde} a ${hasta}`}`);
  }
  const rotulo = datosDelRotulo(nota, archivo);
  let y = 780;
  const linea = (texto, tam = 11, f = fuente) => { portada.drawText(textoPdf(texto), { x: 56, y, size: tam, font: f }); y -= tam + 10; };
  linea("LEGAJO DE ARCHIVO", 18, negrita);
  linea(archivo.codigo, 26, negrita);
  y -= 6;
  linea(`Investigado: ${rotulo.investigado}`);
  linea(`Fecha de la falta: ${formatDate(rotulo.fecha_falta)}   ·   Infracción: ${rotulo.infraccion || "-"}`);
  linea(`Ubicación del físico: ${rotulo.ubicacion || "-"}   ·   Folios: ${rotulo.folios}`);
  linea(`Archivado el ${formatDate(hoyLima())} por ${state.email || ""}`);
  y -= 10;
  linea("Contenido", 13, negrita);
  indice.forEach((t) => linea(`- ${t}`));
  return legajo.save();
}

async function huellaSha256(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

$("btnConfirmarArchivar").addEventListener("click", async (e) => {
  const nota = casoQueSeArchiva;
  if (!nota || archivando) return;
  const errEl = $("arError");
  errEl.classList.add("hidden");
  const numero = normalizarNumeroOficio($("arNumero").value);
  const archivo = {
    codigo: numero ? `${$("arTipo").value} ${numero}` : "",
    ubicacion: $("arUbicacion").value.trim() || null,
    folios: Number($("arFolios").value),
    observacion: $("arObservacion").value.trim() || null,
  };
  const piezas = piezasDelLegajo(nota, (state.remisiones || []).find((r) => r.nota_id === nota.id));
  const falta = faltaParaArchivar({ codigo: archivo.codigo, folios: archivo.folios, piezas });
  if (falta.length) { errEl.textContent = `Falta ${falta.join(", ")}.`; errEl.classList.remove("hidden"); return; }
  const btn = e.currentTarget;
  archivando = true;
  ocuparBoton(btn, true, "Armando el legajo...");
  let subido = null;
  try {
    const bytes = await armarLegajo(nota, piezas, archivo);
    if (bytes.byteLength > 50 * 1024 * 1024) throw new Error("El legajo supera 50 MB. Reduzca la resolución de los escaneos.");
    const sha = await huellaSha256(bytes);
    const nombre = `LEGAJO ${archivo.codigo} - ${nombreInvestigadoVisible(nota, true)}.pdf`.replace(/[\\/:*?"<>|]/g, "-");
    const ruta = `archivo/${archivo.codigo.replace(/\s+/g, "_")}_${crypto.randomUUID()}.pdf`;
    const { error: errSubida } = await supabase.storage.from("expedientes-terminados-pnp")
      .upload(ruta, new Blob([bytes], { type: "application/pdf" }), { upsert: false, contentType: "application/pdf" });
    if (errSubida) throw new Error("No se pudo guardar el legajo: " + errSubida.message);
    subido = ruta;
    const { data: fila, error } = await supabase.from("archivo_expedientes").insert({
      nota_id: nota.id, codigo: archivo.codigo, ubicacion: archivo.ubicacion, folios: archivo.folios,
      observacion: archivo.observacion, legajo_path: ruta, legajo_nombre: nombre, legajo_sha256: sha,
    }).select().single();
    if (error) {
      if (error.code === "23505") throw new Error(`El folder ${archivo.codigo} ya existe, o este caso ya fue archivado.`);
      if (faltaTablaArchivo(error)) throw new Error("El archivo todavía no está activado en el servidor.");
      throw new Error(error.message);
    }
    subido = null;
    const { error: errEstado } = await supabase.from("expedientes_remitidos")
      .update({ estado: "archivado", updated_at: new Date().toISOString() }).eq("nota_id", nota.id);
    if (errEstado) console.error(errEstado);
    try { localStorage.setItem(MEMORIA_UBICACION, archivo.ubicacion || ""); } catch { /* sin memoria */ }
    archivando = false;
    cerrarArchivar();
    // Armar el legajo tarda y el navegador bloquea una ventana que se abre sola después: el
    // rótulo se imprime desde el propio aviso.
    toast(`Archivado como ${archivo.codigo}. Imprima el rótulo y péguelo en el folder.`, "ok", 20000, EN_APP_ANDROID ? null : {
      boton: '<button type="button" class="btn-secondary">Imprimir rótulo</button>', alPulsar: () => imprimirRotulo(nota, fila),
    });
    if (!$("view-archivo").classList.contains("hidden")) await abrirArchivo();
    if (!$("view-recepcion").classList.contains("hidden")) await loadExpedientesRemitidos();
    if (!$("view-nota-detail").classList.contains("hidden")) await openNotaDetail(nota.id, { autoIA: false });
  } catch (err) {
    console.error("No se pudo archivar:", err);
    errEl.textContent = err.message || String(err);
    errEl.classList.remove("hidden");
  } finally {
    // Sin registro no debe quedar un legajo suelto en el almacenamiento.
    if (subido) await supabase.storage.from("expedientes-terminados-pnp").remove([subido]).catch(() => {});
    archivando = false;
    ocuparBoton(btn, false);
  }
});

function abrirLegajo(archivo, boton) {
  if (archivo) void abrirArchivoPrivado("expedientes-terminados-pnp", archivo.legajo_path, boton);
}

/** Rótulo para pegar en el folder manila: se imprime desde el navegador. */
function imprimirRotulo(nota, archivo) {
  if (EN_APP_ANDROID) { toast("El rótulo se imprime desde la página web, en una computadora: pestaña Archivo.", "info"); return; }
  const r = datosDelRotulo(nota, archivo);
  const ventana = window.open("", "_blank", "width=520,height=420");
  if (!ventana) { toast("El navegador bloqueó la ventana del rótulo. Permita ventanas emergentes e inténtelo de nuevo."); return; }
  ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Rótulo ${escapeHtml(r.codigo)}</title>
    <style>
      @page { size: 10cm 6cm; margin: 0; }
      body { margin: 0; font-family: Arial, sans-serif; color: #000; }
      .rotulo { box-sizing: border-box; width: 10cm; height: 6cm; padding: 0.5cm; border: 2px solid #000; display: flex; flex-direction: column; gap: 4px; }
      .codigo { font-size: 26pt; font-weight: 700; letter-spacing: 1px; }
      .persona { font-size: 12pt; font-weight: 700; }
      .dato { font-size: 10pt; }
    </style></head><body>
    <div class="rotulo">
      <div class="dato">EXPEDIENTE DISCIPLINARIO</div>
      <div class="codigo">${escapeHtml(r.codigo)}</div>
      <div class="persona">${escapeHtml(r.investigado)}</div>
      <div class="dato">Falta: ${escapeHtml(formatDate(r.fecha_falta))} · Infracción: ${escapeHtml(r.infraccion || "-")}</div>
      <div class="dato">Folios: ${escapeHtml(r.folios)} · ${escapeHtml(r.ubicacion || "")}</div>
    </div>
    </body></html>`);
  ventana.document.close();
  // Se imprime desde aquí: la política de seguridad (CSP) de la página, que hereda
  // esta ventana, no deja ejecutar scripts escritos dentro de ella.
  ventana.focus();
  ventana.print();
}

// ---------- Asistente de consulta flotante ----------
function agregarMensajeAsistente(role, texto, { recordar = true } = {}) {
  if (recordar) state.asistenteHistorial.push({ role, texto });
  const div = document.createElement("div");
  div.className = `asistente-msg ${role === "asistente" ? "asistente-msg-bot" : "asistente-msg-user"}`;
  div.textContent = texto;
  const mensajesEl = $("asistenteMensajes");
  mensajesEl.appendChild(div);
  mensajesEl.scrollTop = mensajesEl.scrollHeight;
}

$("btnAbrirAsistente")?.addEventListener("click", () => {
  $("asistenteWidget").classList.remove("hidden");
  if (!state.asistenteHistorial.length) {
    agregarMensajeAsistente("asistente", "Hola, soy el asistente de consulta de Moral y Disciplina. Puede preguntarme sobre el procedimiento (Nota Informativa → reincorporación → descargo → Orden de Sanción), sobre L21/L24, o sobre las directivas internas cargadas en el sistema.");
  }
});
$("btnCerrarAsistente")?.addEventListener("click", () => {
  $("asistenteWidget").classList.add("hidden");
});

$("asistenteForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("asistenteInput");
  const pregunta = input.value.trim();
  if (!pregunta) return;
  agregarMensajeAsistente("oficial", pregunta);
  input.value = "";
  const submitBtn = e.target.querySelector("button[type=submit]");
  ocuparBoton(submitBtn, true);
  try {
    const directivas = directivasParaIA(state.directivas.length ? state.directivas : await listarDirectivas(supabase));
    const { data, error } = await supabase.functions.invoke("asistente-md", {
      body: {
        catalogo: CATALOGO_ASISTENTE,
        directivas,
        historial: state.asistenteHistorial.slice(0, -1).slice(-8),
        pregunta,
      },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    agregarMensajeAsistente("asistente", data?.respuesta || "No se pudo obtener una respuesta.");
  } catch (err) {
    console.error(err);
    // Se muestra, pero no se le vuelve a enviar a la IA como si ella lo hubiera respondido.
    agregarMensajeAsistente("asistente", "Ocurrió un error al consultar: " + (err.message || err), { recordar: false });
  } finally {
    ocuparBoton(submitBtn, false);
  }
});

// ---------- Panel de métricas ----------
let chartsPanel = {};
let revisionPanel = 0;

// Mismas etapas que ya se muestran en el detalle de cada nota (Acta de No
// Descargo / Orden de Sanción), resumidas en una sola categoría por caso
// para el gráfico de estado.
// Un expediente está "concluido" cuando la Orden de Sanción ya fue notificada
// al investigado (con su cargo firmado): en este módulo no queda nada más que
// hacer salvo el cierre administrativo en Recepción.
function notaConcluida(n) {
  return !!n.orden_notificada_at || (!!n.archivo_leve_generada_at && !archivoPorNotificar(n));
}

// Grave/Muy Grave (con texto legal ya cargado en INFRACCIONES_GRAVES): el
// trámite de esta app es corto y distinto al de leves -- Falta -> (con o sin
// reincorporación) -> Informe Administrativo -- así que las 3 funciones de
// abajo (estado, color, mini-stepper) necesitan su propia rama; si no,
// mostraban "Reincorporación pendiente" para siempre y un stepper de 5 pasos
// (Imputación/Descargo/Sanción) que un caso así nunca completa.
function esGraveConTextoLegal(n) {
  const leve = /^L/i.test((n.codigo_infraccion || "").trim());
  const codigo = (n.codigo_infraccion || "").trim().toUpperCase().replace(/\s+/g, "");
  return !leve && !!INFRACCIONES_GRAVES[codigo];
}

// En el orden del trámite, para el gráfico del Panel.
const ETAPAS_EN_ORDEN = ["Reincorporación pendiente", "Notificación pendiente", "Pendiente de firma", "Plazo de descargo vigente",
  "Plazo vencido, pendiente", "Con descargo, evaluando", "Sanción generada", "Archivo por notificar",
  "Expediente recibido, falta el oficio", "Oficio hecho, falta la Hoja de Trámite", "Informe Administrativo (en curso)",
  "Informe Administrativo (cerrado)", "Archivado (sin sanción)", "Concluida"];

function remisionPendiente(n) { return pendienteDeRemision(n, state.remisiones, state.role === "admin"); }

function estadoDeNota(n) {
  // La remisión es la última etapa y es la accionable: el oficio y la Hoja de
  // Trámite se hacen después de archivar el expediente firmado.
  const falta = remisionPendiente(n);
  if (falta === "oficio") return "Expediente recibido, falta el oficio";
  if (falta === "ht") return "Oficio hecho, falta la Hoja de Trámite";
  if (n.archivo_leve_generada_at) return archivoPorNotificar(n) ? "Archivo por notificar" : "Archivado (sin sanción)";
  if (notaConcluida(n)) return "Concluida";
  if (esGraveConTextoLegal(n)) return n.fecha_reincorporacion ? "Informe Administrativo (cerrado)" : "Informe Administrativo (en curso)";
  if (!n.fecha_reincorporacion) return "Reincorporación pendiente";
  if (!n.imputacion_generada_at) return imputacionesGeneradas.has(n.id) ? "Pendiente de firma" : "Notificación pendiente";
  if (n.orden_sancion_generada_at) return "Sanción generada";
  if (n.fecha_descargo) return "Con descargo, evaluando";
  if (plazoDescargoVencido(n)) return "Plazo vencido, pendiente";
  return "Plazo de descargo vigente";
}

function claseEstadoNota(n) {
  const falta = remisionPendiente(n);
  if (falta) return falta === "oficio" ? "pill-warning" : "pill-info";
  if (archivoPorNotificar(n)) return "pill-warning";
  if (notaConcluida(n)) return "pill-yes";
  if (esGraveConTextoLegal(n)) return "pill-warning";
  if (n.orden_sancion_generada_at) return "pill-yes";
  if (n.fecha_descargo) return "pill-info";
  if (n.fecha_reincorporacion && n.imputacion_generada_at && plazoDescargoVencido(n)) return "pill-danger";
  if (n.imputacion_generada_at) return "pill-warning";
  return "pill-neutral";
}

// Bajo el nombre en la lista: cuántos días de "Continúan faltos" tiene el
// expediente, para no tener que abrirlo para saber que siguió sin presentarse.
function continuanFaltosChipHtml(n) {
  const entradas = entradasSeguimiento(n);
  if (!entradas.length) return "";
  const corto = (s) => `${formatDate(s.fecha).slice(0, 5)}${s.numero_nota ? ` · N.º ${escapeHtml(s.numero_nota)}` : ""}`;
  const resto = entradas.length > 3 ? ` (+${entradas.length - 3} anteriores)` : "";
  const detalle = entradas.map((s) => `${formatDate(s.fecha)} · N.º ${s.numero_nota || "-"}${s.archivo_nombre ? ` · ${s.archivo_nombre}` : ""}`).join("\n");
  return `<div class="muted small" title="${escapeHtml(detalle)}">Continúan faltos (${entradas.length}): ${entradas.slice(-3).map(corto).join(" | ")}${resto}</div>`;
}

function progresoNotaHtml(n) {
  const concluida = notaConcluida(n);
  if (esGraveConTextoLegal(n) && !concluida) {
    return `<div class="case-progress" title="${escapeHtml(estadoDeNota(n))}">
      <div class="case-progress-steps"><span class="is-done">1</span><span class="is-current">2</span></div>
      <span class="pill ${claseEstadoNota(n)}">${escapeHtml(estadoDeNota(n))}</span>
    </div>`;
  }
  if (n.archivo_leve_generada_at) {
    // Cerrado sin pasar por Sanción -- el stepper de 5 pasos de abajo nunca
    // llega al 5 para este caso, así que se le da su propio cierre de 3.
    return `<div class="case-progress is-concluida" title="${escapeHtml(estadoDeNota(n))}">
      <div class="case-progress-steps"><span class="is-done">1</span><span class="is-done">2</span><span class="is-done">3</span></div>
      <span class="pill ${claseEstadoNota(n)}">✓ ${escapeHtml(estadoDeNota(n))}</span>
    </div>`;
  }
  const paso = n.orden_sancion_generada_at ? 5 : n.fecha_descargo ? 4 : n.imputacion_generada_at ? 3 : n.fecha_reincorporacion ? 2 : 1;
  const etiquetas = ["Falta", "Reinc.", "Imput.", "Descargo", "Sanción"];
  return `<div class="case-progress ${concluida ? "is-concluida" : ""}" title="${escapeHtml(estadoDeNota(n))}">
    <div class="case-progress-steps">${etiquetas.map((etiqueta, i) => `<span class="${i + 1 <= paso ? "is-done" : ""} ${i + 1 === paso && !concluida ? "is-current" : ""}">${i + 1}</span>`).join("")}</div>
    <span class="pill ${claseEstadoNota(n)}">${concluida ? "✓ " : ""}${escapeHtml(estadoDeNota(n))}</span>
  </div>`;
}

// Una sola recomendación visible evita que el oficial tenga que leer toda la
// ruta del trámite para saber qué acción corresponde ahora.
function siguienteAccionNotaHtml(nota, isAdmin, actaGenerada, fechasPorCorregir = null, faltasOrden = []) {
  const leve = /^L/i.test((nota.codigo_infraccion || "").trim());
  const imputacion = !!nota.imputacion_generada_at;
  const plazoVencido = imputacion && !nota.fecha_descargo && plazoDescargoVencido(nota);
  const listoDescargo = imputacion && (!!nota.fecha_descargo || plazoVencido);
  const hayEvaluacion = !!(nota.sancion_analisis && String(nota.sancion_analisis).trim());
  const orden = !!nota.orden_sancion_generada_at;
  const notif = !!nota.orden_notificada_at;

  let icono = "flecha";
  let titulo = "Complete los datos de la falta";
  let detalle = "Registre el código de infracción para poder continuar con el trámite.";
  let tono = "is-pending";
  let destino = "datos"; // sección de la ficha a la que lleva «Ir a este paso» (lib/irAPaso.js)
  if (nota.archivo_leve_generada_at && !nota.archivo_leve_notificada_at) {
    icono = "firmar"; titulo = "Notifique la Resolución de Archivo"; destino = "archivo";
    detalle = "El caso se archivó sin sanción. Entregue la Resolución con cargo y registre aquí el cargo firmado y la fecha de la firma.";
  } else if (nota.archivo) {
    icono = "check"; tono = "is-done"; destino = "folder";
    titulo = "Trámite concluido";
    detalle = `El expediente está en el folder ${nota.archivo.codigo}${nota.archivo.ubicacion ? ` (${nota.archivo.ubicacion})` : ""}. No queda nada pendiente.`;
  } else if (nota.archivo_leve_generada_at) {
    destino = "";
    icono = "check"; titulo = "Trámite concluido (archivado)"; tono = "is-done";
    detalle = "El caso se archivó sin sanción: la conducta no se adecuaba a ningún código del Anexo I.";
    if (isAdmin) { destino = "folder"; tono = "is-ready"; detalle += " Falta guardarlo en su folder."; }
  } else if (orden && notif) {
    icono = "check"; tono = "is-done"; destino = "";
    titulo = "Expediente subido";
    detalle = "Consulte el estado de recepción física. Subir el PDF no confirma que el administrador recibió el documento físico.";
    if (isAdmin) {
      tono = "is-ready";
      if (esperaOficio(nota, state.remisiones || [])) {
        titulo = "Genere el oficio de remisión"; destino = "expediente";
        detalle = "El expediente firmado ya está subido. Genere el oficio y adjúntelo en Recepción; la Hoja de Trámite puede incorporarse cuando sea devuelta.";
        const oficio = [].concat(nota.expedientes || [])[0]?.numero_oficio;
        if (oficio) {
          titulo = "Adjunte el oficio firmado"; destino = "cierre";
          detalle = `El oficio ${oficio} ya tiene número. Cuando esté firmado, adjúntelo en Recepción.`;
        }
      } else if (esperaHojaDeTramite(nota, state.remisiones || [])) {
        titulo = "Adjunte la Hoja de Trámite"; destino = "cierre";
        detalle = "El oficio ya está adjunto. Adjunte en Recepción la Hoja de Trámite cuando la devuelvan recepcionada.";
      } else {
        titulo = "Guarde el expediente en su folder"; destino = "folder";
        detalle = "Ya tiene su oficio y su Hoja de Trámite. Al archivarlo se arma el legajo en PDF y se imprime el rótulo.";
      }
    }
  } else if (orden && ordenSinDescargoDesactualizada(nota)) {
    icono = "flecha"; titulo = "Vuelva a generar la Orden de Sanción"; destino = "orden";
    detalle = "Se generó cuando aún no había descargo. Ahora que está registrado, evalúelo y genere la Orden de nuevo.";
  } else if (orden) {
    icono = "firmar"; titulo = "Cargue el expediente firmado"; destino = "cargo";
    detalle = "Suba el legajo completo firmado en un PDF y confirme la fecha de notificación.";
  } else if (!nota.codigo_infraccion) {
    // valores por defecto
  } else if (!leve) {
    const codigoNormalizado = (nota.codigo_infraccion || "").trim().toUpperCase().replace(/\s+/g, "");
    if (INFRACCIONES_GRAVES[codigoNormalizado]) {
      icono = "descargar"; titulo = "Genere el Informe Administrativo"; tono = "is-ready"; destino = "informe";
      detalle = nota.fecha_reincorporacion
        ? "Complete las firmas y descargue el Informe Administrativo (.zip) que documenta el caso y lo remite al órgano disciplinario competente."
        : "La ausencia sigue en curso, pero ya puede generar el Informe Administrativo \"a la fecha\": no hace falta esperar la reincorporación.";
    } else {
      icono = "info"; titulo = "Falta grave o muy grave"; destino = "";
      detalle = "Todavía no hay texto legal verificado en la app para este código, así que el Informe Administrativo no está disponible aquí. Continúe el trámite según el procedimiento que corresponde.";
    }
  } else if (!nota.fecha_reincorporacion) {
    titulo = "Registre la reincorporación"; destino = "reincorporacion";
    detalle = "Complete fecha, hora y N.º de nota de reincorporación para habilitar la Imputación.";
  } else if (!imputacion && imputacionesGeneradas.has(nota.id)) {
    icono = "firmar"; titulo = "Registre la fecha de firma"; tono = "is-ready"; destino = "firma";
    detalle = "La Imputación ya se generó. Cuando el efectivo la firme, registre ese día en «Fecha de notificación»: desde ahí corre el plazo del descargo.";
  } else if (!imputacion) {
    icono = "descargar"; titulo = "Genere la Imputación"; tono = "is-ready"; destino = "";
    detalle = "Revise los datos y descargue la Imputación. Cuando el efectivo la firme, registre la fecha de la firma: desde ahí corre el plazo del descargo.";
  } else if (!nota.fecha_descargo && !plazoVencido) {
    icono = "reloj"; titulo = "Espere o registre el descargo"; destino = "descargo";
    detalle = `El plazo está vigente hasta el ${formatDate(fechaLimiteDescargo(nota))}. Si el investigado lo presenta antes, regístrelo aquí.`;
  } else if (plazoVencido && !actaGenerada) {
    icono = "alerta"; titulo = "Genere el Acta de No Descargo"; tono = "is-urgent"; destino = "acta";
    detalle = "El plazo venció sin descargo registrado. Genere el acta antes de continuar con la evaluación.";
  } else if (listoDescargo && faltasOrden.length) {
    // Sin esto el formulario de la Orden ni aparece: mandar a evaluarla no servía de nada.
    icono = "info"; titulo = "Complete lo que falta para la Orden"; destino = "orden";
    detalle = faltasOrden.join(" ");
  } else if (listoDescargo && !hayEvaluacion) {
    icono = "estrella"; titulo = "Complete la evaluación"; tono = "is-ready"; destino = "evaluacion";
    detalle = "Resuma el descargo, redacte el análisis y elija el tercio de la sanción.";
  } else if (listoDescargo && !orden) {
    icono = "descargar"; titulo = "Genere la Orden de Sanción"; tono = "is-ready"; destino = "orden";
    detalle = "La evaluación está lista. Revise los datos y descargue la Orden.";
  }
  if (fechasPorCorregir) {
    icono = "alerta"; titulo = "Corrija las fechas de este caso"; tono = "is-urgent";
    ({ detalle, destino } = fechasPorCorregir);
  }
  const sugerido = isAdmin && titulo === "Complete los datos de la falta" ? codigoSugeridoPorSeguimiento(nota) : null;
  if (sugerido) detalle = `Por los días de ausencia registrados (${sugerido.dias}) corresponde ${sugerido.codigo}. Use el botón «Usar ${sugerido.codigo}» de abajo o escríbalo en «Código de infracción».`;
  return `<aside class="next-action ${tono}" aria-label="Siguiente acción recomendada">
    <span class="next-action-icon">${svgIco(icono)}</span>
    <div><span class="eyebrow">Siguiente paso</span><strong>${escapeHtml(titulo)}</strong><p>${escapeHtml(detalle)}</p>
      ${destino ? `<button type="button" class="btn-secondary next-action-ir hidden" data-ir-a="${destino}">Ir a este paso ↓</button>` : ""}</div>
  </aside>`;
}

// Guía del trámite: cada etapa con su estado -- completo / pendiente /
// vencido / no disponible todavía -- para que el oficial vea de un vistazo
// qué sigue sin abrir cada sección.
function cronologiaNotaHtml(nota) {
  const LABEL = { completo: "Completo", pendiente: "Pendiente", vencido: "Vencido", nd: "No disponible" };
  const ICON = { completo: "✓", pendiente: "•", vencido: "!", nd: "–" };
  const render = (etapas) => `<ol class="tramite-etapas">${etapas.map((e) => `
    <li class="tramite-etapa te-${e.estado}">
      <span class="te-icon">${ICON[e.estado]}</span>
      <span class="te-nombre">${escapeHtml(e.titulo)}${e.fecha && e.estado === "completo" ? ` <span class="muted small">— ${formatDate(fechaLima(e.fecha))}</span>` : ""}</span>
      <span class="te-estado">${LABEL[e.estado]}</span>
    </li>`).join("")}</ol>`;

  // Los "Continúan faltos" van entre el hecho y la reincorporación, que es el
  // orden real en que ocurren.
  const diasSeguimiento = entradasSeguimiento(nota).length;
  const continuan = diasSeguimiento
    ? [{ titulo: `Continúan faltos — ${diasSeguimiento} ${diasSeguimiento === 1 ? "día" : "días"}`, fecha: null, estado: "completo" }]
    : [];

  const leve = /^L/i.test((nota.codigo_infraccion || "").trim());
  const codigoNormalizado = (nota.codigo_infraccion || "").trim().toUpperCase().replace(/\s+/g, "");
  if (!leve && INFRACCIONES_GRAVES[codigoNormalizado]) {
    // Grave o Muy Grave: el trámite de esta app termina en el Informe
    // Administrativo (documenta y REMITE el caso a otra instancia), no en
    // la cadena Imputación → Orden de Sanción, que es solo para leves. Sin
    // esta rama, las etapas de abajo quedaban en "No disponible" para
    // siempre y no mencionaban la acción que sí aplica aquí.
    return render([
      { titulo: "Hecho registrado", fecha: nota.created_at, estado: "completo" },
      ...continuan,
      { titulo: "Reincorporación", fecha: nota.fecha_reincorporacion, estado: nota.fecha_reincorporacion ? "completo" : "pendiente" },
      { titulo: "Informe Administrativo (remitido a otra instancia)", fecha: null, estado: "pendiente" },
    ]);
  }

  if (nota.archivo_leve_generada_at) {
    // Cerrado sin pasar por Sanción -- sin esta rama, "Orden de Sanción" y
    // "Cierre" quedaban en "Pendiente" para siempre en un caso ya resuelto.
    return render([
      { titulo: "Hecho registrado", fecha: nota.created_at, estado: "completo" },
      ...continuan,
      { titulo: "Reincorporación", fecha: nota.fecha_reincorporacion, estado: nota.fecha_reincorporacion ? "completo" : "pendiente" },
      { titulo: "Imputación / notificación", fecha: nota.imputacion_generada_at, estado: "completo" },
      { titulo: "Descargo", fecha: nota.fecha_descargo, estado: "completo" },
      { titulo: "Archivado sin sanción", fecha: nota.archivo_leve_generada_at, estado: "completo" },
      { titulo: "Notificación del archivo", fecha: nota.archivo_leve_notificada_at, estado: nota.archivo_leve_notificada_at ? "completo" : "pendiente" },
    ]);
  }

  const exp = expedienteDe(nota);
  const vencidoDescargo = !!nota.imputacion_generada_at && !nota.fecha_descargo && plazoDescargoVencido(nota);
  const desactualizada = ordenSinDescargoDesactualizada(nota);
  const hayEvaluacion = !desactualizada && (!!(nota.sancion_analisis && String(nota.sancion_analisis).trim()) || !!nota.orden_sancion_generada_at);
  const listoDescargo = nota.fecha_descargo || vencidoDescargo;
  const cerrado = !!(nota.orden_notificada_at || (exp && (exp.numero_oficio || exp.numero_ht)));

  const nd = "nd";
  const plazoApelacion = estadoApelacion(nota);
  return render([
    { titulo: "Hecho registrado", fecha: nota.created_at, estado: "completo" },
    ...continuan,
    { titulo: "Reincorporación", fecha: nota.fecha_reincorporacion, estado: nota.fecha_reincorporacion ? "completo" : "pendiente" },
    { titulo: "Imputación / notificación", fecha: nota.imputacion_generada_at, estado: nota.imputacion_generada_at ? "completo" : (nota.fecha_reincorporacion ? "pendiente" : nd) },
    { titulo: "Descargo", fecha: nota.fecha_descargo, estado: nota.fecha_descargo ? "completo" : (!nota.imputacion_generada_at ? nd : (vencidoDescargo ? "vencido" : "pendiente")) },
    { titulo: "Evaluación del descargo", fecha: null, estado: !listoDescargo ? nd : (hayEvaluacion ? "completo" : "pendiente") },
    { titulo: "Orden de Sanción", fecha: desactualizada ? null : nota.orden_sancion_generada_at, estado: nota.orden_sancion_generada_at && !desactualizada ? "completo" : (listoDescargo ? "pendiente" : nd) },
    { titulo: "Cierre (notificación / expediente)", fecha: nota.orden_notificada_at, estado: cerrado ? "completo" : (nota.orden_sancion_generada_at ? "pendiente" : nd) },
    { titulo: "Plazo para apelar (3 días hábiles)", fecha: plazoApelacion?.limite || null, estado: !plazoApelacion ? nd : (plazoApelacion.estado === "vigente" ? "pendiente" : "completo") },
  ]);
}

function colorTema(varName) {
  return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
}

const MESES_CORTO_PANEL = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function etiquetaMesPanel(ym) {
  if (ym === PERIODO_ACUMULADO) return `Acumulado desde ${etiquetaMesPanel(INICIO_INFORME.slice(0, 7))}`;
  const [y, m] = ym.split("-");
  const nombre = MESES_CORTO_PANEL[Number(m) - 1] || m;
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${y}`;
}

function mesesConDatos(notas) {
  const set = new Set();
  notas.forEach((n) => { if (n.fecha_falta) set.add(n.fecha_falta.slice(0, 7)); });
  return [...set].sort().reverse();
}

// Resumen mensual: por código de infracción, y quién es reiterativo (más de 3
// faltas en el mes). La tabla de reiterativos es SIN nombre -- solo grado y el
// detalle de códigos -- pensada para poder compartirse sin exponer identidades;
// la lista que se abre al tocar un recuadro sí trae nombres (ver abajo).
function calcularResumenMensual(ym) {
  const { total, efectivos } = resumenDelMes(state.notas, ym, undefined, INICIO_INFORME);
  const codigoDe = (n) => (n.codigo_infraccion || "").trim() || "Sin código";
  const codigoCounts = {};
  efectivos.forEach((e) => e.notas.forEach((n) => {
    const c = codigoDe(n);
    codigoCounts[c] = (codigoCounts[c] || 0) + 1;
  }));
  const masDe3 = efectivos
    .filter((e) => e.faltas > 3)
    .map((e) => {
      const conteo = {};
      e.notas.forEach((n) => { const c = codigoDe(n); conteo[c] = (conteo[c] || 0) + 1; });
      return { grado: e.grado, faltas: e.faltas, conteo };
    });
  const horasTotales = efectivos.reduce((s, e) => s + e.horasTotales, 0);
  return {
    total,
    efectivos,
    horasTotales,
    duracionTotal: formatearDuracionHoras(horasTotales),
    efectivosDistintos: efectivos.length,
    reiterativos: efectivos.filter((e) => e.faltas > 1).length,
    codigoCounts,
    masDe3,
  };
}

// Cada recuadro del resumen abre la lista de efectivos que le corresponde.
const LISTAS_RESUMEN = {
  // La sumatoria: todos los efectivos, de quien más tiempo acumula a quien menos.
  tiempo: { filtro: () => true, orden: (a, b) => b.horasTotales - a.horasTotales, titulo: (n, r, mes) => `Tiempo ausente acumulado por ${n} ${n === 1 ? "efectivo" : "efectivos"} en ${mes}` },
  faltas: { filtro: () => true, titulo: (n, r, mes) => `Las ${r.total} faltas, por efectivo (${n}), en ${mes}` },
  efectivos: { filtro: () => true, titulo: (n, r, mes) => `${n} ${n === 1 ? "efectivo faltó" : "efectivos faltaron"} en ${mes}` },
  reiterativos: { filtro: (e) => e.faltas > 1, titulo: (n, r, mes) => `${n} ${n === 1 ? "reiterativo" : "reiterativos"} (2 o más faltas) en ${mes}` },
  masDe3: { filtro: (e) => e.faltas > 3, titulo: (n, r, mes) => `${n} con más de 3 faltas en ${mes}` },
};
let listaResumenActiva = null;
let efectivosListaResumen = [];

const diaMesCorto = (f) => { const [, m, d] = String(f).split("-"); return `${d}/${m}`; };

function pintarListaResumen(r, ym) {
  const def = LISTAS_RESUMEN[listaResumenActiva];
  $("resumenLista").classList.toggle("hidden", !def);
  if (!def) return;
  const filas = r.efectivos.filter(def.filtro);
  if (def.orden) filas.sort(def.orden);
  efectivosListaResumen = filas;
  const periodo = ym === PERIODO_ACUMULADO ? `el ${etiquetaMesPanel(ym).replace(/^Acumulado/, "acumulado")}` : etiquetaMesPanel(ym);
  // El informe a DIRREHUM rige desde INICIO_INFORME: antes de eso no hay descuento.
  const etiquetaInicio = etiquetaMesPanel(INICIO_INFORME.slice(0, 7));
  const aplicaDescuento = ym === PERIODO_ACUMULADO || ym >= INICIO_INFORME.slice(0, 7);
  $("resumenListaTitulo").textContent = def.titulo(filas.length, r, periodo);
  const faltas = filas.reduce((s, e) => s + e.faltas, 0);
  const horas = filas.reduce((s, e) => s + e.horasTotales, 0);
  const descuentos = filas.map((e) => descuentoDeNotas(e.notas));
  const totalDescuento = {
    monto: descuentos.reduce((s, d) => s + d.monto, 0),
    dias: descuentos.reduce((s, d) => s + d.dias, 0),
    diasSinMonto: descuentos.reduce((s, d) => s + d.diasSinMonto, 0),
  };
  const gradosSinMonto = [...new Set(descuentos.flatMap((d) => d.gradosSinMonto))];
  const cumplen = descuentos.filter(cumpleMinimo).length;
  const descuentoTxt = aplicaDescuento
    ? ` · descuento aprox. a requerir ${textoDescuento(totalDescuento)} por ${textoDias(totalDescuento.dias)} faltados (${cumplen} ${cumplen === 1 ? "efectivo llega" : "efectivos llegan"} a ${textoDias(DIAS_MINIMOS)} o más)`
      + (gradosSinMonto.length ? ` (sin monto de sueldo cargado para: ${gradosSinMonto.join(", ")})` : "")
    : ` · sin descuento: el informe a DIRREHUM rige desde ${etiquetaInicio}`;
  $("resumenListaSubtitulo").textContent = filas.length
    ? `${faltas} ${faltas === 1 ? "falta" : "faltas"} · ${formatearDuracionHoras(horas)} de ausencia sumada${descuentoTxt}. Toque un nombre para abrir su ficha. Esta lista lleva nombres; la tabla de reiterativos de abajo sigue siendo anónima.`
    : "";
  const remuneraciones = Object.entries(REMUNERACION).map(([g, m]) => `${g} ${formatearSoles(m)}`).join(" · ");
  $("resumenListaNota").textContent = `Descuento aprox. = remuneración del grado ÷ 30 × días faltados (sin la bonificación por riesgo de vida). Un día faltado se completa cada 24:00 h de ausencia acumulada en el período elegido; lo que sobra no cuenta hasta completar otro día (47:00 h = 1 día y sobran 23:00 h). Solo se muestra a quien ya completó ${textoDias(DIAS_MINIMOS)} (24:00 h). Aquí el tiempo va en días y horas, sin minutos; los días y minutos exactos se cuentan en el informe. El informe rige desde ${etiquetaInicio}. Remuneraciones usadas: ${remuneraciones}; los demás grados quedan ${INDETERMINADO} hasta cargar su monto. La app no descuenta: el monto es el que se requiere a DIRREHUM, que paga por días efectivamente laborados. Los casos sin reincorporar cuentan hasta hoy y pueden cambiar. La suma de tiempo sirve solo para solicitar el descuento: no cambia la infracción, cada falta conserva su propio código (dos faltas de 23:30 h siguen siendo dos L21, no una G39).`;
  $("resumenListaEmpty").classList.toggle("hidden", filas.length > 0);
  $("resumenListaEmpty").textContent = "Nadie en este grupo este mes.";
  $("resumenListaBody").innerHTML = filas.map((e, i) => {
    const fechas = e.fechas.map((f) => `<span class="pill pill-neutral">${escapeHtml(diaMesCorto(f))}</span>`).join("");
    const codigos = Object.entries(e.porCodigo).sort((a, b) => b[1] - a[1])
      .map(([c, k]) => `<span class="pill pill-yes">${escapeHtml(c)}${k > 1 ? ` ×${k}` : ""}</span>`).join("");
    const aprox = e.aproximado ? ` <span class="muted" title="Aproximado: a algún caso le falta la hora">≈</span>` : "";
    const enCurso = e.enCurso ? ` <span class="pill pill-warning" title="Todavía sin reincorporar: cuenta hasta hoy">en curso</span>` : "";
    const d = descuentos[i];
    const pista = `Sin monto de sueldo cargado para el grado ${escapeHtml(d.gradosSinMonto.join(", "))}`;
    const sobran = d.minutosSobrantes >= 60 ? ` · sobran ${formatearDuracionHoras(d.minutosSobrantes / 60)}` : "";
    const provisional = e.enCurso ? " · provisional" : "";
    // Solo lleva monto quien ya completó el mínimo de días; a los demás no se les
    // pone un importe para que no haya equivocación.
    const montoTxt = !aplicaDescuento
      ? `<span class="muted" title="El informe a DIRREHUM rige desde ${escapeHtml(etiquetaInicio)}">—</span>`
      : !cumpleMinimo(d)
        ? `<span class="muted" title="Todavía no completa ${textoDias(DIAS_MINIMOS)}">—</span><div class="muted small">aún no completa ${textoDias(DIAS_MINIMOS)}${sobran}${provisional}</div>`
        : (d.diasSinMonto >= d.dias
          ? `<span class="pill pill-warning" title="${pista}">${INDETERMINADO}</span>`
          : `<strong>${escapeHtml(formatearSoles(d.monto))}</strong>`
            + (d.diasSinMonto ? ` <span class="pill pill-warning" title="${pista}: ${d.diasSinMonto} día(s) no están sumados">+ ${INDETERMINADO}</span>` : ""))
          + `<div class="muted small">${textoDias(d.dias)}${sobran}${provisional}</div>`;
    return `<tr>
      <td class="case-title"><button type="button" class="link-btn" data-i="${i}" title="Abrir su ficha completa">${escapeHtml(nombreInvestigadoVisible(e, true))}</button></td>
      <td>${e.faltas}</td>
      <td><div class="codes-cell">${fechas}</div></td>
      <td>${escapeHtml(formatearDuracionHoras(e.horasTotales))}${aprox}${enCurso}</td>
      <td class="monto">${montoTxt}</td>
      <td><div class="codes-cell">${codigos}</div></td>
    </tr>`;
  }).join("");
}

function renderResumenMensual(ym) {
  if (!ym) return;
  const r = calcularResumenMensual(ym);
  const tile = (clave, valor, etiqueta) => {
    const activo = listaResumenActiva === clave;
    return `<button type="button" class="stat-tile stat-tile-btn${activo ? " activo" : ""}" data-lista="${clave}" aria-pressed="${activo}"><div class="stat-value">${valor}</div><div class="stat-label">${etiqueta}</div></button>`;
  };
  $("resumenMensualStats").innerHTML =
    tile("faltas", r.total, "Faltas registradas") +
    tile("efectivos", r.efectivosDistintos, "Efectivos distintos") +
    tile("tiempo", r.duracionTotal, "Ausencia acumulada") +
    tile("reiterativos", r.reiterativos, "Reiterativos (2+)") +
    tile("masDe3", r.masDe3.length, "Con más de 3 faltas");
  pintarListaResumen(r, ym);
  const acumulado = ym === PERIODO_ACUMULADO;
  const desdeTxt = `acumulado desde ${etiquetaMesPanel(INICIO_INFORME.slice(0, 7))}`;
  $("resumenPeriodoTxt").textContent = acumulado ? `en el ${desdeTxt}` : "en el mes";
  $("resumenReiterativosEmpty").textContent = acumulado ? `Nadie superó las 3 faltas en el ${desdeTxt}.` : "Nadie superó las 3 faltas este mes.";
  const codigosOrdenados = Object.entries(r.codigoCounts).sort((a, b) => b[1] - a[1]);
  $("resumenCodigoBody").innerHTML = codigosOrdenados.length
    ? codigosOrdenados.map(([c, n]) => `<tr><td><span class="pill pill-yes">${escapeHtml(c)}</span></td><td>${n}</td></tr>`).join("") +
      `<tr class="total"><td>Total</td><td>${r.total}</td></tr>`
    : `<tr><td colspan="2" class="muted small">Sin faltas registradas este mes.</td></tr>`;

  $("resumenReiterativosEmpty").classList.toggle("hidden", r.masDe3.length > 0);
  $("resumenReiterativosBody").innerHTML = r.masDe3.map((p, i) => `
    <tr>
      <td class="case-title">Reiterativo N.° ${i + 1}</td>
      <td><span class="badge">${escapeHtml(p.grado || "-")}</span></td>
      <td>${p.faltas}</td>
      <td><div class="codes-cell">${Object.entries(p.conteo).map(([c, n]) => `<span class="pill pill-yes">${escapeHtml(c)} ×${n}</span>`).join("")}</div></td>
    </tr>`).join("");
}

function inicializarResumenMensual(notas) {
  const meses = mesesConDatos(notas);
  const sel = $("resumenMesSelect");
  if (!meses.length) { sel.innerHTML = ""; return; }
  const previo = sel.value;
  sel.innerHTML = [PERIODO_ACUMULADO, ...meses].map((m) => `<option value="${m}">${etiquetaMesPanel(m)}</option>`).join("");
  sel.value = [PERIODO_ACUMULADO, ...meses].includes(previo) ? previo : meses[0];
  renderResumenMensual(sel.value);
}
$("resumenMesSelect")?.addEventListener("change", (e) => renderResumenMensual(e.target.value));
// Tocar un recuadro abre su lista; tocarlo otra vez (o la ✕) la cierra. Al
// cambiar de mes la lista abierta se queda y se vuelve a calcular.
$("resumenMensualStats")?.addEventListener("click", (e) => {
  const clave = e.target.closest("[data-lista]")?.dataset.lista;
  if (!clave) return;
  listaResumenActiva = listaResumenActiva === clave ? null : clave;
  renderResumenMensual($("resumenMesSelect").value);
  if (listaResumenActiva) $("resumenLista").scrollIntoView({ block: "nearest", behavior: "smooth" });
});
$("btnCerrarResumenLista")?.addEventListener("click", () => {
  listaResumenActiva = null;
  renderResumenMensual($("resumenMesSelect").value);
});
$("resumenListaBody")?.addEventListener("click", (e) => {
  const efectivo = efectivosListaResumen[Number(e.target.closest("button[data-i]")?.dataset.i)];
  if (!efectivo) return;
  // La ficha muestra TODOS los expedientes de la persona, no solo los del mes.
  const persona = personasDeLaLista().find((g) => mismoEfectivo(g.notas[0], efectivo.notas[0]));
  if (!persona) return;
  showView("view-seguimiento");
  seleccionarPersona(persona);
});

// El número al final de cada barra: sin él había que pasar el ratón, y en un celular no hay.
const numeroEnBarra = {
  id: "numeroEnBarra",
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.fillStyle = colorTema("--text");
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    chart.getDatasetMeta(0).data.forEach((barra, i) => ctx.fillText(String(chart.data.datasets[0].data[i]), barra.x + 6, barra.y));
    ctx.restore();
  },
};

// Una etiqueta larga en dos líneas, cortada en el espacio más cercano a la mitad.
function etiquetaEnDosLineas(texto) {
  if (texto.length <= 20) return texto;
  const cortes = [...texto.matchAll(/ /g)].map((m) => m.index);
  const corte = cortes.sort((a, b) => Math.abs(a - texto.length / 2) - Math.abs(b - texto.length / 2))[0];
  return corte ? [texto.slice(0, corte), texto.slice(corte + 1)] : texto;
}

// Chart.js solo se descarga la primera vez que se abre el Panel (no en cada
// carga de la app). Se cachea la promesa para no repetir la descarga.
let _chartMod = null;
function cargarChart() {
  if (!_chartMod) {
    _chartMod = import("https://esm.sh/chart.js@4.4.4/auto").then((m) => {
      const Chart = m.Chart || m.default;
      Chart.defaults.font.family = getComputedStyle(document.body).fontFamily; // la letra de la página
      return Chart;
    });
    // Sin conexión no se recuerda el fallo: al volver a abrir el Panel se intenta otra vez.
    _chartMod.catch(() => { _chartMod = null; });
  }
  return _chartMod;
}

async function renderPanel() {
  const revision = ++revisionPanel;
  const notas = state.notas;
  $("panelEmpty").classList.toggle("hidden", notas.length > 0);
  $("panelContenido").classList.toggle("hidden", notas.length === 0);
  Object.values(chartsPanel).forEach((c) => c.destroy());
  chartsPanel = {};
  if (!notas.length) return;
  inicializarResumenMensual(notas);
  let Chart;
  try {
    Chart = await cargarChart();
    if (revision !== revisionPanel) return;
  } catch (err) {
    console.error(err); toast("No se pudieron cargar los gráficos. Revise la conexión."); return;
  }

  const text = colorTema("--text");
  const textMuted = colorTema("--text-muted");
  const border = colorTema("--border");
  const accent = colorTema("--accent");
  const accentSoft = colorTema("--accent-soft");

  const pendientesVencidos = notas.filter((n) =>
    n.fecha_reincorporacion && n.imputacion_generada_at && !n.fecha_descargo && !n.orden_sancion_generada_at && plazoDescargoVencido(n)
  ).length;
  const sancionados = notas.filter((n) => n.orden_sancion_generada_at).length;
  $("panelStats").innerHTML = `
    <div class="stat-tile"><div class="stat-value">${notas.length}</div><div class="stat-label">Casos totales</div></div>
    <div class="stat-tile"><div class="stat-value">${pendientesVencidos}</div><div class="stat-label">Plazo vencido sin resolver</div></div>
    <div class="stat-tile"><div class="stat-value">${sancionados}</div><div class="stat-label">Con sanción generada</div></div>
  `;

  pintarTableroExtra(notas);

  const estadoCounts = {};
  notas.forEach((n) => { const e = estadoDeNota(n); estadoCounts[e] = (estadoCounts[e] || 0) + 1; });
  const etapas = [...ETAPAS_EN_ORDEN.filter((e) => estadoCounts[e]), ...Object.keys(estadoCounts).filter((e) => !ETAPAS_EN_ORDEN.includes(e))];

  const codigoCounts = {};
  notas.forEach((n) => { const c = (n.codigo_infraccion || "").trim() || "Sin código"; codigoCounts[c] = (codigoCounts[c] || 0) + 1; });
  const codigosOrdenados = Object.entries(codigoCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);

  const mesesCounts = {};
  notas.forEach((n) => {
    if (!n.fecha_falta) return;
    const mes = n.fecha_falta.slice(0, 7);
    mesesCounts[mes] = (mesesCounts[mes] || 0) + 1;
  });
  const mesesOrdenados = Object.keys(mesesCounts).sort();
  const mesesLabels = mesesOrdenados.map((m) => {
    const [y, mm] = m.split("-");
    return `${MESES_CORTO_PANEL[Number(mm) - 1]} ${y}`;
  });

  // Barras y no un círculo: hay más de diez etapas y los colores se repetían, así que dos
  // etapas distintas se veían iguales. Se llama «etapas» y no «estado» porque la app Android
  // ya instalada le pone a «estado» los adornos del círculo.
  $("chartEstado").parentElement.style.height = `${Math.max(260, etapas.length * 32 + 12)}px`;
  $("chartEstado").setAttribute("aria-label", `Casos por etapa: ${etapas.map((e) => `${e}, ${estadoCounts[e]}`).join("; ")}.`);
  chartsPanel.etapas = new Chart($("chartEstado"), {
    type: "bar",
    data: {
      labels: etapas.map(etiquetaEnDosLineas),
      datasets: [{ data: etapas.map((e) => estadoCounts[e]), backgroundColor: accent, borderRadius: 4, maxBarThickness: 18 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: "y",
      layout: { padding: { right: 34 } },
      plugins: { legend: { display: false } },
      scales: { x: { display: false, beginAtZero: true }, y: { ticks: { color: text, font: { size: 11 }, autoSkip: false }, grid: { display: false }, border: { display: false } } },
    },
    plugins: [numeroEnBarra],
  });

  $("chartCodigo").setAttribute("aria-label", `Faltas por código: ${codigosOrdenados.map(([c, n]) => `${c}, ${n}`).join("; ")}.`);
  $("chartTendencia").setAttribute("aria-label", `Faltas por mes: ${mesesLabels.map((m, i) => `${m}, ${mesesCounts[mesesOrdenados[i]]}`).join("; ")}.`);
  chartsPanel.codigo = new Chart($("chartCodigo"), {
    type: "bar",
    data: {
      labels: codigosOrdenados.map((e) => e[0]),
      datasets: [{ data: codigosOrdenados.map((e) => e[1]), backgroundColor: accent, borderRadius: 4, maxBarThickness: 18 }],
    },
    plugins: [numeroEnBarra],
    options: {
      responsive: true, maintainAspectRatio: false,
      indexAxis: "y",
      layout: { padding: { right: 34 } },
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: textMuted, precision: 0 }, grid: { color: border } },
        y: { ticks: { color: text }, grid: { display: false } },
      },
    },
  });

  chartsPanel.tendencia = new Chart($("chartTendencia"), {
    type: "line",
    data: {
      labels: mesesLabels,
      datasets: [{
        data: mesesOrdenados.map((m) => mesesCounts[m]),
        borderColor: accent, backgroundColor: accentSoft,
        fill: true, tension: 0.3, pointRadius: 3, pointBackgroundColor: accent,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: textMuted }, grid: { display: false } },
        y: { ticks: { color: textMuted, precision: 0 }, grid: { color: border }, beginAtZero: true },
      },
    },
  });
}

// Tablero: plazos por vencer, tiempos promedio y casos por instructor.
function pintarTableroExtra(notas) {
  const plazos = plazosPorVencer(notas);
  $("panelPlazos").innerHTML = plazos.length
    ? `<ul class="agenda-list">${plazos.map((p) => `<li><button type="button" class="btn-ghost" data-abrir-nota="${p.nota.id}">${escapeHtml(nombreInvestigadoVisible(p.nota))}</button> — ${escapeHtml(p.tipo)}: vence el <strong>${formatDate(p.vence)}</strong>${p.vence === hoyLima() ? " (hoy)" : ""} · ${escapeHtml(p.nota.oficial_constato || "")}</li>`).join("")}</ul>`
    : '<p class="muted small">Ningún plazo vence en los próximos 3 días hábiles.</p>';
  $("panelPlazos").querySelectorAll("[data-abrir-nota]").forEach((b) => b.addEventListener("click", () => openNotaDetail(b.dataset.abrirNota)));
  $("panelTiempos").innerHTML = tiemposPromedio(notas).map((t) => `
    <div class="stat-tile"><div class="stat-value">${t.dias === null ? "—" : `${String(t.dias).replace(".", ",")} d`}</div>
    <div class="stat-label">${escapeHtml(t.etiqueta)} <span class="muted">(${t.casos} casos)</span></div></div>`).join("");
  $("panelInstructores").innerHTML = porInstructor(notas).map((f) =>
    `<tr><td>${escapeHtml(f.instructor)}</td><td>${f.total}</td><td>${f.abiertos}</td><td>${f.concluidos}</td></tr>`).join("");
}

// Reporte mensual para el superior, en Excel, armado con los datos de la página.
async function descargarReporteMensual() {
  const elegido = $("resumenMesSelect")?.value || "";
  const mes = /^\d{4}-\d{2}$/.test(elegido) ? elegido : hoyLima().slice(0, 7);
  const boton = $("btnReporteMensual");
  ocuparBoton(boton, true, "Armando...");
  try {
    const XLSX = await import("https://esm.sh/xlsx@0.18.5");
    const r = reporteMensual(state.notas, mes, estadoDeNota);
    const titulo = `Reporte mensual de Moral y Disciplina — ${etiquetaMesPanel(mes)}`;
    const generado = `Generado el ${formatDate(hoyLima())} a las ${horaLima()}`;
    const libro = XLSX.utils.book_new();
    const hoja = (nombre, filas) => XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre);
    hoja("Resumen", [[titulo], [generado], [], ["Indicador", "Cantidad"], ...r.resumen, [],
      ["Tiempo promedio (días de calendario)", "Días", "Casos"], ...r.tiempos.map((t) => [t.etiqueta, t.dias ?? "—", t.casos])]);
    hoja("Por código", [["Código", "Faltas"], ...r.porCodigo]);
    hoja("Por estado", [["Estado", "Casos"], ...r.porEstado]);
    hoja("Por instructor", [["Instructor", "Total", "Abiertos", "Concluidos"], ...r.porInstructor.map((f) => [f.instructor, f.total, f.abiertos, f.concluidos])]);
    hoja("Sanciones", [["Sanción impuesta en el mes", "Órdenes"], ...r.sanciones]);
    hoja("Casos del mes", [["Fecha de la falta", "Grado", "Apellidos y nombres", "Código", "Instructor", "Estado"],
      ...r.casos.map((n) => [formatDate(n.fecha_falta), n.grado || "", `${(n.apellidos || "").toUpperCase()} ${n.nombres || ""}`.trim(), (n.codigo_infraccion || "").toUpperCase(), n.oficial_constato || "", estadoDeNota(n)])]);
    XLSX.writeFile(libro, `reporte_mensual_${mes}.xlsx`);
    toast("Reporte mensual descargado.", "ok");
  } catch (err) {
    console.error(err);
    toast("No se pudo armar el reporte: " + (err.message || err));
  } finally {
    ocuparBoton(boton, false);
  }
}
$("btnReporteMensual")?.addEventListener("click", () => void descargarReporteMensual());

// Lectura con IA de los escaneos antiguos, de uno en uno y con opción a detener.
let lecturaEscaneos = null;
async function leerEscaneosPendientes() {
  const estado = $("escaneosBuscadorEstado");
  const boton = $("btnLeerEscaneos");
  const parar = $("btnPararEscaneos");
  const notas = (state.notas || []).filter((n) => archivosDelCaso(n).length);
  estado.textContent = "Buscando escaneos sin leer…";
  const leidos = await pathsYaLeidos(notas.map((n) => n.id));
  if (!leidos) { estado.textContent = "Todavía no está creada la tabla del buscador en la base de datos."; return; }
  const cola = notas.flatMap((n) => pendientesDeLeer(n, leidos).map((a) => ({ n, ...a })));
  if (!cola.length) { estado.textContent = "Todos los escaneos ya están en el buscador."; return; }
  if (!confirm(`Hay ${cola.length} archivo(s) sin texto. Leerlos usa el cupo diario de IA. ¿Continuar?`)) { estado.textContent = ""; return; }
  lecturaEscaneos = { detener: false };
  boton.disabled = true; parar.classList.remove("hidden");
  let ok = 0, vacios = 0;
  try {
    for (let i = 0; i < cola.length && !lecturaEscaneos.detener; i++) {
      const a = cola[i];
      estado.textContent = `Leyendo ${i + 1} de ${cola.length}: ${nombreInvestigadoVisible(a.n, true)} (${NOMBRE_TIPO[a.tipo]})…`;
      try {
        if (await guardarTextoEscaneo(a.n.id, a.path, a.tipo, await leerTextoArchivoCaso(a.path, true))) ok++; else vacios++;
      } catch (err) {
        console.error("No se pudo leer el escaneo", a.path, err);
        vacios++;
        if (/cupo|l[ií]mite|429/i.test(String(err?.message || err))) { estado.textContent = "Se acabó el cupo de IA de hoy. Continúe mañana."; return; }
      }
    }
    estado.textContent = `${lecturaEscaneos.detener ? "Detenido. " : "Listo. "}${ok} escaneo(s) agregados al buscador${vacios ? `, ${vacios} sin texto legible` : ""}.`;
  } finally {
    boton.disabled = false; parar.classList.add("hidden"); lecturaEscaneos = null;
  }
}
$("btnLeerEscaneos")?.addEventListener("click", () => void leerEscaneosPendientes());
$("btnPararEscaneos")?.addEventListener("click", () => { if (lecturaEscaneos) lecturaEscaneos.detener = true; });

// ---------- Historial de actividad ----------
async function loadHistorial() {
  const { data, error } = await supabase
    .from("audit_log")
    .select("*")
    .order("changed_at", { ascending: false })
    .limit(200);
  if (error) console.error(error);
  $("historialEmpty").textContent = error ? "No se pudo cargar el historial. Compruebe su conexión y vuelva a entrar a esta pestaña." : "Sin actividad registrada todavía.";
  renderHistorialTable(data || []);
}

const TIPOS_ERROR = { error: "Programa", promesa: "Programa", aviso: "Mensaje", csp: "Protección" };
async function loadErroresApp() {
  const estado = $("erroresEstado");
  const desde = new Date(Date.now() - 7 * 86400000).toISOString();
  const [{ data, error }, { data: perfiles }] = await Promise.all([
    supabase.from("errores_app").select("user_id, tipo, mensaje, origen, ruta, version, veces, ultimo_at")
      .gte("ultimo_at", desde).order("ultimo_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("id, email, cip"),
  ]);
  const tbody = $("erroresTableBody");
  tbody.innerHTML = "";
  if (error) {
    $("erroresN").textContent = "";
    estado.textContent = "El registro de errores aún no está activado en Supabase.";
    return;
  }
  const quien = new Map((perfiles || []).map((p) => [p.id, p.cip ? `CIP ${p.cip}` : (esCuentaCip(p.email) ? `CIP ${cipDeCuenta(p)}` : p.email)]));
  $("erroresN").textContent = String((data || []).length);
  estado.textContent = (data || []).length ? "" : "Sin errores en los últimos 7 días.";
  for (const e of data || []) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatFechaHora(fechaLima(e.ultimo_at), horaLima(e.ultimo_at))}</td>
      <td>${escapeHtml(quien.get(e.user_id) || "-")}</td>
      <td><span class="pill pill-inactive">${escapeHtml(TIPOS_ERROR[e.tipo] || e.tipo)}</span></td>
      <td class="small">${escapeHtml(e.mensaje)}</td>
      <td class="small">${escapeHtml([e.origen, e.version].filter(Boolean).join(" · ") || "-")}</td>
      <td>${escapeHtml(e.veces)}</td>`;
    tbody.appendChild(tr);
  }
}

function renderHistorialTable(entries) {
  const tbody = $("historialTableBody");
  tbody.innerHTML = "";
  $("historialEmpty").classList.toggle("hidden", entries.length > 0);
  const nombreDelCaso = (id) => {
    const nota = state.notas.find((n) => n.id === id);
    return nota ? nombreInvestigadoVisible(nota, true) : "";
  };
  // Sin correo: lo hizo el servidor por su cuenta (una función o una actualización).
  const quien = (email) => (!email ? "Sistema" : esCuentaCip(email) ? `CIP ${cipDeCuenta({ email })}` : email);
  for (const e of entries) {
    const tr = document.createElement("tr");
    const pillClase = e.action === "INSERT" ? "pill-yes" : e.action === "DELETE" ? "pill-no" : "pill-inactive";
    const cambios = cambiosDelHistorial(e).map((c) => `<div>${escapeHtml(c.campo)}: ${escapeHtml(c.antes)} → ${escapeHtml(c.despues)}</div>`).join("");
    const fecha = fechaLima(e.changed_at);
    const hora = horaLima(e.changed_at);
    tr.innerHTML = `
      <td>${formatFechaHora(fecha, hora)}</td>
      <td>${escapeHtml(quien(e.changed_by_email))}</td>
      <td>${escapeHtml(asuntoDelHistorial(e, nombreDelCaso))}</td>
      <td><span class="pill ${pillClase}">${escapeHtml(accionDelHistorial(e))}</span></td>
      <td class="small">${cambios || (e.action === "UPDATE" ? "Solo datos internos." : "—")}</td>
    `;
    tbody.appendChild(tr);
  }
}

// ---------- Utils ----------
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
function formatDate(d) {
  if (!d) return "-";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}
function formatFechaHora(fecha, hora) {
  const f = formatDate(fecha);
  if (f === "-") return "-";
  return hora ? `${f} ${hora.slice(0, 5)}` : f;
}
// Revisor de consistencia L21/L24 (determinístico, no por IA: es una simple
// comparación aritmética entre las horas ausente ya calculadas y el código
// guardado — más confiable pidiéndole a un LLM que verifique una resta).
// Devuelve null si no hay nada que advertir (falta algún dato, o el código
// coincide con lo esperado), o { sugerido, actual, horas } si no coinciden —
// típicamente porque el código se completó a mano o vino de un PDF/OCR con
// una fecha/hora mal leída.
function verificarConsistenciaCodigo(nota) {
  const horas = horasAusente(nota);
  if (horas == null || !nota.codigo_infraccion) return null;
  const sugerido = sugerirCodigoInfraccion(horas);
  const actual = nota.codigo_infraccion.trim().toUpperCase();
  if (!sugerido || sugerido === actual) return null;
  return { sugerido, actual, horas };
}

function formatearHorasFalto(nota) {
  const totalHoras = horasAusente(nota);
  if (totalHoras == null) return null;
  const totalMin = Math.round(totalHoras * 60);
  const dias = Math.floor(totalMin / 1440);
  const horas = Math.floor((totalMin % 1440) / 60);
  const min = totalMin % 60;
  const partes = [];
  if (dias) partes.push(`${dias}d`);
  partes.push(`${horas}h`);
  partes.push(`${min}m`);
  return partes.join(" ");
}

// ---------------------------------------------------------------------------
// EXPEDIENTES FIRMADOS EN LOTE
//
// El comando junta los expedientes ya terminados —firmados por el investigado y
// con la sanción impuesta—, los escanea y los sube de una vez. Cada uno se
// recorta de su PDF y se archiva en el caso que le corresponde, sin tener que
// entrar caso por caso.
//
// La lógica de reconocimiento y cruce vive en lib/loteExpedientes.js, que sí
// tiene pruebas. Aquí solo está la conexión: leer los archivos, mostrarlos para
// revisar y guardarlos.
// ---------------------------------------------------------------------------

let expedientesLoteFilas = [];
let expedientesLoteOcupado = false;
function ocuparExpedientesLote(ocupado) {
  expedientesLoteOcupado = ocupado;
  for (const id of ["xlArchivo", "btnGuardarExpLote", "btnCerrarModalExpLote", "btnCancelarExpLote", "btnExpedientesLote"])
    if ($(id)) $(id).disabled = ocupado;
}

$("btnExpedientesLote")?.addEventListener("click", () => {
  if (expedientesLoteOcupado) return;
  $("xlArchivo").value = "";
  $("xlStatus").classList.add("hidden");
  $("xlError").classList.add("hidden");
  expedientesLoteFilas = [];
  renderExpedientesLote();
  $("modalExpedientesLote").classList.remove("hidden");
});
$("btnCerrarModalExpLote")?.addEventListener("click", cerrarExpedientesLote);
$("btnCancelarExpLote")?.addEventListener("click", cerrarExpedientesLote);
function cerrarExpedientesLote() {
  if (!expedientesLoteOcupado) $("modalExpedientesLote").classList.add("hidden");
}

/**
 * Casos que ya tienen un expediente guardado: al confirmar se reemplazaría.
 * Se saca de lo ya cargado, porque `loadNotas` trae cada nota con sus
 * expedientes; así no hace falta otra consulta ni puede quedar desfasado.
 */
function notasQueYaTienenExpediente() {
  return state.notas.filter(legajoFirmadoDelCaso).map((n) => n.id);
}
const legajoFirmadoDelCaso = (n) => (terminoEnArchivo(n) ? n.archivo_leve_notificacion_path : n.archivo_orden_notificacion_path) || null;

$("xlArchivo")?.addEventListener("change", async (e) => {
  if (expedientesLoteOcupado) return;
  const archivos = [...e.target.files].filter(esPdf);
  const otros = [...e.target.files].filter((f) => !esPdf(f)).map((f) => f.name);
  if (otros.length) toast(`No se leyó porque no es PDF: ${otros.join(", ")}.`);
  const statusEl = $("xlStatus");
  const errEl = $("xlError");
  errEl.classList.add("hidden");
  expedientesLoteFilas = [];
  renderExpedientesLote();
  if (!archivos.length) { statusEl.classList.add("hidden"); return; }
  ocuparExpedientesLote(true);
  statusEl.classList.remove("hidden");
  try {
    // Antes del OCR, obtener los casos actuales (incluidos los que llegaron de la APK).
    if (!await loadEfectivos() || !await loadNotas()) throw new Error("No se pudieron actualizar los casos. Vuelva a intentar.");
    const leidos = [];
    for (const file of archivos) {
      statusEl.textContent = `${file.name}: leyendo...`;
      leidos.push({
        nombre: file.name,
        file,
        textosPorPagina: await extraerTextoPorPagina(file, (m) => { statusEl.textContent = `${file.name}: ${m}`; }),
      });
    }
    statusEl.textContent = "Cruzando con los casos registrados...";
    const yaConExpediente = notasQueYaTienenExpediente();
    let filas = prepararLote(leidos, state.notas, state.efectivos, yaConExpediente);
    filas = await completarConIA(filas, yaConExpediente, (m) => { statusEl.textContent = m; });
    // La fila guarda el File de origen para poder recortarlo al guardar.
    expedientesLoteFilas = filas
      .map((f) => ({ ...f, file: leidos[f.indiceArchivo].file, confirmada: f.estado !== "detenido" }));
    renderExpedientesLote();
    const r = resumenDelLote(expedientesLoteFilas);
    statusEl.textContent = `${archivos.length} archivo(s): ${r.total} expediente(s) encontrado(s).`;
  } catch (err) {
    console.error(err);
    statusEl.classList.add("hidden");
    errEl.textContent = "No se pudieron leer los archivos: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally { ocuparExpedientesLote(false); }
});

/**
 * Segunda pasada con IA, solo para los expedientes a los que las reglas no les
 * pudieron sacar una llave. El escaneo torcido o muy sucio es lo normal en un
 * fajo de veinte hojas, y es justo lo que la IA rescata.
 *
 * Si la llamada falla, la fila se queda como estaba: la revisión ya avisa de lo
 * que no se pudo leer, y es preferible eso a detener el lote entero.
 */
async function completarConIA(filas, yaConExpediente, onEstado) {
  const pendientes = filas.filter(necesitaAyudaDeIA);
  if (!pendientes.length) return filas;
  const resultado = [...filas];
  let hechas = 0;
  for (const fila of pendientes) {
    onEstado?.(`Revisando con IA lo que no se dejó leer (${++hechas} de ${pendientes.length})...`);
    try {
      const { data, error } = await supabase.functions.invoke("extraer-nota-informativa", {
        body: { tipo: "expediente_firmado", texto: fila.texto },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const i = resultado.indexOf(fila);
      resultado[i] = aplicarLecturaDeIA(fila, data, state.notas, state.efectivos, yaConExpediente);
    } catch (err) {
      console.error("La revisión con IA del expediente falló; se deja lo leído por reglas:", err);
    }
  }
  return marcarRepetidos(resultado);
}

const PILDORA_ESTADO = {
  listo: ["pill-yes", "Listo para archivar"],
  revisar: ["pill-warning", "Revise antes de archivar"],
  detenido: ["pill-danger", "No se puede archivar todavía"],
};

function renderExpedientesLote() {
  const resumenEl = $("xlResumen");
  const el = $("xlLista");
  if (!expedientesLoteFilas.length) {
    resumenEl.innerHTML = "";
    el.innerHTML = "";
    return;
  }
  const r = resumenDelLote(expedientesLoteFilas);
  resumenEl.innerHTML = `<p class="muted small">${r.total} expediente(s): `
    + `<span class="pill pill-yes">${r.listos} listo(s)</span> `
    + `<span class="pill pill-warning">${r.revisar} por revisar</span> `
    + `<span class="pill pill-danger">${r.detenidos} detenido(s)</span></p>`;

  el.innerHTML = expedientesLoteFilas.map((f, i) => {
    const [clase, texto] = PILDORA_ESTADO[f.estado];
    const persona = f.nota
      ? nombreCompletoVisible(f.nota.apellidos, f.nota.nombres)
      : (f.datos.infractor?.completo || "sin identificar");
    const archivado = terminoEnArchivo(f.nota);
    const sancion = archivado ? "archivado sin sanción"
      : f.datos.dias_sancion === null
      ? "sanción sin leer"
      : f.datos.dias_sancion === 0
      ? "amonestación"
      : `${f.datos.dias_sancion} día(s) ${f.datos.tipo_sancion === "rigor" ? "de rigor" : "simple(s)"}`;
    const avisos = f.avisos.length
      ? `<ul class="muted small" style="margin:6px 0 0; padding-left:18px">${f.avisos.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>`
      : "";
    // Lo reconocido sin dudas no pregunta nada; lo demás se puede asignar a mano.
    const elegir = f.datos.resultado === "incompleto" || (f.estado === "listo" && f.motivo !== "elegido") ? "" : `
          <label class="muted small" style="display:block; margin-top:6px">Caso en el que se archiva
            <select class="xlCaso">
              <option value="">${f.nota ? "Ninguno: no archivar este" : "Elija el caso…"}</option>
              ${casosParaElegir(f, state.notas).map((n) => `<option value="${escapeHtml(n.id)}" ${n.id === f.nota?.id ? "selected" : ""}>${escapeHtml(
                `${nombreCompletoVisible(n.apellidos, n.nombres)} · falta del ${formatDate(n.fecha_falta)} · nota N.º ${n.numero_nota_falta || "sin número"}`)}</option>`).join("")}
            </select>
          </label>`;
    return `
      <div class="multi-efectivo-row" data-idx="${i}">
        <label class="checkbox-row"><input type="checkbox" class="xlCheck" aria-label="Archivar el expediente de ${escapeHtml(persona)}" ${f.confirmada ? "checked" : ""} ${f.estado === "detenido" ? "disabled" : ""} /></label>
        <div class="value" style="flex:1">
          <div><strong>${escapeHtml(persona)}</strong> · ${escapeHtml(f.datos.codigo_infraccion || "sin código")} · ${escapeHtml(sancion)}</div>
          <div class="muted small" style="margin-top:4px">
            ${escapeHtml(f.archivo)}, página${f.paginas > 1 ? "s" : ""} ${f.desde}${f.paginas > 1 ? `–${f.hasta}` : ""}
            ${f.datos.numero_nota_falta ? ` · nota N.º ${escapeHtml(f.datos.numero_nota_falta)}` : ""}
            ${f.datos.cip_investigado ? ` · CIP ${escapeHtml(f.datos.cip_investigado)}` : ""}
          </div>
          ${f.motivoTexto ? `<div class="muted small">${escapeHtml(f.motivoTexto)}</div>` : ""}${elegir}
          <label class="muted small" style="display:block; margin-top:6px">${archivado ? "Se notificó la Resolución de Archivo el" : "Se notificó la orden el (de esta fecha arrancan los 3 días para apelar)"}
            <input type="date" class="xlFecha" value="${escapeHtml(f.fechaNotificacion || "")}" ${f.estado === "detenido" ? "disabled" : ""} />
          </label>
          <span class="pill ${clase}">${texto}</span>
          ${avisos}
        </div>
      </div>`;
  }).join("");

  el.querySelectorAll(".xlCheck").forEach((chk, i) => {
    chk.addEventListener("change", () => { expedientesLoteFilas[i].confirmada = chk.checked; });
  });
  // La fecha o el caso pueden ser justo lo que le faltaba a la fila para poder
  // guardarse, así que al cambiarlos se vuelve a revisar y a pintar.
  const alCambiar = (selector, cambios) => el.querySelectorAll(selector).forEach((campo) => {
    campo.addEventListener("change", () => {
      const i = Number(campo.closest("[data-idx]").dataset.idx);
      expedientesLoteFilas = cambiarFila(expedientesLoteFilas, i, cambios(campo.value), { yaConExpediente: notasQueYaTienenExpediente() });
      renderExpedientesLote();
      el.querySelector(`[data-idx="${i}"] ${selector}`)?.focus();
    });
  });
  alCambiar(".xlFecha", (fecha) => ({ fechaNotificacion: fecha || null }));
  alCambiar(".xlCaso", (id) => ({ nota: state.notas.find((n) => n.id === id) || null }));
}

$("btnGuardarExpLote")?.addEventListener("click", async (e) => {
  if (expedientesLoteOcupado) return;
  const btn = e.currentTarget;
  const statusEl = $("xlStatus");
  const errEl = $("xlError");
  errEl.classList.add("hidden");

  const aGuardar = filasGuardables(expedientesLoteFilas).filter((f) => f.confirmada);
  if (!aGuardar.length) {
    errEl.textContent = "No hay ningún expediente marcado para archivar.";
    errEl.classList.remove("hidden");
    return;
  }

  ocuparExpedientesLote(true);
  ocuparBoton(btn, true, "Archivando...");
  statusEl.classList.remove("hidden");
  const fallos = [];
  let guardados = 0;
  try {
    for (const [i, fila] of aGuardar.entries()) {
      statusEl.textContent = `Archivando ${i + 1} de ${aGuardar.length}...`;
      try {
        // Si ese caso ya tenía un legajo registrado, se recuerda para borrarlo
        // solo cuando el nuevo haya quedado guardado.
        const anterior = legajoFirmadoDelCaso(fila.nota);
        const archivado = terminoEnArchivo(fila.nota);
        const motivo = problemaAlCambiar(fila.nota, { [archivado ? "archivo_leve_notificada_at" : "orden_notificada_at"]: fila.fechaNotificacion });
        if (motivo) throw new Error(motivo);

        const recorte = await recortarPdf(fila.file, fila.desde, fila.hasta);
        // Mismo depósito y misma forma de ruta que el formulario de un solo
        // caso: es donde el resto de la aplicación busca el legajo firmado.
        const path = rutaDeSubida(fila.nota.id, fila.nombreSugerido, { prefijo: "expediente_firmado_" });
        const { error: upErr } = await supabase.storage.from("notas")
          .upload(path, recorte, { contentType: "application/pdf" });
        if (upErr) throw upErr;

        // Y el mismo registro, que es lo que deja el caso por concluido. El que terminó
        // sin sanción no tiene Orden: lo que se le notificó es la Resolución de Archivo.
        const { error: dbErr } = await supabase.rpc(archivado ? "registrar_notificacion_archivo" : "registrar_notificacion_orden",
          filaARegistroDeExpediente(fila, { path, nombre: fila.nombreSugerido }));
        if (dbErr) {
          // El archivo ya subido no debe quedar suelto en el depósito.
          await supabase.storage.from("notas").remove([path]);
          throw dbErr;
        }

        if (anterior && anterior !== path) {
          await supabase.storage.from("notas").remove([anterior]);
        }
        guardados++;
        // Un reintento de un lote parcialmente fallido no vuelve a subir los éxitos.
        fila.guardada = true; fila.confirmada = false;
      } catch (err) {
        console.error(`No se pudo archivar el expediente de ${fila.nombreSugerido}:`, err);
        fallos.push(`${fila.archivo} (páginas ${fila.desde}–${fila.hasta}): ${err.message || err}`);
      }
    }

    expedientesLoteFilas = expedientesLoteFilas.filter((f) => !f.guardada);
    renderExpedientesLote();
    await loadNotas({ renovar: true });
    if (fallos.length) {
      statusEl.textContent = `Se archivaron ${guardados} de ${aGuardar.length}.`;
      errEl.innerHTML = `No se pudieron archivar ${fallos.length}:<br>${fallos.map(escapeHtml).join("<br>")}`;
      errEl.classList.remove("hidden");
    } else {
      $("modalExpedientesLote").classList.add("hidden");
      toast(`Se archivaron ${guardados} expediente(s).`, "ok");
    }
  } finally {
    ocuparExpedientesLote(false);
    ocuparBoton(btn, false);
  }
});

// ---------------------------------------------------------------------------
// OFICIO DE REMISIÓN
//
// Se hace después de tener el expediente firmado en mano. Casi todo sale de lo
// ya registrado; solo dos cosas se confirman a mano: el jefe de la DIVOPUS, que
// cambia cada tanto, y el comisario que firma, que se confirma cada vez.
// Ambos quedan recordados en este equipo para no reescribirlos, y la pantalla
// dice desde cuándo, que es lo que permite darse cuenta de que ya cambiaron.
// ---------------------------------------------------------------------------

const MEMORIA_OFICIO = "faltos.oficio.firmas";
let notaDelOficio = null;
let generandoOficio = false;

function recordadoDelOficio() {
  return leerFirmantesOficio();
}
function recordarDelOficio(datos) {
  try { localStorage.setItem(MEMORIA_OFICIO, JSON.stringify({ ...datos, confirmado: hoyLima() })); } catch { /* sin memoria, se escribe cada vez */ }
}

/** El oficial que constató la falta y firmó la orden: quien impuso la sanción. */
function oficialQueSanciono(nota) {
  const oficial = oficialDelCaso(nota, state.efectivos || []);
  if (!oficial) return {};
  return { grado: (oficial.grado || "").trim(), nombre: limpiarNombreVisible(oficial.apellidos_nombres || "") };
}

/** Nombre con el que firma quien está usando la aplicación, para las iniciales. */
function quienRedacta() {
  const yo = state.cip ? (state.efectivos || []).find((e) => String(e.cip || "") === String(state.cip)) : null;
  return yo?.apellidos_nombres || state.email || "";
}

function abrirOficio(nota) {
  if (generandoOficio) return;
  notaDelOficio = nota;
  const previo = recordadoDelOficio();
  $("ofCaso").textContent = `Expediente de ${nombreInvestigadoVisible(nota, true)} · ${nota.codigo_infraccion || "sin código"}`;
  $("ofNumero").value = expedienteDe(nota)?.numero_oficio || "";
  $("ofJefeGrado").value = previo.jefeGrado || "CORONEL PNP";
  $("ofJefeNombre").value = previo.jefeNombre || "";
  $("ofJefeCargo").value = previo.jefeCargo || "JEFE DE LA DIVOPUS 03 VENTANILLA";
  $("ofComisarioGrado").value = previo.comisarioGrado || "";
  $("ofComisarioNombre").value = previo.comisarioNombre || "";
  $("ofComisarioOa").value = previo.comisarioOa || "";
  $("ofComisarioCargo").value = previo.comisarioCargo || "COMISARIO DE VENTANILLA";
  $("ofNombreAnio").value = nombreDelAnio(hoyLima(), previo);
  $("ofConfirmarFirmantes").checked = false;
  $("ofJefeDesde").textContent = previo.confirmado
    ? `Confirmado por última vez el ${formatDate(previo.confirmado)}. Si cambiaron, corríjalo aquí.`
    : "Todavía no se ha confirmado ninguno: escríbalos y quedarán recordados.";
  $("ofError").classList.add("hidden");
  refrescarResumenOficio();
  $("modalOficio").classList.remove("hidden");
}

function datosDelOficioEnPantalla() {
  return datosDelOficio({
    nota: notaDelOficio,
    piezas: piezasDelExpediente(""),
    jefe: {
      grado: $("ofJefeGrado").value.trim(),
      nombre: $("ofJefeNombre").value.trim(),
      cargo: $("ofJefeCargo").value.trim(),
    },
    comisario: {
      grado: $("ofComisarioGrado").value.trim(),
      nombre: $("ofComisarioNombre").value.trim(),
      oa: $("ofComisarioOa").value.trim(),
      cargo: $("ofComisarioCargo").value.trim(),
    },
    // Quién impuso la sanción sale del propio caso: es el oficial que constató
    // y firmó la orden, y puede no ser el comisario que firma este oficio.
    sanciona: oficialQueSanciono(notaDelOficio),
    numeroOficio: $("ofNumero").value.trim(),
    fecha: hoyLima(),
    redactadoPor: quienRedacta(),
    nombreAnio: $("ofNombreAnio").value,
  });
}

function refrescarResumenOficio() {
  if (!notaDelOficio) return;
  const datos = datosDelOficioEnPantalla();
  const falta = faltaParaElOficio(datos);
  if (!$("ofConfirmarFirmantes").checked) falta.push("confirmar los firmantes actuales");
  $("ofResumen").textContent = falta.length
    ? `Falta ${falta.join(", ")}.`
    : `Se remite: orden de sanción con ${datos.sancion}, ${datos.documentos}.`;
  $("ofNombreAnioAviso").textContent = avisoNombreDelAnio(hoyLima(), $("ofNombreAnio").value);
  $("btnGenerarOficio").disabled = falta.length > 0;
}
$("ofNombreAnio")?.addEventListener("input", refrescarResumenOficio);

["ofNumero", "ofJefeGrado", "ofJefeNombre", "ofJefeCargo", "ofComisarioGrado", "ofComisarioNombre", "ofComisarioOa", "ofComisarioCargo"]
  .forEach((id) => $(id)?.addEventListener("input", () => {
    if (id !== "ofNumero") $("ofConfirmarFirmantes").checked = false;
    refrescarResumenOficio();
  }));
$("ofConfirmarFirmantes")?.addEventListener("change", refrescarResumenOficio);

$("btnCerrarModalOficio")?.addEventListener("click", cerrarOficio);
$("btnCancelarOficio")?.addEventListener("click", cerrarOficio);
function cerrarOficio() {
  if (generandoOficio) return;
  $("modalOficio").classList.add("hidden"); notaDelOficio = null;
}

$("btnGenerarOficio")?.addEventListener("click", async (e) => {
  if (!notaDelOficio) return;
  const btn = e.currentTarget;
  if (btn.disabled || generandoOficio) return;
  const errEl = $("ofError");
  const nota = notaDelOficio;
  const datosIniciales = datosDelOficioEnPantalla();
  errEl.classList.add("hidden");
  generandoOficio = true;
  const controles = $("modalOficio").querySelectorAll("input, #btnCancelarOficio, #btnCerrarModalOficio");
  controles.forEach(el => { el.disabled = true; });
  ocuparBoton(btn, true, "Generando...");
  try {
    const falta = faltaParaElOficio(datosIniciales);
    if (!$("ofConfirmarFirmantes").checked) falta.push("confirmar los firmantes actuales");
    if (falta.length) throw new Error(`Falta ${falta.join(", ")}.`);
    const numeroOficio = normalizarNumeroOficio(datosIniciales.numero_oficio);
    if (!numeroOficio) throw new Error("Escriba el número de oficio como correlativo y año, por ejemplo 045-2026.");
    await comprobarOficioLibre(nota.id, numeroOficio);
    // Las piezas se leen del legajo ya registrado, para anunciar lo que el
    // expediente trae de verdad y no una lista fija.
    const piezas = await piezasDelLegajoFirmado(nota, (avance) => { $("ofResumen").textContent = `Comprobando qué documentos trae el expediente firmado. ${avance}`; });
    const datos = { ...datosIniciales, documentos: documentosRemitidos(piezas, nota.codigo_infraccion) };
    const blob = await renderizarOficioRemisionDocx(datos);
    const nombreArchivo = nombreArchivoDocumento("OFICIO REMISION", nota);
    saveAs(blob, nombreArchivo);
    await Promise.all([
      registrarVersionDocumento(nota.id, "oficio_remision", blob, nombreArchivo),
      guardarNumeroOficio(nota.id, numeroOficio),
    ]);
    recordarDelOficio({
      jefeGrado: $("ofJefeGrado").value.trim(),
      jefeNombre: $("ofJefeNombre").value.trim(),
      jefeCargo: $("ofJefeCargo").value.trim(),
      comisarioGrado: $("ofComisarioGrado").value.trim(),
      comisarioNombre: $("ofComisarioNombre").value.trim(),
      comisarioOa: $("ofComisarioOa").value.trim(),
      comisarioCargo: $("ofComisarioCargo").value.trim(),
      anio: hoyLima().slice(0, 4),
      nombreAnio: $("ofNombreAnio").value.trim(),
    });
    generandoOficio = false;
    cerrarOficio();
    toast("Oficio generado. Adjúntelo en Recepción junto con la Hoja de Trámite cuando la reciba.", "ok", 12000);
    refrescarCaso(nota.id);
  } catch (err) {
    console.error("No se pudo generar el oficio:", err);
    errEl.textContent = "No se pudo generar el oficio: " + (err.message || err);
    errEl.classList.remove("hidden");
  } finally {
    generandoOficio = false;
    controles.forEach(el => { el.disabled = false; });
    ocuparBoton(btn, false);
    refrescarResumenOficio();
  }
});

/**
 * Qué piezas trae el legajo firmado que ya está subido. Se lee del propio PDF;
 * si no se puede (sin red, archivo ilegible), se asume el caso corriente —acta
 * de no descargo si no hay descargo registrado— porque el oficio se revisa
 * antes de firmarse y es peor no poder generarlo.
 */
async function piezasDelLegajoFirmado(nota, onEstado) {
  const porDefecto = {
    imputacion: true,
    descargo: !!nota.fecha_descargo,
    acta_no_descargo: !nota.fecha_descargo,
    orden_sancion: true,
    notificacion_firmada: true,
  };
  if (!nota.archivo_orden_notificacion_path) return porDefecto;
  try {
    // Si ya se leyó antes y su texto trae todo lo esperado, no se vuelve a leer hoja por hoja.
    const { data: leido } = await supabase.from("textos_escaneos").select("texto")
      .eq("nota_id", nota.id).eq("path", nota.archivo_orden_notificacion_path).maybeSingle();
    if (leido?.texto && !piezasQueFaltan(leido.texto).length) return piezasDelExpediente(leido.texto);
    const { data: blob, error } = await supabase.storage.from("notas").download(nota.archivo_orden_notificacion_path);
    if (error || !blob) return porDefecto;
    const texto = (await extraerTextoPorPagina(blob, onEstado)).join("\n");
    guardarTextoEscaneo(nota.id, nota.archivo_orden_notificacion_path, "expediente", texto);
    const leidas = piezasDelExpediente(texto);
    return leidas.orden_sancion || leidas.archivo ? leidas : porDefecto;
  } catch (err) {
    console.error("No se pudo leer el legajo para saber qué documentos anuncia el oficio:", err);
    return porDefecto;
  }
}
