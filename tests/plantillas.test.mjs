// Cada dato que pide una plantilla de Word tiene que dárselo el programa. docxtemplater no
// avisa si falta uno: imprime la palabra «undefined» en el documento que después se firma.
import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { construirDatosImputacion } from "../lib/imputacion.js";
import { construirDatosActaNoDescargo } from "../lib/actaNoDescargo.js";
import { construirDatosOrdenSancion } from "../lib/ordenSancion.js";
import { construirDatosArchivoLeve } from "../lib/archivoLeve.js";
import { construirDatosInformeAdministrativo } from "../lib/informeAdministrativo.js";
import { datosDelOficio, faltaParaElOficio } from "../lib/oficioRemision.js";

const CARPETA = new URL("../plantillas/", import.meta.url);

// Un .docx es un zip: se abre con lo que ya trae Node, sin instalar nada.
function partesDelZip(zip) {
  const fin = zip.lastIndexOf(Buffer.from("PK\x05\x06", "latin1"));
  const partes = new Map();
  let p = zip.readUInt32LE(fin + 16);
  for (let quedan = zip.readUInt16LE(fin + 10); quedan > 0; quedan--) {
    const metodo = zip.readUInt16LE(p + 10), tamano = zip.readUInt32LE(p + 20), local = zip.readUInt32LE(p + 42);
    const [nombre, extra, comentario] = [28, 30, 32].map((d) => zip.readUInt16LE(p + d));
    const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const datos = zip.subarray(inicio, inicio + tamano);
    partes.set(zip.toString("utf8", p + 46, p + 46 + nombre), metodo === 8 ? inflateRawSync(datos) : datos);
    p += 46 + nombre + extra + comentario;
  }
  return partes;
}

