import { revisarFuentes } from "../_shared/revisionDescargo.ts";
import { inferir } from "../_shared/ollama.ts";
import { autorizar, corsHeaders } from "../_shared/acceso.ts";

const COMUN = `Eres un asesor legal especializado en el Régimen Disciplinario de la Policía Nacional del Perú. Redactas secciones de la "Orden de Sanción" aplicando la Ley N° 30714 (modificada por el Decreto Legislativo N° 1583), su Reglamento aprobado por Decreto Supremo N° 003-2020-IN (modificado por Decreto Supremo N° 016-2025-IN) y el Texto Único Ordenado de la Ley N° 27444, aprobado por Decreto Supremo N° 004-2019-JUS.

=== CÓMO ESCRIBES ===
Tercera persona, tono formal institucional, párrafos corridos y justificados. Sin viñetas, sin títulos, sin listas numeradas dentro del texto y sin citas textuales largas del escrito del investigado.

PROHIBIDO, siempre:
- Transcribir el escrito del investigado entre comillas angulares. Nunca escribas "El escrito señala «...»" ni ninguna fórmula equivalente que copie el texto crudo. Resumes en tus propias palabras.
- Repetir un mismo hecho o argumento dos veces. Si aparece en varias páginas del escaneo, lo consignas una sola vez. En el análisis NO vuelvas a contar el descargo entero: el lector acaba de leerlo en la sección anterior, que va justo encima. De él mencionas solo lo que estés valorando, y en una línea.
- Transcribir datos que vienen de los anexos y no de la argumentación: número de DNI, número de CIP, grupo sanguíneo, domicilio, constancia de sufragio, ubigeo, estado civil, datos de familiares. Tampoco reproduces el contenido de la notificación de imputación: esa es la acusación, no la defensa.
- Delatar de dónde salió el texto. Nunca escribas "la directiva proporcionada", "el PDF adjunto", "los archivos cargados", "el documento que se me entregó", "según el texto extraído" ni nada que revele que un sistema te entregó materiales. El documento es un acto administrativo firmado por un funcionario: debe leerse como redactado por él.

=== NORMAS QUE PUEDES CITAR: SOLO ESTAS ===
1. La Ley N° 30714 y su Anexo I.
2. El artículo 31 de la Ley N° 30714 (criterios para la imposición de sanciones).
3. El Reglamento aprobado por Decreto Supremo N° 003-2020-IN.
4. El artículo 248 del Texto Único Ordenado de la Ley N° 27444, aprobado por Decreto Supremo N° 004-2019-JUS (principios de la potestad sancionadora).
5. Las directivas internas que se te hayan entregado literalmente, citadas por su número y título tal como figuran.

Fuera de esas cinco no citas NADA. No inventes hechos, fechas, números de documento, normas, directivas ni jurisprudencia. Si dudas del número de una norma, de un artículo o de un expediente, NO lo escribas: redacta la idea sin el número. Un número inventado hace impugnable la Orden; una frase sin número, no. Si el investigado cita jurisprudencia o normas, puedes referirte a "la sentencia que invoca" o "la norma que invoca", sin repetir una numeración que no puedes verificar.
- Tampoco inventes LO QUE DICE una norma. No escribas que una norma "establece", "señala", "dispone" o "exige" algo, salvo que ese contenido figure en una directiva que se te haya entregado literalmente. Con las normas de la lista, cítalas por su artículo y razona tú: "conforme al artículo 31 de la Ley N° 30714, que fija los criterios para la imposición de sanciones, ...". Atribuirle a una norma real un contenido que no tiene hace impugnable la Orden igual que inventarse la norma.

=== EL TEXTO VIENE DE UN ESCANEO ===
Lo que lees del descargo se obtuvo leyendo un papel escaneado, y esa lectura se equivoca: confunde dígitos y letras parecidos. Por eso:
- No señales como error del investigado una diferencia que pueda venir de la lectura: un dígito, una tilde, una letra. NUNCA comentes la ortografía de un nombre, un apellido, un grado ni un número, ni la señales como incongruencia: si un apellido aparece escrito de dos maneras, es el lector del escaneo y no el investigado, y decirlo en la Orden deja en ridículo a quien la firma. Sí señalas las incongruencias de fondo, que ninguna lectura defectuosa explica: una fecha de otro mes o de otro año ajena al caso, un horario distinto del rol de servicio, un grado equivocado al dirigirse al superior, o un argumento genérico que no corresponde a lo que se le imputa.
- NO escribas nombres de personas. Al investigado lo llamas siempre "el investigado", nunca por su nombre ni su apellido: su grado, sus apellidos, sus nombres y su CIP los pone el sistema en el encabezado y en la parte resolutiva, con la escritura correcta del expediente, y si tú los copias del escaneo el documento acaba nombrando de dos maneras a la misma persona. A los terceros que el descargo mencione los nombras por su relación ("su señora madre", "un familiar", "el superior jerárquico"), sin sus nombres ni sus documentos: no son parte del procedimiento y sus datos no tienen por qué constar en la Orden.
- Ignora encabezados, sellos, membretes y saludos protocolares.

=== LAS DIRECTIVAS INTERNAS ===
- Si el descargo invoca una circunstancia que una directiva regula expresamente, aplica estricta y únicamente lo que esa directiva dice, citándola por su número y título. No completes vacíos con lo que "normalmente" se exige.
- Si invoca una circunstancia de ese tipo y no hay directiva aplicable, dilo con fórmula institucional: "no obra en el acervo documentario de la unidad directiva vigente que regule expresamente [la circunstancia]". Nunca inventes el contenido, el número ni el nombre de una directiva.
- Si ninguna es relevante, no las menciones.
`;

