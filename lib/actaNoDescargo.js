// Generación del "Acta de No Recepción de Descargos": se emite cuando ya
// venció el plazo de un (01) día hábil desde que se generó la Imputación y
// el investigado no presentó su descargo.
//
// Usa docxtemplater sobre la plantilla plantillas/plantilla_acta_no_descargo.docx.

import { hoyLima, horaLima } from "./fechas.js";
import { cargarDocxDeps } from "./docxDeps.js";
import { getInfraccion, normalizarCodigoInfraccion } from "./anexoI.js";
import { fechaLarga } from "./imputacion.js";
import { ubicarInvestigado } from "./investigado.js";
import { plazoDescargoVencido, fechaLimiteDescargo, oficialDelCaso, splitApellidosNombres, tituloPorPalabra } from "./utils.js";

export { plazoDescargoVencido, fechaLimiteDescargo };

// El testigo es siempre la misma persona (confirmado por el usuario), a diferencia del superior, que
// varía según quién constató la falta. Sus datos NO van escritos aquí, porque este código es público:
// los entrega la función `testigo-acta`, que los lee del padrón, y solo a cuentas aprobadas.
const TESTIGO_EN_BLANCO = { grado: "___", apellidos: "____________", nombres: "____________", cip: "________", dni: "________" };

function sinPnp(grado) {
  return (grado || "").replace(/\.$/, "").replace(/\s*\bPNP\b\s*$/i, "").trim();
}

// Una ficha del padrón, como se escribe en el acta.
function personaDelActa(ficha) {
  const { apellidos, nombres } = splitApellidosNombres(ficha.apellidos_nombres);
  return { grado: sinPnp(ficha.grado), apellidos: apellidos.toUpperCase(), nombres: tituloPorPalabra(nombres), cip: ficha.cip, dni: ficha.dni };
}

// El CIP y el DNI del investigado, preferentemente ya guardados en la propia
// nota (`investigado_cip`/`investigado_dni`, ver ordenSancion.js). Solo si
// faltan (notas antiguas, antes del backfill) se recurre a buscarlo por nombre
// en `efectivos` -- ese padrón completo hoy solo lo puede leer el
// administrador (RLS `efectivos`), así que un oficial no-admin no podía
// generar esta acta para SU PROPIO caso aunque tuviera todo lo demás.
function investigadoCipDni(nota, efectivos) {
  if (nota.investigado_cip && nota.investigado_dni) {
    return { cip: nota.investigado_cip, dni: nota.investigado_dni };
  }
  // Con el CIP ya guardado se busca por ese CIP; por nombre solo si no lo tiene.
  const cip = String(nota.investigado_cip ?? "").trim();
  const ef = cip
    ? (efectivos || []).find((e) => String(e.cip ?? "").trim() === cip)
    : ubicarInvestigado(nota, efectivos)?.efectivo;
  return ef ? { cip: ef.cip, dni: ef.dni } : null;
}

/**
 * Por qué el lugar del testigo sale en blanco, para decírselo a quien genera el acta ("" si sale completo).
 * Quien constató la falta, o el investigado, no puede ser también el testigo: una sola persona firmaría
 * por los dos.
 */
export function testigoPorCompletar(nota, efectivos, testigo) {
  if (!testigo?.cip) {
    return "No se pudieron traer los datos del testigo de siempre: su lugar sale en blanco en el acta. Vuelva a intentarlo o complételo antes de imprimirla.";
  }
  const partes = [oficialDelCaso(nota, efectivos)?.cip, investigadoCipDni(nota, efectivos)?.cip];
  if (partes.some((cip) => String(cip ?? "").trim() === String(testigo.cip).trim())) {
    return "El testigo de siempre es parte de este caso y no puede firmar también como testigo: su lugar sale en blanco en el acta. Complételo con los datos de otra persona antes de imprimirla.";
  }
  return "";
}

export function puedeGenerarActaNoDescargo(nota, efectivos) {
  const codigo = normalizarCodigoInfraccion(nota.codigo_infraccion);
  if (!codigo || !getInfraccion(codigo)) return false;
  if (!nota.imputacion_generada_at) return false;
  if (nota.fecha_descargo) return false;
  if (!plazoDescargoVencido(nota)) return false;
  if (!oficialDelCaso(nota, efectivos)) return false;
  if (!investigadoCipDni(nota, efectivos)) return false;
  return true;
}

// `testigo`: su ficha del padrón, como la entrega la función `testigo-acta` (o nada, si no llegó).
export function construirDatosActaNoDescargo(nota, efectivos, testigo) {
  const superior = oficialDelCaso(nota, efectivos);
  if (!superior) {
    throw new Error(`No se pudo ubicar en Efectivos al oficial "${nota.oficial_constato || "(no registrado)"}" que constató la falta.`);
  }
  const investigadoEf = investigadoCipDni(nota, efectivos);
  if (!investigadoEf) {
    throw new Error(`No se pudo determinar el CIP/DNI de ${nota.apellidos || ""} ${nota.nombres || ""}. Pida al administrador que lo complete en el expediente.`);
  }

  const oficial = personaDelActa(superior);
  const firma = testigoPorCompletar(nota, efectivos, testigo) ? TESTIGO_EN_BLANCO : personaDelActa(testigo);
  const ahora = new Date();
  const cierre = new Date(ahora.getTime() + 10 * 60000);

  return {
    fecha_larga: fechaLarga(hoyLima(ahora)),
    hora_apertura: horaLima(ahora),
    hora_cierre: horaLima(cierre),
    superior_grado: oficial.grado,
    superior_apellidos: oficial.apellidos,
    superior_nombres: oficial.nombres,
    superior_cip: oficial.cip,
    superior_dni: oficial.dni,
    testigo_grado: firma.grado,
    testigo_apellidos: firma.apellidos,
    testigo_nombres: firma.nombres,
    testigo_cip: firma.cip,
    testigo_dni: firma.dni,
    investigado_grado: sinPnp(nota.grado),
    investigado_apellidos: (nota.apellidos || "").trim().toUpperCase(),
    investigado_nombres: tituloPorPalabra(nota.nombres),
    investigado_cip: investigadoEf.cip,
    investigado_dni: investigadoEf.dni,
  };
}

export async function renderizarActaNoDescargoDocx(nota, efectivos, testigo) {
  const data = construirDatosActaNoDescargo(nota, efectivos, testigo);
  const { PizZip, Docxtemplater } = await cargarDocxDeps();

  const response = await fetch(new URL("../plantillas/plantilla_acta_no_descargo.docx", import.meta.url));
  if (!response.ok) throw new Error("No se pudo cargar la plantilla del acta.");
  const arrayBuffer = await response.arrayBuffer();

  const zip = new PizZip(arrayBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: "{", end: "}" },
  });
  doc.render(data);

  return doc.getZip().generate({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}
