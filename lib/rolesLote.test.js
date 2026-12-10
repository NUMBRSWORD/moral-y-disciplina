// Pruebas de la subida de roles de servicio en lote (reconocer la fecha sola).
// Los textos imitan la forma de un rol real con personas inventadas: este
// repositorio es público.

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  fechaValida,
  esFechaIso,
  fechasEnTexto,
  periodoDelEncabezado,
  fechaDelNombre,
  detectarFechaRol,
  necesitaIA,
  revisarLote,
  filasParaGuardar,
} from "./rolesLote.js";

const rol = (cabecera, novedades = "") => `
"AÑO DE LA ESPERANZA Y EL FORTALECIMIENTO DE LA DEMOCRACIA"
REGION POLICIAL CALLAO - DIVOPUS 3 - COMISARIA PNP VENTANILLA
Ventanilla, 09 de setiembre de 2026
${cabecera}
N° GRADO PNP APELLIDOS Nombres PUESTO O SERVICIO ASIGNADO
1 S2 PNP 31000001 PEREZ QUISPE Juan OFICIAL DE PATRULLAJE SECTOR: 3 Y 5
2 S3 PNP 31000002 ROJAS LIMA Ana SECCION DE FAMILIA
NOVEDADES
PERSONAL PNP FALTOS AL SERVICIO
OTROS
${novedades}
`;

describe("fechas sueltas", () => {
  test("solo acepta fechas reales de calendario", () => {
    assert.equal(fechaValida(26, 9, 10), "2026-09-10");
    assert.equal(fechaValida(2026, 2, 29), null);
    assert.equal(fechaValida(2028, 2, 29), "2028-02-29");
    assert.equal(fechaValida(1999, 1, 1), null);
    assert.ok(esFechaIso("2026-12-01"));
    assert.ok(!esFechaIso("2026-13-01"));
    assert.ok(!esFechaIso(""));
  });

  test("lee las formas habituales", () => {
    const f = (t) => fechasEnTexto(t).map((x) => x.fecha);
    assert.deepEqual(f("DEL 10SET26 AL 11SET26"), ["2026-09-10", "2026-09-11"]);
    assert.deepEqual(f("10 SET 2026"), ["2026-09-10"]);
    assert.deepEqual(f("10 de setiembre del 2026"), ["2026-09-10"]);
    assert.deepEqual(f("01 de diciembre de 2026"), ["2026-12-01"]);
    assert.deepEqual(f("10/09/2026"), ["2026-09-10"]);
    assert.deepEqual(f("2026-09-10"), ["2026-09-10"]);
    assert.deepEqual(f("05 0CT 26"), ["2026-10-05"], "cero por O del OCR");
  });

  test("no confunde números que no son fechas", () => {
    assert.deepEqual(fechasEnTexto("PAT. TMP-3096 CIP 31000001"), []);
  });
});

describe("encabezado del rol", () => {
  test("toma el periodo DEL ... AL ...", () => {
    const t = rol("ROL DE SERVICIO DIARIO DEL 10SET26 AL 11SET26 (07:00 A 07:00 HRS.)");
    assert.deepEqual(periodoDelEncabezado(t), { inicio: "2026-09-10", fin: "2026-09-11" });
    assert.equal(necesitaIA(t), false);
  });

  test("no toma la fecha de la firma como fecha del rol", () => {
    const t = rol("ROL DE SERVICIO DIARIO");
    assert.equal(periodoDelEncabezado(t), null);
    assert.equal(necesitaIA(t), true);
  });

  test("no toma un periodo de vacaciones de las novedades", () => {
    const t = rol("ROL DE SERVICIO DIARIO",
      "S2 PNP GARCIA SOTO Luis CINCO (05) DIAS DEL 08SET2026 AL 13SET2026 VACACIONES");
    assert.equal(periodoDelEncabezado(t), null);
  });

  test("descarta periodos imposibles", () => {
    assert.equal(periodoDelEncabezado("ROL DEL 11SET26 AL 10SET26"), null);
    assert.equal(periodoDelEncabezado("ROL DEL 01ENE26 AL 30JUN26"), null);
  });
});

