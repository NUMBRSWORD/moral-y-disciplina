// Cuando el botón «Analizar descargo y redactar con IA» pasó a llamarse
// «Revisar descargo con fuentes», tres avisos se quedaron con el nombre viejo.
// El oficial leía "use «Analizar descargo y redactar con IA»", no encontraba ese
// botón en la pantalla, y el expediente se quedaba sin resumen del descargo y
// sin Orden de Sanción (que no se genera sin resumen). Esta prueba exige que
// todo aviso que manda a pulsar algo lo nombre tal como se llama hoy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const raiz = new URL("../", import.meta.url);
const archivos = ["app.js", "index.html", ...(await readdir(new URL("lib/", raiz)))
  .filter((f) => f.endsWith(".js") && !f.endsWith(".test.js")).map((f) => "lib/" + f)];
const fuente = (await Promise.all(archivos.map((f) => readFile(new URL(f, raiz), "utf8")))).join("\n");

// Se quita el icono del principio ("🔍 Revisar" se llama «Revisar» en los avisos).
const limpiar = (t) => t.replace(/\$\{[^}]*\}/g, "").replace(/<[^>]*>/g, "")
  .replace(/\s+/g, " ").trim().replace(/^[^\p{L}\p{N}]+/u, "");

// Lo que el usuario puede pulsar o abrir por su nombre: los botones (escritos en
// el HTML o creados desde JavaScript), los desplegables y los títulos que dan
// nombre a cada pantalla, como "Subir expediente".
function nombresVisibles(texto) {
  const nombres = new Set();
  for (const m of texto.matchAll(/<button\b[^>]*>((?:(?!<button\b)[\s\S])*?)<\/button>/g)) {
    const n = limpiar(m[1]);
    // Un <button> citado dentro de un comentario arrastra párrafos enteros.
    if (n && n.length <= 80) nombres.add(n);
  }
  for (const m of texto.matchAll(/elemento\("button"\s*,\s*"([^"]+)"/g)) nombres.add(m[1]);
  for (const m of texto.matchAll(/<(h2|h3|strong|summary)\b[^>]*>([^<]+)<\/\1>/g)) nombres.add(limpiar(m[2]));
  return nombres;
}

test("ningún aviso manda a pulsar algo que no existe con ese nombre", () => {
  const visibles = nombresVisibles(fuente);
  const citados = [...fuente.matchAll(/(?:use|usa|usar|utilice|presione|pulse|toque|bot[oó]n)\s+«([^»]+)»/gi)]
    .map((m) => m[1]).filter((n) => !n.includes("${"));
  assert.ok(citados.length >= 4, "la prueba dejó de encontrar los avisos que debía revisar");
  for (const citado of new Set(citados)) {
    assert.ok(visibles.has(citado), `ningún botón ni pantalla se llama «${citado}»`);
  }
  // «Adjúntelo en «Corregir o completar las notas»»: también tienen que existir.
  const enCual = [...fuente.matchAll(/\ben\s+«((?:Corregir|Completar|Registrar)[^»$]*)»/g)].map((m) => m[1]);
  assert.ok(enCual.length >= 2, "la prueba dejó de encontrar los avisos que mandan a un formulario");
  for (const citado of new Set(enCual)) assert.ok(visibles.has(citado), `ningún formulario se llama «${citado}»`);
});

test("el aviso que frena la Orden sin resumen nombra el botón que sí está", async () => {
  const app = await readFile(new URL("app.js", raiz), "utf8");
  const freno = app.match(/errEl\.textContent = "Falta el resumen del descargo\.[^"]*"/)?.[0];
  assert.ok(freno, "sigue teniendo que frenar la Orden cuando falta el resumen");
  assert.ok(freno.includes("«Revisar descargo con fuentes»"), "debe nombrar el botón tal como aparece");
  // La otra salida es escribirlo a mano: sin ella el oficial se queda sin camino.
  assert.match(freno, /escriba usted/i);
});