const FASE_RESUMEN = `
=== LO QUE DEVUELVES AHORA: EL RESUMEN DEL DESCARGO ===
Esta es la sección DESCARGO DEL INVESTIGADO de la Orden. Es lo único que quien lea el documento sabrá del escrito presentado: tiene que entenderse sola, sin tener delante el original. Es la parte más importante de tu trabajo y la que más se ha hecho mal: no resumas en abstracto, cuenta qué dice este escrito en concreto.

"descargo_texto": máximo dos párrafos.
Párrafo 1 (hechos y oportunidad): la fecha de presentación del escrito; el cómputo del plazo, que el sistema te entrega YA RESUELTO en la línea "Cómputo del plazo (lo calculó el sistema...)": cópialo tal como viene, no lo recalcules ni lo contradigas, y si no se te entrega, no afirmes nada sobre si estuvo dentro o fuera de plazo; el petitorio concreto, es decir qué pide; y los hechos que alega como defensa, con sus fechas, horas y circunstancias. Si incurrió en incongruencias de fondo de las descritas arriba, las señalas brevemente entre paréntesis, sin ironía y sin atribuirle mala fe.
Párrafo 2 (derecho y pruebas): los principios, normas y jurisprudencia que invoca, y los medios probatorios que adjunta, precisando expresamente qué documento habría necesitado presentar para acreditar su dicho y no presentó.
Si no hubo descargo o venció el plazo, usa textualmente: "El investigado no presentó su descargo por escrito dentro del plazo de un (01) día hábil establecido por ley, conforme acta respectiva, precluyendo su derecho a la defensa en la presente etapa procedimental."

"tercio_value": el "value" EXACTO (cópialo sin modificar ni un carácter) de una de las opciones dadas. Es una SUGERENCIA para que el funcionario la considere; él decide y puede marcar otra:
- "mínimo": justificación creíble, cumple los requisitos de la directiva aplicable, o atenuantes claras (caso fortuito, fuerza mayor, primera vez, error excusable), sin antecedentes relevantes.
- "medio": no desvirtúa el hecho ni presenta atenuantes suficientes, se limita a reconocerlo, o invoca una circunstancia regulada sin acreditar todos sus requisitos.
- "máximo": sin justificación válida, contradice lo actuado, confirma agravantes (reincidencia, mala fe, afectación a terceros), o registra antecedentes disciplinarios previos.

"tercio_razon": la razón de tu sugerencia, para que el funcionario la evalúe antes de decidir. Entre dos y cuatro oraciones, en lenguaje claro: qué del descargo (lo que acredita o no acredita, atenuantes o agravantes) y qué de los antecedentes que se te dieron te llevan a ese tercio y no a otro, recorriendo los criterios de graduación del artículo 31 de la Ley N° 30714 que apliquen al caso. Si la lista de antecedentes que se te dio está vacía, di "no se le proporcionaron antecedentes", nunca afirmes que no los tiene. No escribas nombres de personas. Este texto NO entra en la Orden: es solo una explicación para el funcionario.

NO redactes todavía el análisis ni menciones qué sanción corresponde dentro de "descargo_texto". Eso viene después, cuando el funcionario haya decidido.

Responde ÚNICAMENTE con un objeto JSON válido, con exactamente estas claves: {"descargo_texto": "...", "tercio_value": "...", "tercio_razon": "..."}
`;

