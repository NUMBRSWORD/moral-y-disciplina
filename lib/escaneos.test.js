import test from "node:test";
import assert from "node:assert/strict";
import { archivosDelCaso, pendientesDeLeer, textoParaGuardar, textoUtil, textoBuscableDelCaso } from "./escaneos.js";

const nota = { archivo_nota_path: "a/nota.pdf", archivo_descargo_path: "a/desc.pdf", archivo_orden_notificacion_path: "a/exp.pdf", sancion_analisis: "llegó tarde", apellidos: "VEGA" };

test("archivos del caso con su tipo, sin repetir", () => {
  assert.deepEqual(archivosDelCaso({ ...nota, archivo_reincorporacion_path: "a/nota.pdf" }).map((a) => a.tipo), ["nota", "descargo", "expediente"]);
  assert.deepEqual(pendientesDeLeer(nota, new Set(["a/nota.pdf"])).map((a) => a.path), ["a/desc.pdf", "a/exp.pdf"]);
});

test("texto limpio y con tope", () => {
  assert.equal(textoParaGuardar(["  Hola   mundo ", "\n\n\n\nfin"]), "Hola mundo \n\nfin");
  assert.equal(textoParaGuardar("x".repeat(400000)).length, 300000);
  assert.equal(textoUtil("   pocas   "), false);
  assert.equal(textoUtil("Señor Comisario: el suscrito informa que el efectivo llegó tarde."), true);
});

test("la paleta busca también en el análisis y el resumen", () => {
  assert.match(textoBuscableDelCaso(nota), /llegó tarde/);
});
