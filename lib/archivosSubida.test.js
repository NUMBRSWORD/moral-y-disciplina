// Pruebas de los nombres de archivo que se suben. Personas inventadas.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { nombreArchivoSeguro, rutaDeSubida, segmentoRuta, esPdf, avisoArchivosNoSubidos, subirUnaVez } from "./archivosSubida.js";

// Regla del almacén: `^(\w|/|!|-|\.|\*|'|\(|\)| |&|\$|@|=|;|:|\+|,|\?)*$`
const ADMITIDA = /^(\w|\/|!|-|\.|\*|'|\(|\)| |&|\$|@|=|;|:|\+|,|\?)*$/;
const DIFICILES = [
  "ORDEN DE SANCION - S3 Íñigo PEÑA MUÑOZ.docx", "NOTA N° 45 [firmada].pdf", "acta #3 (100%).pdf",
  "descargo – final…pdf", "~$borrador.docx", "año nuevo\\2026.pdf", "📄 nota.pdf",
];

describe("nombre seguro", () => {
  test("cualquier nombre queda admitido por el almacén", () => {
    for (const nombre of DIFICILES) {
      assert.match(nombreArchivoSeguro(nombre), ADMITIDA, nombre);
      assert.match(segmentoRuta(nombre), ADMITIDA, nombre);
      assert.match(rutaDeSubida("caso-1/generados", nombre, { prefijo: "orden_sancion_", ahora: 1 }), ADMITIDA, nombre);
    }
  });
  test("conserva la extensión y las letras sin su tilde", () => {
    assert.equal(nombreArchivoSeguro("IMPUTACION LEVE - S3 Ana PEÑA MUÑOZ.docx"), "IMPUTACION_LEVE_-_S3_Ana_PENA_MUNOZ.docx");
    assert.match(nombreArchivoSeguro(`${"x".repeat(300)}.pdf`), /\.pdf$/);
    assert.ok(nombreArchivoSeguro(`${"x".repeat(300)}.pdf`).length <= 120);
  });
  test("sin nombre, uno genérico", () => {
    assert.equal(nombreArchivoSeguro(""), "archivo");
    assert.equal(nombreArchivoSeguro(null), "archivo");
  });
  test("la ruta lleva carpeta, qué es, el instante y el nombre", () => {
    assert.equal(rutaDeSubida("caso-1", "descargo firmado.pdf", { prefijo: "descargo_", ahora: 123 }), "caso-1/descargo_123_descargo_firmado.pdf");
    assert.equal(rutaDeSubida("caso-1", "nota.pdf", { ahora: 9 }), "caso-1/9_nota.pdf");
  });
});

describe("tramo de carpeta", () => {
  test("se lee bien y no lleva signos raros", () => {
    assert.equal(segmentoRuta("Ana PEÑA MUÑOZ"), "Ana PENA MUNOZ");
    assert.equal(segmentoRuta("CIP 30000001"), "CIP 30000001");
    assert.equal(segmentoRuta("  "), "sin-dato");
    assert.equal(segmentoRuta("///", "expediente.pdf"), "expediente.pdf");
  });
  test("una barra dentro del dato no crea otra carpeta", () => {
    assert.ok(!segmentoRuta("L21/2026").includes("/"));
  });
});

describe("reconocer un PDF", () => {
  test("por el tipo", () => {
    assert.equal(esPdf({ type: "application/pdf", name: "x" }), true);
    assert.equal(esPdf({ type: "application/x-pdf", name: "x.pdf" }), true);
  });
  test("por la extensión cuando el equipo no dice el tipo", () => {
    assert.equal(esPdf({ type: "", name: "NOTA 45.PDF" }), true);
    assert.equal(esPdf({ type: "application/octet-stream", name: "nota.pdf" }), true);
  });
  test("una foto o un Word no pasan por PDF", () => {
    assert.equal(esPdf({ type: "image/jpeg", name: "foto.pdf" }), false);
    assert.equal(esPdf({ type: "", name: "nota.docx" }), false);
    assert.equal(esPdf(null), false);
  });
});

describe("subir los archivos de un lote", () => {
  const grupal = { name: "NOTA N° 45.pdf" };
  const otro = { name: "otra.pdf" };
  test("el mismo PDF grupal se sube una sola vez", async () => {
    const rutas = [];
    const { subidos, fallidos } = await subirUnaVez([grupal, otro, grupal, null], "lote", async (ruta) => { rutas.push(ruta); });
    assert.equal(rutas.length, 2);
    assert.match(rutas[0], /^lote\/\d+_NOTA_N_45\.pdf$/);
    assert.equal(subidos.get(grupal).nombre, "NOTA N° 45.pdf");
    assert.deepEqual(fallidos, []);
  });
  test("uno que falla se informa por su nombre y no frena a los demás", async (t) => {
    t.mock.method(console, "error", () => {});
    const { subidos, fallidos } = await subirUnaVez([grupal, otro], "lote", async (_, archivo) => {
      if (archivo === grupal) throw new Error("sin red");
    });
    assert.deepEqual(fallidos, ["NOTA N° 45.pdf"]);
    assert.equal(subidos.has(grupal), false);
    assert.equal(subidos.has(otro), true);
  });
});

describe("aviso de archivos que no se subieron", () => {
  test("si todos subieron no dice nada", () => assert.equal(avisoArchivosNoSubidos([]), ""));
  test("nombra lo que falta sin dar por perdido lo guardado", () => {
    assert.match(avisoArchivosNoSubidos(["a.pdf"]), /datos se guardaron.*«a\.pdf»/);
    assert.match(avisoArchivosNoSubidos(["a.pdf", "b.pdf", "c.pdf", "d.pdf", "e.pdf"]), /5 archivos.*y 2 más/);
  });
});
