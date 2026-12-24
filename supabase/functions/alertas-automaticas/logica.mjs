// Qué alertas salen cada mañana hacia los navegadores (sin red, para probarlas).
import { fechaLima, siguienteDiaHabil } from "../_shared/fechas.mjs";
import { esGrave } from "../_shared/casos.mjs";

/** La alerta de un caso para hoy, o null. `clave` evita repetirla: el día, o el vencimiento. */
export function alertaDeNota(nota, hoy) {
  const cip = nota.oficial_constato_cip;
  if (!cip) return null;
  const alerta = (tipo, texto, clave = hoy) => ({ tipo, clave, cip, texto });
  if (nota.archivo_leve_generada_at) {
    return nota.archivo_leve_notificada_at ? null
      : alerta("archivo_por_notificar", "Tiene una Resolución de Archivo pendiente de notificar y registrar el cargo firmado.");
  }
  if (nota.orden_sancion_generada_at) {
    return nota.orden_notificada_at ? null
      : alerta("cargo_orden_pendiente", "Tiene una Orden generada pendiente de notificar y registrar el cargo firmado.");
  }
  if (nota.fecha_descargo) {
    return alerta("analisis_orden_pendiente", "Tiene un descargo registrado pendiente de análisis y generación de la Orden.");
  }
  if (nota.imputacion_generada_at) {
    const limite = siguienteDiaHabil(fechaLima(nota.imputacion_generada_at));
    if (hoy > limite) return alerta("plazo_descargo_vencido", "Venció el plazo de descargo. Defina el trámite que corresponde (acta u orden).");
    if (hoy === limite) return alerta("plazo_descargo_vence_hoy", "El plazo de descargo vence hoy.", limite);
    if (siguienteDiaHabil(hoy) === limite) return alerta("plazo_descargo_vence", "El plazo de descargo vence el siguiente día hábil.", limite);
    return null;
  }
  if (nota.fecha_reincorporacion && !esGrave(nota.codigo_infraccion)) {
    return alerta("imputacion_pendiente", "Tiene un expediente pendiente de generar o notificar la Imputación.");
  }
  return null;
}

const PLAZOS = ["plazo_descargo_vence_hoy", "plazo_descargo_vence"];
const EN_RESUMEN = {
  plazo_descargo_vencido: ["plazo de descargo vencido", "plazos de descargo vencidos"],
  analisis_orden_pendiente: ["descargo por analizar", "descargos por analizar"],
  cargo_orden_pendiente: ["Orden por notificar", "Órdenes por notificar"],
  archivo_por_notificar: ["Resolución de Archivo por notificar", "Resoluciones de Archivo por notificar"],
  imputacion_pendiente: ["Imputación pendiente", "Imputaciones pendientes"],
};

function resumir(alertas) {
  const partes = Object.entries(EN_RESUMEN).flatMap(([tipo, [uno, varios]]) => {
    const n = alertas.filter((a) => a.tipo === tipo).length;
    return n ? [`${n} ${n === 1 ? uno : varios}`] : [];
  });
  return `Tiene ${alertas.length} casos pendientes: ${new Intl.ListFormat("es").format(partes)}.`;
}

export const claveAlerta = (a) => `${a.nota_id}|${a.tipo}|${a.clave_estado}`;

/**
 * Los avisos que tocan hoy: uno por cada plazo que está por vencer y uno solo por oficial
 * con todo lo demás (antes llegaba uno por caso: con veinte pendientes, veinte cada mañana).
 * `enviadas`: claves (claveAlerta) de lo que ya se avisó. `nota` es el caso que debe abrirse
 * al tocar el aviso, si es uno solo.
 */
export function avisosDelDia(notas, hoy, enviadas = new Set()) {
  const avisos = [];
  const porOficial = new Map();
  for (const nota of notas) {
    const alerta = alertaDeNota(nota, hoy);
    if (!alerta) continue;
    const registro = { nota_id: nota.id, tipo: alerta.tipo, clave_estado: alerta.clave };
    if (enviadas.has(claveAlerta(registro))) continue;
    if (PLAZOS.includes(alerta.tipo)) {
      avisos.push({ cip: alerta.cip, texto: alerta.texto, nota: nota.id, etiqueta: `plazo-${nota.id}`, registros: [registro] });
    } else {
      porOficial.set(alerta.cip, [...(porOficial.get(alerta.cip) || []), { ...alerta, registro }]);
    }
  }
  for (const [cip, alertas] of porOficial) {
    const unico = alertas.length === 1;
    avisos.push({
      cip, texto: unico ? alertas[0].texto : resumir(alertas), nota: unico ? alertas[0].registro.nota_id : null,
      etiqueta: "pendientes", registros: alertas.map((a) => a.registro),
    });
  }
  return avisos;
}
