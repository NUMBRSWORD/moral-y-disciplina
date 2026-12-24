// Pruebas de la subida de varios roles a la vez. Todo inventado.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { ORIGEN_DE_LA_FECHA, fechaDelArchivo, revisarLote, seGuarda } from "./rolesLote.js";

const HOY = "2026-12-23";
const texto = (periodo, resto = "") => `ROL DE SERVICIO DE LA COMISARIA DE PRUEBA ${periodo} (07:00 A 07:00 HRS.) ${resto}`;
const DIA10 = texto("DEL 10DIC26 AL 11DIC26");

describe("de qué día es cada archivo", () => {
  const leer = (datos) => fechaDelArchivo({ hoy: HOY, texto: "", nombre: "rol.pdf", ...datos });

  test("manda el documento, aunque la IA o el nombre digan otra cosa; si el nombre dice otro día, se avisa", () => {
    assert.deepEqual(leer({ texto: DIA10, nombre: "10- ROL DEL 10 DE DIC.pdf" }), { fecha: "2026-12-10", fechaFin: "2026-12-11", origen: "documento", otroDia: null });
    assert.deepEqual(leer({ texto: DIA10, nombre: "ROL DEL 12 DE DIC.pdf", ia: { fecha_rol_inicio: "2026-01-10" } }),
      { fecha: "2026-12-10", fechaFin: "2026-12-11", origen: "documento", otroDia: "2026-12-12" });
  });
  test("sin documento legible, la IA; y sin ella, el nombre del archivo", () => {
    const nombre = "10- ROL DEL 10 DE DIC.pdf";
    assert.deepEqual(leer({ nombre, ia: { fecha_rol_inicio: "2026-12-10", fecha_rol_fin: "2026-12-11" } }),
      { fecha: "2026-12-10", fechaFin: "2026-12-11", origen: "ia", otroDia: null });
    assert.equal(leer({ nombre, ia: { fecha_rol_inicio: "2026-10-10" } }).otroDia, "2026-12-10", "la IA leyó otro mes");
    assert.deepEqual(leer({ nombre, ia: null }), { fecha: "2026-12-10", fechaFin: null, origen: "nombre", otroDia: null });
    assert.deepEqual(leer({ ia: { fecha_rol_inicio: null } }), { fecha: null, fechaFin: null, origen: "", otroDia: null });
  });
  test("una respuesta imposible de la IA no se toma", () => {
    for (const mala of ["2026-02-31", "0026-12-10", "10/12/2026", "", 20261210]) assert.equal(leer({ ia: { fecha_rol_inicio: mala } }).fecha, null, String(mala));
    // Un «rol» de nueve meses es una mala lectura del último día.
    assert.equal(leer({ ia: { fecha_rol_inicio: "2026-01-10", fecha_rol_fin: "2026-10-11" } }).fechaFin, null);
    assert.equal(leer({ ia: { fecha_rol_inicio: "2026-01-10", fecha_rol_fin: "2026-01-09" } }).fechaFin, null);
  });
  test("cada origen tiene su explicación, y lo que no dice el documento pide verificarlo", () => {
    assert.doesNotMatch(ORIGEN_DE_LA_FECHA.documento, /verifíquelo/);
    for (const o of ["ia", "nombre"]) assert.match(ORIGEN_DE_LA_FECHA[o], /verifíquelo/);
  });
});

describe("qué se hará con cada archivo", () => {
  const fila = (nombre, fecha, contenido = nombre) => ({ nombre, fecha, texto: contenido });
  const estados = (filas, guardados) => revisarLote(filas, guardados).map((f) => f.estado);

  test("días distintos: se guardan todos", () => {
    const filas = revisarLote([fila("a", "2026-12-10"), fila("b", "2026-12-11")]);
    assert.deepEqual(filas.map((f) => [f.estado, f.motivo]), [["listo", ""], ["listo", ""]]);
    assert.ok(filas.every(seGuarda));
  });
  test("dos distintos del mismo día: ninguno hasta que la persona quite uno", () => {
    const filas = revisarLote([fila("a", "2026-12-10"), fila("b", "2026-12-10"), fila("c", "2026-12-11")]);
    assert.deepEqual(filas.map((f) => f.estado), ["repetido", "repetido", "listo"]);
    assert.match(filas[0].motivo, /quite el que no corresponda/);
    assert.deepEqual(estados(filas.slice(1)), ["listo", "listo"]);
  });
  test("el mismo rol dos veces se guarda una sola, aunque cambie el nombre o los espacios", () => {
    const filas = revisarLote([fila("a.pdf", "2026-12-10", DIA10), fila("a (1).pdf", "2026-12-10", `  ${DIA10.replace(/ /g, "\n")} `)]);
    assert.deepEqual(filas.map((f) => f.estado), ["listo", "ya_esta"]);
    assert.match(filas[1].motivo, /«a\.pdf»/);
  });
  test("compara con lo que la base ya tiene ese día", () => {
    const guardados = [{ fecha: "2026-12-10", archivo_nombre: "el de antes.pdf", texto_extraido: DIA10 }];
    const mismo = revisarLote([fila("otra copia.pdf", "2026-12-10", DIA10)], guardados)[0];
    assert.equal(mismo.estado, "ya_esta");
    assert.equal(seGuarda(mismo), false);
    const otro = revisarLote([fila("corregido.pdf", "2026-12-10", texto("DEL 10DIC26 AL 11DIC26", "corregido"))], guardados)[0];
    assert.equal(otro.estado, "reemplaza");
    assert.match(otro.motivo, /el de antes\.pdf/);
    assert.equal(otro.guardado, "el de antes.pdf");
    // Con las dos copias en la lista, la que ya está no estorba a la corregida.
    assert.deepEqual(estados([fila("copia", "2026-12-10", DIA10), fila("corregido", "2026-12-10")], guardados), ["ya_esta", "reemplaza"]);
    assert.deepEqual(estados([fila("de otro día", "2026-12-12")], guardados), ["listo"]);
  });
  test("sin texto no se da por igual: dos fotos que no se leyeron son dos archivos", () => {
    assert.deepEqual(estados([fila("foto1", "2026-12-10", ""), fila("foto2", "2026-12-10", "")]), ["repetido", "repetido"]);
    assert.deepEqual(estados([fila("foto1", "2026-12-10", "")], [{ fecha: "2026-12-10", archivo_nombre: null, texto_extraido: null }]), ["reemplaza"]);
  });
  test("lo que no se pudo leer o no tiene fecha no se guarda ni estorba a lo demás", () => {
    const filas = revisarLote([{ nombre: "x", error: "No se pudo leer." }, fila("y", null), fila("a medio escribir", "0002-12-10"), fila("z", "2026-12-10")]);
    assert.deepEqual(filas.map((f) => f.estado), ["error", "sin_fecha", "sin_fecha", "listo"]);
    assert.equal(filas[0].motivo, "No se pudo leer.");
    assert.equal(filas.filter(seGuarda).length, 1);
  });
  test("no cambia la lista que recibe, y volver a revisarla corrige lo anterior", () => {
    const originales = [fila("a", "2026-12-10"), fila("b", "2026-12-10")];
    const antes = structuredClone(originales);
    const revisadas = revisarLote(originales);
    assert.deepEqual(originales, antes);
    revisadas[1].fecha = "2026-12-11";
    assert.deepEqual(revisarLote(revisadas).map((f) => [f.estado, f.motivo]), [["listo", ""], ["listo", ""]]);
  });
});
