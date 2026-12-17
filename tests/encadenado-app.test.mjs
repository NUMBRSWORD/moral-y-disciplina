// Guarda el encadenado del descargo y, sobre todo, dónde se detiene.
//
// Lo que se perdió en un caso real fue el tramo mecánico: el oficial subía el
// escaneo y nadie leía nada hasta que encontrara tres botones. Eso se encadena.
// Lo que NO puede encadenarse es la decisión: marcar la sanción y generar la
// Orden son del instructor (docs/cumplimiento-ley-ia.md, supervisión humana,
// arts. 24.11 y 31.4 del Reglamento de la Ley N.° 31814). Si alguien automatiza
// ese tramo alguna vez, estas pruebas se caen.
//
// El orden importa y es el que pidió el responsable: sube el descargo, la IA lo
// lee y resume, ÉL marca cuántos días, y recién entonces se redacta el análisis
// que motiva esa sanción. Antes el análisis se escribía primero, con la sanción
// que la IA sugería, y si el oficial marcaba otra el documento se contradecía.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const entre = (desde, hasta) => app.slice(app.indexOf(desde), app.indexOf(hasta));

test("registrar el descargo lee el escaneo sin pedir otro botón", () => {
  assert.match(app, /id="dLeerConIA" checked/, "falta la casilla que avisa de lo que hará el clic");
  const cuerpo = entre("async function submitDescargo", "async function quitarDescargo");
  assert.match(cuerpo, /leerConIA = \$\("dLeerConIA"\)\?\.checked !== false/);
  assert.match(cuerpo, /await openNotaDetail\(notaId, \{ autoIA: false \}\)/, "hay que esperar el redibujado antes de buscar el botón (y sin lanzar la IA dos veces)");
  assert.match(cuerpo, /pasoTrasDescargo\(\{/);
  assert.match(cuerpo, /encargoTrasDescargo = paso/);
  assert.match(cuerpo, /btnIA\.click\(\)/);
});

test("el encargo se consume una sola vez: un clic del oficial no arrastra el anterior", () => {
  const cuerpo = entre("async function redactarConIA", "// Primer tiempo");
  assert.match(cuerpo, /const encargo = encargoTrasDescargo;[\s\S]{0,200}?encargoTrasDescargo = null;/);
  assert.match(cuerpo, /if \(encargo\?\.aplicarSinPreguntar\) incorporar\(\);/);
});

test("primer tiempo: se pide el resumen, y el análisis no se escribe todavía", () => {
  const cuerpo = entre("async function proponerResumenDelDescargo", "// Sugerencia de tercio de la IA");
  assert.match(cuerpo, /fase: "resumen"/, "el resumen tiene su propia fase");
  assert.ok(!/analisis\.value\s*=/.test(cuerpo),
    "en la fase del resumen no se escribe el análisis: no hay sanción que motivar todavía");
  assert.match(cuerpo, /mostrarSugerenciaTercio\(nota, sugerido, data\.tercio_razon, antecedentes\)/,
    "la sanción sugerida se muestra como sugerencia, con su razón");
  assert.match(cuerpo, /antecedentesDelInvestigado\(nota, state\.notas\)/, "la IA recibe los antecedentes del caso");
  assert.ok(!/\.checked\s*=/.test(cuerpo), "la IA no puede marcar el tercio de la sanción");
});

test("el tercio sugerido solo se marca si el oficial pulsa «Aceptar esta sugerencia»", () => {
  const cuerpo = entre("function mostrarSugerenciaTercio", "// Segundo tiempo");
  const marcas = [...cuerpo.matchAll(/\.checked\s*=/g)];
  assert.equal(marcas.length, 1, "un solo sitio marca el tercio");
  const antesDeMarcar = cuerpo.slice(0, marcas[0].index);
  assert.ok(antesDeMarcar.lastIndexOf('querySelector("#btnAceptarTercioIA").addEventListener("click"') > -1,
    "la marca va dentro del clic del oficial en Aceptar");
  assert.match(cuerpo, /Elegir otro tercio/, "el oficial puede elegir otro tercio");
  assert.match(cuerpo, /Raz[oó]n/, "se muestra la razón de la sugerencia");
});

test("segundo tiempo: el análisis motiva la sanción que marcó el oficial", () => {
  const cuerpo = entre("async function redactarAnalisisTrasMarcar", "function textoConCita");
  assert.match(cuerpo, /fase: "analisis"/);
  assert.match(cuerpo, /sancionDecidida: opcion\.fragmento/,
    "hay que decirle exactamente qué sanción motivar, con las palabras que entran en la Orden");
  assert.match(cuerpo, /autofilled !== "true"\) return/,
    "si el oficial escribió su análisis a mano, no se le pisa");
  // Lo único que la IA puede marcar es el aviso de que hubo apoyo de IA.
  for (const [, destino] of cuerpo.matchAll(/(\w+)\.checked\s*=/gu)) {
    assert.equal(destino, "aviso", "la IA no puede marcar nada más del formulario: " + destino);
  }
});

test("marcar la sanción es lo que dispara el análisis", () => {
  const cuerpo = entre("// Con descargo: el análisis se redacta", "activarAutoguardadoSancion(nota);");
  assert.match(cuerpo, /name="sancionTercio"/);
  assert.match(cuerpo, /redactarAnalisisTrasMarcar\(nota, opcion\)/);
});

test("la Orden de Sanción no se genera sola en ningún camino", () => {
  const llamadas = (app.match(/submitSancion\(/g) || []).length;
  assert.equal(llamadas, 2,
    "submitSancion solo se define y se engancha al submit del formulario: " + llamadas + " apariciones");
  assert.ok(!/sancionForm"\)\.requestSubmit/.test(app), "el formulario de la sanción no se envía por código");
});

test("el plazo lo calcula el código y viaja resuelto en las dos fases", () => {
  // El modelo afirmó "dentro del plazo legal" sin hacer la cuenta, con un
  // descargo presentado un día tarde. Ahora no tiene que calcular nada.
  const resumen = entre("async function proponerResumenDelDescargo", "// Segundo tiempo");
  const analisis = entre("async function redactarAnalisisTrasMarcar", "function textoConCita");
  for (const [nombre, cuerpo] of [["resumen", resumen], ["análisis", analisis]]) {
    assert.match(cuerpo, /computoPlazo: textoComputoPlazo\(nota\)/,
      "la fase del " + nombre + " tiene que mandar el cómputo ya hecho");
  }
});

test("los once principios los pone el sistema al guardar el análisis", () => {
  const cuerpo = entre("async function redactarAnalisisTrasMarcar", "function textoConCita");
  assert.match(cuerpo, /analisisConPrincipios\(data\.analisis_texto/,
    "el texto de la IA pasa por el añadido de los principios");
  assert.ok(!/analisis\.value = data\.analisis_texto/.test(cuerpo),
    "el texto de la IA no se guarda crudo: los principios los escribe el sistema");
});

test("la sugerencia de tercio se traduce antes de buscarla", () => {
  const cuerpo = entre("async function proponerResumenDelDescargo", "// Segundo tiempo");
  assert.match(cuerpo, /opcionSugerida\(opciones, data\.tercio_value\)/);
  assert.ok(!/opciones\.find\(opcion => opcion\.value === data\.tercio_value\)/.test(cuerpo),
    "la comparación exacta perdía la sugerencia cuando venía nombrada de otra forma");
});

test("los datos de los anexos tampoco viajan dentro del resumen guardado", () => {
  // Los casos antiguos tienen guardado el volcado de citas, con el DNI y el CIP
  // de las páginas del anexo dentro: si se reenvía tal cual, vuelven a entrar.
  const resumen = entre("async function proponerResumenDelDescargo", "// Segundo tiempo");
  const analisis = entre("async function redactarAnalisisTrasMarcar", "function textoConCita");
  for (const [nombre, cuerpo] of [["resumen", resumen], ["análisis", analisis]]) {
    for (const [, valor] of cuerpo.matchAll(/descargo(?:Notas|Texto): ([^\n]+?),\n/gu)) {
      assert.match(valor, /^limpiarDatosDeAnexos\(/,
        "en la fase del " + nombre + " el descargo se manda sin filtrar: " + valor);
    }
  }
});

test("al abrir un caso con descargo subido fuera del formulario (Telegram), se lanza la misma cadena", () => {
  const abrir = entre("async function openNotaDetail", "async function fileLinkHtml");
  assert.match(abrir, /if \(autoIA\) lanzarIADescargoAlAbrir\(nota\);/);
  assert.match(abrir, /pasoAlAbrirConDescargo\(\{/);
  assert.match(abrir, /borradorLocal:/, "no se lanza si hay un borrador local sin guardar");
  assert.match(abrir, /yaIntentado: iaDescargoIntentada\.has\(nota\.id\)/, "una sola vez por sesión");
  assert.match(abrir, /encargoTrasDescargo = paso;\s*btn\.click\(\);/);
});