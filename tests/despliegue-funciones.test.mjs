// Vigila el despliegue de las funciones de Supabase.
//
// El problema que arregla: cada función de IA está desplegada dos veces —suelta
// y dentro del paquete de ia-oficina—, y desplegando a mano se actualizaba una
// y se olvidaban las otras. Si alguien pone el nombre de una sola función en el
// comando, vuelve el mismo agujero: esta prueba se cae.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

// El espejo publicado lleva tests/ pero no este flujo: scripts/web-files.mjs no
// copia .github/. Los dos repositorios se distinguen igual que en
// tests/distribucion.test.mjs: solo el del código tiene el proyecto Android. Así,
// si el flujo desaparece del repositorio del código, esta prueba se cae —que es el
// agujero que vigila— y en el espejo no estorba.
const esRepoDelCodigo = existsSync(new URL("../app/build.gradle.kts", import.meta.url));
const saltar = esRepoDelCodigo ? false : "este repositorio es el espejo publicado";
const flujo = saltar ? "" : await readFile(new URL("../.github/workflows/supabase-functions.yml", import.meta.url), "utf8");
const config = await readFile(new URL("../supabase/config.toml", import.meta.url), "utf8");
const configJs = await readFile(new URL("../config.js", import.meta.url), "utf8");
// El comando de despliegue, leído una sola vez y por su principio: sus opciones
// también se nombran en los comentarios del flujo, y buscarlo por una de ellas
// encontraba el comentario en vez del comando. .trim() por el salto de línea de
// Windows, que se coló una vez dentro de la comparación.
const comando = saltar ? "" : flujo.match(/supabase functions deploy[^\n]*/)[0].trim();

test("el despliegue se dispara solo cuando cambian las funciones, y a mano", { skip: saltar }, () => {
  assert.match(flujo, /branches: \["main"\]/);
  assert.match(flujo, /- "supabase\/functions\/\*\*"/);
  assert.match(flujo, /- "supabase\/config\.toml"/);
  assert.match(flujo, /workflow_dispatch:/);
});

test("se despliegan todas las funciones, nunca una sola", { skip: saltar }, () => {
  // Y --yes, porque la CLI pide confirmación para desplegar tantas funciones y en
  // una corrida no hay terminal: la primera vez terminó sin tocar nada.
  assert.match(comando, /^supabase functions deploy --project-ref \S+ --yes$/,
    "el comando no puede llevar el nombre de una función, y necesita --yes: " + comando);
});

test("despliega al proyecto que usa la web, y solo desde el repositorio del código", { skip: saltar }, () => {
  const ref = comando.match(/--project-ref (\S+)/)[1];
  assert.ok(configJs.includes("https://" + ref + ".supabase.co"),
    "el proyecto del despliegue no es el que usa la web");
  assert.match(flujo, /github\.repository == 'NUMBRSWORD\/APLICACION-DE-MORAL-Y-DISCIPLINA-'/);
});

test("ningún if lee secrets: GitHub rechaza el flujo entero", { skip: saltar }, () => {
  // Aprendido por las malas: `if: ${{ secrets.X != '' }}` parece razonable y hace
  // que GitHub ni siquiera acepte lanzar el flujo (HTTP 422, "Unrecognized
  // named-value: secrets"). La clave se mira dentro del paso, ya como variable de
  // entorno. Dos corridas murieron antes de empezar por esto.
  for (const [, condicion] of flujo.matchAll(/^\s*if:(.+)$/gm)) {
    assert.ok(!condicion.includes("secrets."),
      "un if no puede leer secrets, hay que mirarlo dentro del paso: " + condicion.trim());
  }
});

test("config.toml solo nombra funciones que existen", () => {
  // Un nombre mal escrito aquí no da error: deja la función con verify_jwt = true
  // y la deja pidiendo sesión a quien no puede tenerla (un webhook, por ejemplo).
  for (const [, nombre] of config.matchAll(/^\[functions\.([^\]]+)\]/gm)) {
    assert.ok(existsSync(new URL("../supabase/functions/" + nombre + "/", import.meta.url)),
      "config.toml nombra una función que no existe: " + nombre);
  }
});
