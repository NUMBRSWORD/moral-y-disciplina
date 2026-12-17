// Antecedentes disciplinarios del investigado que se le dan a la IA para que
// sugiera el tercio de la sanción (y para que el análisis los mencione como
// agravante, solo si existen). Cuenta únicamente casos ANTERIORES en los que se
// llegó a imponer sanción (hay Orden de Sanción): una falta todavía en trámite o
// archivada sin sanción no es un antecedente.
//
// Ojo: se calcula con los casos que el usuario puede ver. El administrador ve
// todos; un oficial solo los que él constató, así que para él la lista puede
// quedar incompleta (la pantalla lo advierte).

import { claveNombre } from "./utils.js";

function mismaPersona(a, b) {
  const cipA = String(a?.investigado_cip || "").trim();
  const cipB = String(b?.investigado_cip || "").trim();
  if (cipA && cipB) return cipA === cipB;
  const nombreA = claveNombre(a?.apellidos, a?.nombres);
  return !!nombreA && nombreA === claveNombre(b?.apellidos, b?.nombres);
}

function sancionImpuesta(n) {
  if (n.sancion_tipo === "amonestacion") return "amonestación";
  if (n.sancion_tipo === "dias" && n.sancion_dias) return `${n.sancion_dias} día(s) de sanción simple`;
  return "sanción impuesta";
}

export function antecedentesDelInvestigado(nota, notas) {
  if (!nota?.fecha_falta) return [];
  return (notas || [])
    .filter((n) => n && n.id !== nota.id && n.orden_sancion_generada_at && n.fecha_falta &&
      n.fecha_falta < nota.fecha_falta && mismaPersona(n, nota))
    .sort((a, b) => String(a.fecha_falta).localeCompare(String(b.fecha_falta)))
    .map((n) => ({
      fecha_falta: n.fecha_falta,
      codigo_infraccion: String(n.codigo_infraccion || "").trim().toUpperCase(),
      sancion: sancionImpuesta(n),
    }));
}
