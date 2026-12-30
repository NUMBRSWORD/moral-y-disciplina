// La Orden de Sanción cita los once principios de la potestad sancionadora: artículo
// 230 del TUO de la Ley N° 27444, aprobado por Decreto Supremo N° 006-2026-JUS
// (El Peruano, 30ABR2026; rige desde el 1 de mayo de 2026).
//
// El 9DIC2026 esta misma prueba afirmaba que ese decreto "no existe" y obligaba a citar
// el artículo 248 del D.S. N° 004-2019-JUS, que ya estaba derogado. Se comprobó el
// 30DIC2026 en el texto oficial, cuya disposición derogatoria lo dice expresamente:
// https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=12
// Antes de cambiar esta cita, abra la fuente oficial: no baste la memoria de nadie.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative, sep } from "node:path";

const RAIZ = new URL("../", import.meta.url);
const RAIZ_DIR = fileURLToPath(RAIZ);

function archivosDeCodigo() {
  const salida = ["app.js", "index.html"];
  for (const carpeta of ["lib", "supabase/functions"]) {
    const entradas = readdirSync(new URL(carpeta, RAIZ), { recursive: true, withFileTypes: true });
    for (const entrada of entradas) {
      if (!entrada.isFile() || !/\.(js|mjs|ts)$/u.test(entrada.name)) continue;
      salida.push(relative(RAIZ_DIR, join(entrada.parentPath, entrada.name)).split(sep).join("/"));
    }
  }
  return salida;
}

const PROHIBIDAS = [
  { patron: /aprobado por Decreto Supremo N° 004-2019-JUS(?!";)/u,
    porque: "ese TUO está derogado. El vigente es el D.S. N° 006-2026-JUS" },
  { patron: /art[íi]culo\s+248\s+del\s+Texto\s+[ÚU]nico(?!.*004-2019-JUS";)/iu,
    porque: "los principios de la potestad sancionadora están en el artículo 230 del TUO vigente, no en el 248" },
];

test("ningún archivo cita el TUO derogado ni su artículo 248", () => {
  const archivos = archivosDeCodigo();
  // Sin esto, un fallo al listar archivos dejaría la prueba pasando en vacío.
  assert.ok(archivos.length > 25, "la lista de archivos salió corta: " + archivos.length);
  for (const esperado of ["app.js", "lib/ordenSancion.js", "supabase/functions/redactar-analisis/handler.ts"]) {
    assert.ok(archivos.includes(esperado), "falta revisar " + esperado);
  }
  for (const ruta of archivos) {
    if (ruta === "tests/citas-legales.test.mjs") continue;
    const texto = readFileSync(new URL(ruta, RAIZ), "utf8");
    for (const { patron, porque } of PROHIBIDAS) {
      assert.ok(!patron.test(texto), ruta + " cita una norma que no sirve: " + porque);
    }
  }
});

test("el párrafo de principios sin descargo cita el artículo 230 y el D.S. 006-2026-JUS", () => {
  const fuente = readFileSync(new URL("lib/ordenSancion.js", RAIZ), "utf8");
  assert.match(fuente, /artículo 230 del Texto Único Ordenado de la Ley N° 27444/u);
  assert.match(fuente, /aprobado por Decreto Supremo N° 006-2026-JUS/u);
});

test("el prompt del análisis manda citar el artículo 230, y no inventar otras normas", () => {
  const prompt = readFileSync(new URL("supabase/functions/redactar-analisis/handler.ts", RAIZ), "utf8");
  assert.match(prompt, /artículo 230 del Texto Único Ordenado de la Ley N° 27444/u);
  assert.match(prompt, /Decreto Supremo N° 006-2026-JUS/u);
  assert.match(prompt, /No inventes hechos, fechas, números de documento, normas/u);
});