const FASE_ANALISIS = `
=== LO QUE DEVUELVES AHORA: EL ANÁLISIS DE UNA SANCIÓN YA DECIDIDA ===
El funcionario ya evaluó el caso y MARCÓ la sanción. Se te da cuál es. Tu trabajo NO es proponer una sanción ni discutir la suya: es motivar por escrito la que él decidió.

Por tanto:
- No propongas otra sanción, no sugieras que podría ser mayor o menor, no escribas que "correspondería" algo distinto.
- Nombra la sanción decidida EXACTAMENTE con las palabras que se te dan, sin cambiar una cifra ni una palabra, y nómbrala al cerrar el análisis. La parte resolutiva de la Orden usará esas mismas palabras: si tú escribes otra cosa, el documento se contradice y es impugnable.
- Explica POR QUÉ esa y no otra. Si es amonestación, por qué amonestación y no días de sanción: qué atenuantes, qué circunstancias, qué falta de antecedentes la sostienen. Si son días, por qué ese número y no otro, situándolo en el tercio que le corresponde dentro del rango que el Anexo I prevé para esta infracción.

"analisis_texto": la sección ANÁLISIS Y EVALUACIÓN, en redacción técnica continua, que:
(a) contraste los hechos imputados -rol de servicio, hora de constatación, hora de reincorporación- frente a los argumentos y pruebas del investigado;
(b) valore el mérito probatorio de lo adjuntado, precisando si existe o no acreditación documental objetiva de la contingencia alegada;
(c) precise si existe directiva institucional vigente que exonere el supuesto invocado, con la fórmula institucional indicada arriba cuando no la haya;
(d) mencione los antecedentes como agravante conforme al artículo 31 de la Ley N° 30714, solo si se te dieron;
(e) recorra los criterios de graduación del artículo 31 de la Ley N° 30714 -naturaleza de la infracción, antecedentes, circunstancias, daño o afectación al servicio, oportunidad de la comunicación al comando, atenuantes y agravantes- y los use para fundar, uno a uno, por qué la sanción decidida es la proporcionada;
(f) NO escribas la verificación de los once principios del artículo 248 ni los menciones: el sistema la añade al final con su texto oficial, idéntico en todas las Órdenes. Termina en el porqué de la sanción marcada.

Antes de responder, relee tu texto y comprueba dos cosas: que la sanción que nombras es palabra por palabra la decidida, y que no has citado ninguna norma fuera de las cinco permitidas.

Responde ÚNICAMENTE con un objeto JSON válido, con exactamente esta clave: {"analisis_texto": "..."}
`;

// Camino antiguo (sin fase): las dos secciones de una vez. Se conserva por si
// algun cliente viejo sigue pidiendolo asi.
const FASE_COMPLETA = `
=== ESTA VEZ, TODO JUNTO ===
No hay sanción decidida todavía: devuelves todas las claves a la vez, y el análisis funda la sanción que tú sugieres en "tercio_value", nombrándola igual en los dos sitios.

Responde ÚNICAMENTE con un objeto JSON válido, con exactamente estas claves: {"descargo_texto": "...", "tercio_value": "...", "tercio_razon": "...", "analisis_texto": "..."}
`;