describe("nombre del archivo", () => {
  test("lee la fecha del nombre", () => {
    assert.equal(fechaDelNombre("2026-12-01.pdf"), "2026-12-01");
    assert.equal(fechaDelNombre("ROL 01DIC26.pdf"), "2026-12-01");
    assert.equal(fechaDelNombre("rol_01-12-2026.jpg"), "2026-12-01");
    assert.equal(fechaDelNombre("20261201_rol.pdf"), "2026-12-01");
    assert.equal(fechaDelNombre("escaneo.pdf"), null);
  });
});

describe("detectarFechaRol", () => {
  const conEncabezado = rol("ROL DE SERVICIO DIARIO DEL 01DIC26 AL 02DIC26 (07:00 A 07:00 HRS.)");

  test("el encabezado manda sobre la IA y el nombre", () => {
    assert.deepEqual(
      detectarFechaRol({ texto: conEncabezado, nombre: "2026-11-30.pdf", ia: { fecha_rol_inicio: "2026-11-29" } }),
      { fecha: "2026-12-01", fechaFin: "2026-12-02", origen: "encabezado" });
  });

  test("sin encabezado legible, usa la IA", () => {
    assert.deepEqual(
      detectarFechaRol({ texto: "ruido", nombre: "2026-11-30.pdf", ia: { fecha_rol_inicio: "2026-12-03", fecha_rol_fin: "2026-12-04" } }),
      { fecha: "2026-12-03", fechaFin: "2026-12-04", origen: "ia" });
  });

  test("ignora un fin de la IA que no tiene sentido", () => {
    assert.equal(detectarFechaRol({ texto: "", ia: { fecha_rol_inicio: "2026-12-03", fecha_rol_fin: "2026-12-03" } }).fechaFin, null);
    assert.equal(detectarFechaRol({ texto: "", ia: { fecha_rol_inicio: "2026-12-03", fecha_rol_fin: "2026-11-01" } }).fechaFin, null);
  });

  test("ignora una IA con fecha mal escrita y cae al nombre", () => {
    assert.deepEqual(
      detectarFechaRol({ texto: "", nombre: "ROL 05DIC26.pdf", ia: { fecha_rol_inicio: "10SET26" } }),
      { fecha: "2026-12-05", fechaFin: null, origen: "nombre" });
  });

  test("sin nada, queda sin fecha", () => {
    assert.deepEqual(detectarFechaRol({ texto: "", nombre: "escaneo.pdf", ia: null }),
      { fecha: null, fechaFin: null, origen: null });
  });
});

describe("revisarLote", () => {
  test("marca listos, reemplazos, repetidos, sin fecha y errores", () => {
    const r = revisarLote([
      { nombre: "a.pdf", fecha: "2026-12-01" },
      { nombre: "b.pdf", fecha: "2026-12-02" },
      { nombre: "c.pdf", fecha: "2026-12-03" },
      { nombre: "d.pdf", fecha: "2026-12-03" },
      { nombre: "e.pdf", fecha: null },
      { nombre: "f.pdf", fecha: "2026-12-04", error: "No se pudo leer el archivo." },
    ], ["2026-12-02"]);
    assert.deepEqual(r.map((f) => f.estado), ["listo", "reemplaza", "repetido", "repetido", "sin_fecha", "error"]);
    assert.deepEqual(filasParaGuardar(r).map((f) => f.nombre), ["a.pdf", "b.pdf"]);
  });

  test("una fila con error no cuenta como repetida de otra", () => {
    const r = revisarLote([
      { nombre: "a.pdf", fecha: "2026-12-01" },
      { nombre: "b.pdf", fecha: "2026-12-01", error: "x" },
    ]);
    assert.deepEqual(r.map((f) => f.estado), ["listo", "error"]);
  });
});
