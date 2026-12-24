import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { siguienteFoco } from "./ventanas.js";

test("el tabulador da la vuelta dentro de la ventana", () => {
  const [cerrar, nombre, guardar] = ["cerrar", "nombre", "guardar"];
  const lista = [cerrar, nombre, guardar];
  assert.equal(siguienteFoco(lista, guardar), cerrar, "del último se vuelve al primero");
  assert.equal(siguienteFoco(lista, cerrar, true), guardar, "hacia atrás, del primero al último");
  assert.equal(siguienteFoco(lista, nombre), null, "en medio sigue el navegador");
  assert.equal(siguienteFoco(lista, nombre, true), null);
  assert.equal(siguienteFoco(lista, guardar, true), null);
});

test("si el foco estaba fuera de la ventana, entra en ella", () => {
  assert.equal(siguienteFoco(["a", "b"], "fuera"), "a");
  assert.equal(siguienteFoco(["a", "b"], "fuera", true), "b");
  assert.equal(siguienteFoco([], "fuera"), null);
  assert.equal(siguienteFoco(["a"], "a"), "a", "con un solo elemento se queda en él");
});

test("toda ventana tiene en su cabecera la ✕ con la que se cierra", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const ventanas = html.split(/<div id="/).slice(1).filter((t) => /^[^"]+" class="modal-overlay(?! palette)/.test(t));
  assert.ok(ventanas.length >= 15);
  for (const v of ventanas) {
    const cabecera = v.slice(v.indexOf('class="modal-header"'), v.indexOf('class="modal-body'));
    assert.match(cabecera, /<h3/, v.slice(0, 30));
    assert.match(cabecera, /<button type="button" id="btnCerrar\w+" class="btn-ghost[^"]*" aria-label="Cerrar">✕<\/button>/, v.slice(0, 30));
    assert.equal(cabecera.split("<button").length - 1, 1, v.slice(0, 30));
  }
});

test("los datos se revisan con la ventana común: nadie más cierra ventanas con Escape", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /prepararVentanas\(document,/);
  assert.doesNotMatch(app, /"Escape"[^\n]*\$\("modal/);
});