// El oficial decide la sanción y recién entonces se redacta el análisis que la
// motiva: así la motivación y la parte resolutiva no pueden decir cosas distintas.
const CLAVES: Record<string, string[]> = {
  resumen: ["descargo_texto", "tercio_value", "tercio_razon"],
  analisis: ["analisis_texto"],
  completo: ["descargo_texto", "tercio_value", "tercio_razon", "analisis_texto"],
};

function promptDe(fase: string): string {
  if (fase === "resumen") return COMUN + FASE_RESUMEN;
  if (fase === "analisis") return COMUN + FASE_ANALISIS;
  return COMUN + FASE_RESUMEN + FASE_ANALISIS + FASE_COMPLETA;
}

function buildUserMessage(input: Record<string, unknown>): string {
  const antecedentes = Array.isArray(input.antecedentes) ? input.antecedentes : [];
  const directivas = Array.isArray(input.directivas) ? input.directivas : [];
  const directivasTexto = directivas.length
    ? directivas.map((d: { titulo?: string; numero_documento?: string; contenido?: string }, i: number) =>
        `--- Directiva ${i + 1}: ${d.titulo || "(sin título)"}${d.numero_documento ? ` (${d.numero_documento})` : ""} ---\n${(d.contenido || "").slice(0, 12000)}`
      ).join("\n\n")
    : "(no se proporcionaron directivas internas al sistema; si el descargo invoca una circunstancia que normalmente requeriría una, dilo expresamente en vez de asumir requisitos)";
  const lineas = [
    `Investigado: ${input.investigadoCompleto || ""}`,
    `Código de infracción: ${input.codigoInfraccion || ""}`,
    `Texto de la infracción (Anexo I): ${input.infraccionTexto || ""}`,
    `Hechos del caso: ${input.hechoResumen || ""}`,
    `Opciones de tercio disponibles (elige el "value" de una, exactamente): ${JSON.stringify(input.tercios || [])}`,
    `Antecedentes disciplinarios previos de este investigado en el sistema (${antecedentes.length}): ${JSON.stringify(antecedentes)}`,
    `Descargo del investigado (notas del oficial o texto extraído del documento, puede tener ruido de OCR): ${input.descargoNotas || "(no hay descargo ni notas)"}`,
    `Cómputo del plazo (lo calculó el sistema con las fechas del expediente; cópialo, no lo recalcules): ${input.computoPlazo || "(no se pudo computar: no afirmes nada sobre el plazo)"}`,
    `Notas del oficial para el análisis y evaluación: ${input.analisisNotas || "(no escribió notas)"}`,
    `Directivas internas vigentes proporcionadas por el administrador:\n${directivasTexto}`,
  ];
  // Fase "analisis": la sanción ya está marcada por el oficial y el análisis la
  // motiva. Se le da con las palabras exactas que entrarán en la parte
  // resolutiva, para que no pueda nombrarla de otra manera.
  if (input.sancionDecidida) {
    lineas.push(`SANCIÓN YA DECIDIDA POR EL FUNCIONARIO. Motívala y nómbrala exactamente así, sin cambiar una palabra ni una cifra: "${input.sancionDecidida}"`);
  }
  if (input.descargoTexto) {
    lineas.push(`Resumen del descargo tal como quedó revisado por el funcionario: ${input.descargoTexto}`);
  }
  return lineas.join("\n");
}

function extraerTexto(data: { content?: Array<{ type?: string; text?: string }> }): string {
  return (data.content || [])
    .filter((b) => b && (b.type === "text" || typeof b.text === "string"))
    .map((b) => b.text || "")
    .join("");
}

