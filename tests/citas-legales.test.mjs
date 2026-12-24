// Durante meses, cada Orden de Sanción citó una norma inexistente: el "artículo
// 230" del TUO de la Ley N° 27444 "aprobado por Decreto Supremo N° 006-2026-JUS".
// No fue una invención del modelo. Estaba escrito en el prompt de
// redactar-analisis -con la advertencia "no la cambies", y la afirmación falsa de
// que estaba verificada en El Peruano- y copiado literalmente en el párrafo que
// lib/ordenSancion.js escribe cuando no hubo descargo, sin IA de por medio.
//
// La norma vigente es el artículo 248 del Texto Único Ordenado de la Ley N° 27444,
// aprobado por Decreto Supremo N° 004-2019-JUS. Una Orden que cita una norma
// derogada o inexistente es impugnable, así que esto se vigila con una prueba y no
// con la memoria de nadie.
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
  { patron: /006-2026-JUS/u,
    porque: "ese Decreto Supremo no existe. El TUO de la Ley N° 27444 se aprobó por el D.S. N° 004-2019-JUS" },
  { patron: /art[íi]culo\s+230\s+del\s+Texto\s+[ÚU]nico/iu,
    porque: "los principios de la potestad sancionadora están en el artículo 248 del TUO, no en el 230" },
];

test("ningún archivo cita la norma inexistente ni el artículo derogado", () => {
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

test("el párrafo de principios sin descargo cita el artículo 248 y el D.S. 004-2019-JUS", () => {
  const fuente = readFileSync(new URL("lib/ordenSancion.js", RAIZ), "utf8");
  assert.match(fuente, /artículo 248 del Texto Único Ordenado de la Ley N° 27444/u);
  assert.match(fuente, /aprobado por Decreto Supremo N° 004-2019-JUS/u);
});

test("el prompt del análisis manda citar el artículo 248, y no inventar otras normas", () => {
  const prompt = readFileSync(new URL("supabase/functions/redactar-analisis/handler.ts", RAIZ), "utf8");
  assert.match(prompt, /artículo 248 del Texto Único Ordenado de la Ley N° 27444/u);
  assert.match(prompt, /Decreto Supremo N° 004-2019-JUS/u);
  assert.match(prompt, /No inventes hechos, fechas, números de documento, normas/u);
});