// Los párrafos de todo el documento, con su encabezado y su pie.
async function parrafosXml(plantilla) {
  const partes = partesDelZip(await readFile(new URL(plantilla, CARPETA)));
  return [...partes].filter(([nombre]) => /^word\/[^/]+\.xml$/.test(nombre))
    .flatMap(([, datos]) => datos.toString("utf8").match(/<w:p[ >].*?<\/w:p>/gs) || []);
}
// Lo que se lee en cada uno: Word parte un mismo {campo} en varios trozos.
const textoDe = (p) => [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((t) => t[1]).join("");
const parrafos = async (plantilla) => (await parrafosXml(plantilla)).map(textoDe);

const EFECTIVOS = [
  { cip: "400001", apellidos_nombres: "RIOS PAREDES, DIEGO MARTIN", grado: "TENIENTE PNP", dni: "11111111" },
  { cip: "30000001", apellidos_nombres: "MENDOZA RAMOS, CARLOS", grado: "ST3", dni: "22222222" },
];
const TESTIGO = { cip: "30000009", apellidos_nombres: "MUESTRA INVENTADA OSCAR LUIS", grado: "S2", dni: "33333333" };
const NOTA = {
  grado: "ST3", apellidos: "MENDOZA RAMOS", nombres: "CARLOS", codigo_infraccion: "L21", oficial_constato: "TNTE RIOS PAREDES Diego",
  fecha_falta: "2026-08-10", hora_falta: "08:00", numero_nota_falta: "123",
  fecha_reincorporacion: "2026-08-10", hora_reincorporacion: "20:00", numero_nota_reincorporacion: "124",
  imputacion_generada_at: "2026-08-12T12:00:00.000Z", fecha_descargo: "2026-08-14", sancion_tipo: "simple", sancion_dias: 2,
};
const GRAVE = { ...NOTA, codigo_infraccion: "G39", fecha_reincorporacion: "2026-08-12", hora_reincorporacion: "09:00", imputacion_generada_at: null, fecha_descargo: null };
const FIRMA = { grado: "TENIENTE PNP", nombre: "RIOS PAREDES, Diego Martin", cargo: "Comisario de prueba" };

const DATOS = {
  "plantilla_imputacion_leve.docx": () => construirDatosImputacion(NOTA, EFECTIVOS),
  "plantilla_acta_no_descargo.docx": () => construirDatosActaNoDescargo({ ...NOTA, fecha_descargo: null }, EFECTIVOS, TESTIGO),
  "plantilla_orden_sancion.docx": () => construirDatosOrdenSancion(NOTA, EFECTIVOS, { tercioValue: "2", analisisTexto: "Análisis de prueba.", descargoTexto: "Descargo de prueba." }),
  "plantilla_archivo_leve.docx": () => construirDatosArchivoLeve(NOTA, EFECTIVOS, { motivoTexto: "motivo de prueba.", resolucionNumero: "N° 001-2026" }),
  "plantilla_informe_administrativo.docx": () => construirDatosInformeAdministrativo(GRAVE, EFECTIVOS, [], { conforme: FIRMA, instructor: FIRMA }),
  "plantilla_oficio_remision.docx": () => datosDelOficio({
    nota: NOTA, piezas: { descargo: true, notificacion_firmada: true }, jefe: { grado: "CRNL PNP", nombre: "Oscar PRUEBA INVENTADA" },
    comisario: { grado: "MAY.", nombre: "Diego Martin RIOS PAREDES", oa: "123456" }, sanciona: { grado: "TNTE.", nombre: "Diego Martin RIOS PAREDES" },
    numeroOficio: "045-2026", fecha: "2026-08-20", redactadoPor: "Carlos MENDOZA RAMOS", nombreAnio: "Año de la Prueba",
  }),
};

test("ninguna plantilla queda sin revisar", async () => {
  const plantillas = (await readdir(CARPETA)).filter((f) => f.endsWith(".docx") && !f.startsWith("~$"));
  assert.deepEqual(plantillas.sort(), Object.keys(DATOS).sort());
});

for (const [plantilla, armar] of Object.entries(DATOS)) {
  test(`${plantilla}: el programa entrega todo lo que pide`, async () => {
    const textos = await parrafos(plantilla);
    const campos = new Set(textos.flatMap((t) => [...t.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1])));
    assert.ok(campos.size >= 10, "se leyó la plantilla");
    const datos = armar();
    // {#lista}…{texto}…{/lista} se repite por cada elemento de la lista.
    const listas = [...campos].filter((c) => c.startsWith("#")).map((c) => c.slice(1));
    const sueltos = [...campos].filter((c) => !/^[#/]/.test(c) && !(listas.length && c === "texto"));
    for (const lista of listas) {
      assert.ok(campos.has(`/${lista}`) && Array.isArray(datos[lista]) && datos[lista].length, `falta la lista «${lista}»`);
      for (const fila of datos[lista]) assert.ok(String(fila.texto ?? "").trim(), `«${lista}» trae una línea vacía`);
    }
    for (const campo of sueltos) {
      assert.ok(datos[campo] !== undefined && datos[campo] !== null, `falta «${campo}»`);
      assert.doesNotMatch(String(datos[campo]), /undefined|null|NaN|\[object/, campo);
    }
    // Una llave suelta hace que Word muestre «{campo» tal cual.
    for (const t of textos) assert.doesNotMatch(t.replace(/\{[^{}]+\}/g, ""), /[{}]/, t.slice(0, 120));
  });
}

test("nada de lo que cambia va escrito fijo: ni el grado del testigo ni el nombre del año", async () => {
  assert.deepEqual(faltaParaElOficio(DATOS["plantilla_oficio_remision.docx"]()), []);
  for (const t of await parrafos("plantilla_acta_no_descargo.docx")) assert.doesNotMatch(t, /\bS[123] PNP\b/);
  for (const plantilla of Object.keys(DATOS)) {
    for (const t of await parrafos(plantilla)) assert.doesNotMatch(t, /Año de/i, plantilla);
  }
});

test("las propiedades de cada plantilla no llevan nombres de personas: se publican y pasan a cada documento", async () => {
  for (const plantilla of Object.keys(DATOS)) {
    const propiedades = partesDelZip(await readFile(new URL(plantilla, CARPETA))).get("docProps/core.xml").toString("utf8");
    const autores = [...propiedades.matchAll(/<(?:dc:creator|cp:lastModifiedBy)>([^<]*)</g)].map((m) => m[1]);
    assert.deepEqual(autores, ["Comisaría PNP Ventanilla", "Comisaría PNP Ventanilla"], plantilla);
  }
});

test("la dirección de la Comisaría es la misma en todos los documentos", async () => {
  // La Imputación y el oficio decían 138 y la Resolución 139: el responsable confirmó 139.
  const numeros = [];
  for (const plantilla of Object.keys(DATOS)) {
    for (const t of await parrafos(plantilla)) for (const m of t.matchAll(/Beltr[aá]n\s+N\s*[°º]\s*(\d+)/gi)) numeros.push(`${plantilla}: ${m[1]}`);
  }
  assert.deepEqual(numeros.sort(), ["plantilla_archivo_leve.docx: 139", "plantilla_imputacion_leve.docx: 139", "plantilla_oficio_remision.docx: 139"]);
});

test("la firma nunca va sola en una hoja: acompaña a lo que se decide", async () => {
  const xml = await parrafosXml("plantilla_archivo_leve.docx");
  const decide = xml.findIndex((p) => textoDe(p) === "SE RESUELVE:");
  const bloque = xml.slice(decide, decide + 3);
  assert.match(textoDe(bloque[2]), /^Artículo 2°/);
  for (const p of bloque) assert.match(p, /<w:pPr><w:keepNext\/>/);
});

test("la hoja de notificación empieza siempre en una hoja nueva, sin renglones vacíos para llegar a ella", async () => {
  // En la Orden se llegaba con 47 renglones vacíos: según el largo del análisis, la constancia que
  // firma el efectivo salía partida en dos hojas.
  for (const plantilla of ["plantilla_imputacion_leve.docx", "plantilla_orden_sancion.docx"]) {
    const xml = await parrafosXml(plantilla);
    const titulo = xml.findIndex((p) => textoDe(p).startsWith("NOTIFICACIÓN Y ENTREGA"));
    assert.match(xml[titulo], /<w:pageBreakBefore\/>/, plantilla);
    let vacios = 0;
    while (!textoDe(xml[titulo - 1 - vacios]).trim()) vacios++;
    assert.ok(vacios <= 12, `${plantilla}: ${vacios} renglones vacíos`);
    // La fecha de esa hoja se arrimaba con 100 espacios: en diciembre no cabía y corría todo un renglón.
    for (const t of xml.map(textoDe)) if (t.includes("{fecha_larga")) assert.doesNotMatch(t, /^\s{5}/, plantilla);
  }
});