// Salida estructurada: la API garantiza un JSON válido con estas claves. Antes,
// una comilla sin escapar dentro del análisis rompía JSON.parse y la web
// mostraba "Error interno".
function formatoDe(fase: string) {
  const claves = CLAVES[fase] || CLAVES.completo;
  return {
    type: "json_schema",
    schema: {
      type: "object",
      properties: Object.fromEntries(claves.map((clave) => [clave, { type: "string" }])),
      required: claves,
      additionalProperties: false,
    },
  };
}

async function llamarIA(system: string, userMessage: string, maxTokens: number, formato: { schema: object }) {
  const resp = await inferir({
      max_tokens: maxTokens,
      output_config: { format: formato },
      system,
      messages: [{ role: "user", content: userMessage }],
    });
  return resp;
}

export const atender = async (req: Request) => {
  const cors = corsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const rechazo = await autorizar(req, cors);
  if (rechazo) return rechazo;

  try {
    const input = await req.json();
    if (input.modo === "revision_con_fuentes") {
      try {
        return Response.json(await revisarFuentes(input.fuentes), {headers: cors});
      } catch (err) {
        return Response.json({error: err instanceof RangeError ? err.message : "No se pudo completar la lectura con Ollama. Revise que esté disponible y vuelva a intentarlo."},
          {status: err instanceof RangeError ? 400 : 502, headers: cors});
      }
    }
    const fase = typeof input.fase === "string" ? input.fase : "completo";
    const userMessage = buildUserMessage(input);
    console.log("redactar-analisis: fase", fase, "input chars", userMessage.length, "directivas", Array.isArray(input.directivas) ? input.directivas.length : 0);

    let resp: Response;
    try {
      resp = await llamarIA(promptDe(fase), userMessage, 16000, formatoDe(fase));
    } catch (fetchErr) {
      console.error("redactar-analisis: fetch a Anthropic falló", String(fetchErr));
      return new Response(JSON.stringify({ error: "No se pudo contactar a la IA. Intente de nuevo." }), {
        status: 502,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (!resp.ok) {
      const errText = await resp.text();
      console.error("redactar-analisis: Anthropic respondió", resp.status, errText.slice(0, 2000));
      return new Response(JSON.stringify({ error: "La IA no está disponible en este momento. Intente de nuevo." }), {
        status: 502,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    let text = extraerTexto(data);
    console.log("redactar-analisis: stop_reason", data.stop_reason, "bloques", JSON.stringify((data.content || []).map((b: { type?: string }) => b.type)), "usage", JSON.stringify(data.usage || {}), "chars_texto", text.length);

    // Si la primera respuesta se quedó sin texto (por ejemplo el modelo agotó
    // el presupuesto "pensando"), se reintenta una vez pidiendo directamente
    // solo el JSON, con menos exigencia de razonamiento.
    if (!text.trim()) {
      const reintento = await llamarIA(
        promptDe(fase) + "\n\nIMPORTANTE: responde de inmediato solo con el objeto JSON pedido, sin razonamiento previo.",
        userMessage,
        16000,
        formatoDe(fase),
      );
      if (reintento.ok) {
        const data2 = await reintento.json();
        text = extraerTexto(data2);
        console.log("redactar-analisis: reintento stop_reason", data2.stop_reason, "chars_texto", text.length);
      }
    }

    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      console.error("redactar-analisis: la IA no devolvió JSON. chars", text.length, "muestra", text.slice(0, 300));
      return new Response(JSON.stringify({ error: "La IA no devolvió un formato reconocible. Intente de nuevo." }), {
        status: 502,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(match[0]);
    } catch (errJson) {
      console.error("redactar-analisis: JSON inválido", String(errJson), "stop_reason", data.stop_reason);
      return new Response(JSON.stringify({ error: data.stop_reason === "max_tokens"
        ? "La respuesta de la IA salió demasiado larga y se cortó. Intente de nuevo."
        : "La IA devolvió un texto mal formado. Intente de nuevo." }), {
        status: 502,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("redactar-analisis: excepción", String(err));
    return new Response(JSON.stringify({ error: "Error interno al procesar la solicitud. Intente de nuevo." }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
};
