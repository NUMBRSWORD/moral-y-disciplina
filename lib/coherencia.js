// Revisión antes de firmar: compara los datos del caso (nombre, CIP, DNI,
// código y fecha del hecho) con el texto de cada documento del caso ya leído
// (por PDF o por la IA). No decide nada: solo marca lo que no coincide.

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const normalizar = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function numerosTras(texto, etiqueta, largoMin, largoMax) {
  const re = new RegExp(`\\b${etiqueta}\\b\\.?\\s*(?:n[°º.o]*\\s*)?[:.]?\\s*(\\d[\\d .]{${largoMin - 1},${largoMax + 4}})`, "gi");
  const vistos = new Set();
  for (const m of texto.matchAll(re)) {
    const d = m[1].replace(/\D/g, "");
    if (d.length >= largoMin && d.length <= largoMax) vistos.add(d);
  }
  return [...vistos];
}

export function codigosEnTexto(texto) {
  const vistos = new Set();
  const re = /(?:c[oó]digo|infracci[oó]n|falta)[^\n]{0,60}?\b([LGM])\s?-?\s?(\d{1,3})\b/gi;
  for (const m of texto.matchAll(re)) vistos.add(`${m[1].toUpperCase()}${Number(m[2])}`);
  return [...vistos];
}

export function formasDeFecha(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return [];
  const [, a, mes, d] = m;
  const dn = String(Number(d));
  return [`${d}/${mes}/${a}`, `${dn}/${Number(mes)}/${a}`, `${d}-${mes}-${a}`, `${d}.${mes}.${a}`,
    `${dn} de ${MESES[Number(mes) - 1]} de ${a}`, `${d} de ${MESES[Number(mes) - 1]} de ${a}`,
    `${d}${MESES[Number(mes) - 1].slice(0, 3)}${a}`, `${d}${MESES[Number(mes) - 1].slice(0, 3)}${a.slice(2)}`];
}

const codigoNorm = (c) => {
  const m = /^([LGM])\s?-?\s?(\d{1,3})/i.exec(String(c || "").trim());
  return m ? `${m[1].toUpperCase()}${Number(m[2])}` : "";
};

export function revisarDocumento(nota, texto) {
  const plano = normalizar(texto);
  const compacto = plano.replace(/\s+/g, "");
  const r = [];

  const apellidos = normalizar(nota.apellidos).split(/\s+/).filter((p) => p.length >= 3);
  if (apellidos.length) {
    const faltan = apellidos.filter((p) => !plano.includes(p));
    r.push(faltan.length
      ? { campo: "Nombre", estado: "no_aparece", detalle: `No aparece «${faltan.join(" ").toUpperCase()}».` }
      : { campo: "Nombre", estado: "ok", detalle: "Coincide el apellido." });
  }

  for (const [campo, valor, etiqueta, min, max] of [["CIP", nota.investigado_cip, "cip", 6, 8], ["DNI", nota.investigado_dni, "dni", 8, 8]]) {
    const propio = String(valor || "").replace(/\D/g, "");
    if (!propio) continue;
    const hallados = numerosTras(plano, etiqueta, min, max);
    if (!hallados.length) continue;
    if (hallados.includes(propio)) {
      const otros = hallados.filter((h) => h !== propio);
      r.push({ campo, estado: "ok", detalle: otros.length ? `Coincide (también figura ${otros.join(", ")}: revise si es otra persona).` : "Coincide." });
    } else {
      r.push({ campo, estado: "distinto", detalle: `El documento dice ${hallados.join(", ")}; el caso tiene ${propio}.` });
    }
  }

  const codigo = codigoNorm(nota.codigo_infraccion);
  if (codigo) {
    const hallados = codigosEnTexto(texto);
    if (hallados.length) {
      r.push(hallados.includes(codigo)
        ? { campo: "Código", estado: "ok", detalle: `Coincide (${nota.codigo_infraccion}).` }
        : { campo: "Código", estado: "distinto", detalle: `El documento dice ${hallados.join(", ")}; el caso tiene ${nota.codigo_infraccion}.` });
    }
  }

  const formas = formasDeFecha(nota.fecha_falta);
  if (formas.length) {
    const esta = formas.some((f) => plano.includes(f) || compacto.includes(f.replace(/\s+/g, "")));
    r.push(esta
      ? { campo: "Fecha del hecho", estado: "ok", detalle: "Aparece la fecha del hecho." }
      : { campo: "Fecha del hecho", estado: "no_aparece", detalle: `No se encontró la fecha ${formas[0]}.` });
  }
  return r;
}

export function revisarCaso(nota, documentos) {
  const porDocumento = (documentos || []).filter((d) => d?.texto).map((d) => ({ ...d, revisiones: revisarDocumento(nota, d.texto) }));
  const problemas = porDocumento.reduce((s, d) => s + d.revisiones.filter((x) => x.estado !== "ok").length, 0);
  const distintos = porDocumento.reduce((s, d) => s + d.revisiones.filter((x) => x.estado === "distinto").length, 0);
  return { porDocumento, problemas, distintos };
}
