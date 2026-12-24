// Pruebas de las funciones que arman los datos de cada documento legal
// (construirDatos*). Son el código de mayor riesgo del proyecto: un error
// aquí sale impreso en una Orden de Sanción firmada.
//
// Corre con: node --test lib/
// Estas funciones NO tocan red ni DOM: las dependencias pesadas de .docx
// (PizZip, docxtemplater, file-saver) se cargan de forma perezosa solo
// dentro de renderizar*/generar* -- ver lib/docxDeps.js.

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { construirDatosImputacion } from "./imputacion.js";
import { construirDatosActaNoDescargo, puedeGenerarActaNoDescargo, testigoPorCompletar } from "./actaNoDescargo.js";
import { construirDatosOrdenSancion, buildCasoConcreto, puedeGenerarOrdenSancion, faltaParaOrdenSancion } from "./ordenSancion.js";
import { construirDatosArchivoLeve, puedeGenerarArchivoLeve } from "./archivoLeve.js";

const EFECTIVOS = [
  { cip: "400001", apellidos_nombres: "RIOS PAREDES, DIEGO MARTIN", grado: "TENIENTE PNP", dni: "11111111" },
  { cip: "30000001", apellidos_nombres: "MENDOZA RAMOS, CARLOS", grado: "ST3", dni: "22222222" },
];
// El testigo de siempre, como lo entrega la función `testigo-acta`: su ficha del padrón, sin coma.
const TESTIGO = { cip: "30000009", apellidos_nombres: "MUESTRA INVENTADA OSCAR LUIS", grado: "S2 PNP", dni: "33333333" };

// L21, con descargo presentado.
const NOTA = {
  grado: "ST3",
  apellidos: "MENDOZA RAMOS",
  nombres: "CARLOS",
  codigo_infraccion: "L21",
  fecha_falta: "2026-08-10",
  hora_falta: "08:00",
  numero_nota_falta: "123",
  fecha_reincorporacion: "2026-08-10",
  hora_reincorporacion: "20:00",
  numero_nota_reincorporacion: "124",
  imputacion_generada_at: "2026-08-12T12:00:00.000Z",
  fecha_descargo: "2026-08-14",
  oficial_constato: "TNTE RIOS PAREDES Diego",
};

describe("construirDatosImputacion", () => {
  test("investigado en formato 'Grado PNP Nombres APELLIDOS'", () => {
    const d = construirDatosImputacion(NOTA, EFECTIVOS);
    assert.equal(d.investigado_completo, "ST3 PNP Carlos MENDOZA RAMOS");
  });
  test("el sello del superior usa nombres en título y apellidos en mayúsculas", () => {
    const d = construirDatosImputacion(NOTA, EFECTIVOS);
    assert.match(d.superior_completo, /^TENIENTE PNP Diego Martin RIOS PAREDES\.?$/);
    assert.equal(d.oficial_nombre_completo, "Diego Martin RIOS PAREDES");
  });
  test("cita el código con guion y su texto normativo", () => {
    const d = construirDatosImputacion(NOTA, EFECTIVOS);
    assert.match(d.codigo_infraccion_texto, /^L-21 \(.+\)\.$/);
  });
  test("lanza error si el oficial que constató no está en Efectivos", () => {
    assert.throws(() => construirDatosImputacion(NOTA, []), /no se pudo ubicar|Efectivos/i);
  });
  test("incluye el puesto del rol en la descripción del hecho cuando existe", () => {
    const sin = construirDatosImputacion(NOTA, EFECTIVOS);
    assert.doesNotMatch(sin.descripcion_hecho, /en el servicio de/);
    const con = construirDatosImputacion({ ...NOTA, puesto_rol: "SECCION DE FAMILIA" }, EFECTIVOS);
    assert.match(con.descripcion_hecho, /rol de servicio de la Comisaría PNP Ventanilla en el servicio de SECCION DE FAMILIA,/);
  });
});

describe("construirDatosOrdenSancion", () => {
  const seleccion = {
    tercioValue: "2",
    analisisTexto: "Se evalúa el descargo del ST1 PNP MENDOZA RAMOS Carlos y se concluye...",
    descargoTexto: "MENDOZA RAMOS Carlos sostiene que presentó certificado.",
  };

  test("el hecho es solo el caso concreto, sin anteponer ni duplicar la infracción", () => {
    const d = construirDatosOrdenSancion(NOTA, EFECTIVOS, seleccion);
    assert.equal(d.hecho_completo, buildCasoConcreto(NOTA));
    assert.doesNotMatch(d.hecho_completo, /CASO CONCRETO:/);
    assert.ok(!d.hecho_completo.trimStart().startsWith('"'));
  });
  test("el código y su texto normativo van aparte, en codigo_texto", () => {
    const d = construirDatosOrdenSancion(NOTA, EFECTIVOS, seleccion);
    assert.match(d.codigo_texto, /^L-21 \(.+\)\.$/);
  });
  test("normaliza las menciones al investigado dentro del análisis y del descargo", () => {
    const d = construirDatosOrdenSancion(NOTA, EFECTIVOS, seleccion);
    assert.match(d.analisis_texto, /Carlos MENDOZA RAMOS/);
    assert.doesNotMatch(d.analisis_texto, /MENDOZA RAMOS Carlos/);
    assert.match(d.descargo_texto, /Carlos MENDOZA RAMOS/);
  });
  test("la firma del superior conserva el formato de sello", () => {
    const d = construirDatosOrdenSancion(NOTA, EFECTIVOS, seleccion);
    assert.equal(d.signer_nombre, "Diego Martin RIOS PAREDES");
  });
  test("la decisión sanciona al investigado con su CIP y el tercio elegido", () => {
    const d = construirDatosOrdenSancion(NOTA, EFECTIVOS, seleccion);
    assert.match(d.decision_texto, /SANCIONAR al ST3 PNP Carlos MENDOZA RAMOS/);
    assert.match(d.decision_texto, /CIP N° 30000001/);
  });
  test("lanza error si falta el análisis y evaluación", () => {
    assert.throws(
      () => construirDatosOrdenSancion(NOTA, EFECTIVOS, { ...seleccion, analisisTexto: "   " }),
      /Análisis y Evaluación/i,
    );
  });
  test("si la nota trae puesto_rol, la narrativa lo precisa; si no, queda genérica", () => {
    const gen = construirDatosOrdenSancion(NOTA, EFECTIVOS, seleccion);
    assert.match(gen.hecho_completo, /según el rol de servicio de la Comisaría PNP Ventanilla para el turno/);
    const conPuesto = construirDatosOrdenSancion({ ...NOTA, puesto_rol: "PATRULLAJE A PIE - SECTOR 3" }, EFECTIVOS, seleccion);
    assert.match(conPuesto.hecho_completo, /en el servicio de PATRULLAJE A PIE - SECTOR 3 para el turno/);
  });
  test("usa investigado_cip de la nota sin necesitar al investigado en el padrón", () => {
    // Un oficial no-admin ya no recibe el padrón completo; el CIP del
    // investigado viaja en la propia nota.
    const notaConCip = { ...NOTA, investigado_cip: "77777777" };
    const soloOficial = EFECTIVOS.filter((e) => e.cip !== "30000001");
    const d = construirDatosOrdenSancion(notaConCip, soloOficial, seleccion);
    assert.match(d.decision_texto, /CIP N° 77777777/);
  });
  test("sin investigado_cip y sin el investigado en el padrón, lanza error claro", () => {
    const soloOficial = EFECTIVOS.filter((e) => e.cip !== "30000001");
    assert.throws(
      () => construirDatosOrdenSancion(NOTA, soloOficial, seleccion),
      /No se pudo determinar el CIP/i,
    );
  });
});

describe("construirDatosArchivoLeve / puedeGenerarArchivoLeve", () => {
  const seleccion = { motivoTexto: "no se ubica en el sistema una nota que acredite el hecho imputado con certeza.", resolucionNumero: "N° 001-2026-COMVENT-A" };

  test("true cuando hay descargo y no hay Orden de Sanción generada", () => {
    assert.equal(puedeGenerarArchivoLeve(NOTA, EFECTIVOS), true);
  });
  test("false sin descargo -- es la condición explícita del usuario, no solo cualquier caso leve", () => {
    assert.equal(puedeGenerarArchivoLeve({ ...NOTA, fecha_descargo: null }, EFECTIVOS), false);
  });
  test("false si ya hay una Orden de Sanción generada -- mutuamente excluyente", () => {
    assert.equal(puedeGenerarArchivoLeve({ ...NOTA, orden_sancion_generada_at: "2026-08-15T00:00:00Z" }, EFECTIVOS), false);
  });
  test("el hecho es el mismo que arma buildCasoConcreto -- no se inventa un segundo relato", () => {
    const d = construirDatosArchivoLeve(NOTA, EFECTIVOS, seleccion);
    // Sin su punto final: en la plantilla sigue «; notificado el …».
    assert.equal(`${d.hecho_completo}.`, buildCasoConcreto(NOTA));
  });
  test("el motivo queda bien escrito en medio de la frase «se puede colegir que …; por lo que»", () => {
    const motivo = (motivoTexto) => construirDatosArchivoLeve(NOTA, EFECTIVOS, { ...seleccion, motivoTexto }).motivo_archivo;
    assert.equal(motivo("El administrado acreditó su permiso.\nNo hubo ausencia. "), "el administrado acreditó su permiso.\nNo hubo ausencia");
    assert.equal(motivo("Que no hubo ausencia."), "no hubo ausencia");
    assert.equal(motivo("ELECTRICISTA de turno, no vigilante;"), "ELECTRICISTA de turno, no vigilante");
    assert.equal(motivo("Diego no estaba nombrado"), "Diego no estaba nombrado");
  });
  test("cita el código imputado con guion, igual que la Orden de Sanción", () => {
    const d = construirDatosArchivoLeve(NOTA, EFECTIVOS, seleccion);
    assert.equal(d.codigo_imputado, "L-21");
  });
  test("normaliza las menciones al investigado dentro del motivo", () => {
    const d = construirDatosArchivoLeve({ ...NOTA }, EFECTIVOS, { ...seleccion, motivoTexto: "MENDOZA RAMOS Carlos no presentó ausencia injustificada según el descargo." });
    assert.match(d.motivo_archivo, /Carlos MENDOZA RAMOS/);
    assert.doesNotMatch(d.motivo_archivo, /MENDOZA RAMOS Carlos/);
  });
  test("la firma es una sola persona (el sancionador), igual que la Orden de Sanción", () => {
    const d = construirDatosArchivoLeve(NOTA, EFECTIVOS, seleccion);
    assert.equal(d.signer_nombre, "Diego Martin RIOS PAREDES");
  });
  test("lanza error si falta el motivo del archivo", () => {
    assert.throws(
      () => construirDatosArchivoLeve(NOTA, EFECTIVOS, { ...seleccion, motivoTexto: "  " }),
      /motivo/i,
    );
  });
  test("lanza error si falta el N.º de Resolución", () => {
    assert.throws(
      () => construirDatosArchivoLeve(NOTA, EFECTIVOS, { ...seleccion, resolucionNumero: "" }),
      /Resolución/,
    );
  });
  test("lanza error si ya hay una Orden de Sanción generada", () => {
    assert.throws(
      () => construirDatosArchivoLeve({ ...NOTA, orden_sancion_generada_at: "2026-08-15T00:00:00Z" }, EFECTIVOS, seleccion),
      /Orden de Sanción/,
    );
  });
  test("lanza error si no hay descargo", () => {
    assert.throws(
      () => construirDatosArchivoLeve({ ...NOTA, fecha_descargo: null }, EFECTIVOS, seleccion),
      /descargo/i,
    );
  });
});

describe("construirDatosActaNoDescargo", () => {
  const NOTA_SIN_DESCARGO = { ...NOTA, fecha_descargo: null };

  test("separa apellidos (mayúsculas) y nombres (título) de investigado y superior", () => {
    const d = construirDatosActaNoDescargo(NOTA_SIN_DESCARGO, EFECTIVOS, TESTIGO);
    assert.equal(d.investigado_apellidos, "MENDOZA RAMOS");
    assert.equal(d.investigado_nombres, "Carlos");
    assert.equal(d.superior_apellidos, "RIOS PAREDES");
    assert.equal(d.superior_nombres, "Diego Martin");
  });
  test("completa CIP y DNI del investigado desde Efectivos", () => {
    const d = construirDatosActaNoDescargo(NOTA_SIN_DESCARGO, EFECTIVOS);
    assert.equal(d.investigado_cip, "30000001");
    assert.equal(d.investigado_dni, "22222222");
  });
  test("lanza error si no ubica al investigado en Efectivos ni la nota trae su CIP/DNI", () => {
    assert.throws(
      () => construirDatosActaNoDescargo({ ...NOTA_SIN_DESCARGO, apellidos: "PEREZ", nombres: "JUAN" }, EFECTIVOS),
      /no se pudo determinar|cip\/dni/i,
    );
  });

  const testigoEnBlanco = (acta) => {
    for (const campo of ["grado", "apellidos", "nombres", "cip", "dni"]) assert.match(acta[`testigo_${campo}`], /^_+$/, campo);
  };

  test("el testigo es el que entrega el servidor, escrito como los demás", () => {
    const d = construirDatosActaNoDescargo(NOTA_SIN_DESCARGO, EFECTIVOS, TESTIGO);
    assert.equal(testigoPorCompletar(NOTA_SIN_DESCARGO, EFECTIVOS, TESTIGO), "");
    assert.deepEqual([d.testigo_grado, d.testigo_apellidos, d.testigo_nombres, d.testigo_cip, d.testigo_dni],
      ["S2", "MUESTRA INVENTADA", "Oscar Luis", "30000009", "33333333"]);
  });
  test("si sus datos no llegan, el acta sale igual: con su lugar en blanco y diciéndolo", () => {
    for (const nada of [null, undefined, {}]) {
      assert.match(testigoPorCompletar(NOTA_SIN_DESCARGO, EFECTIVOS, nada), /No se pudieron traer/);
      testigoEnBlanco(construirDatosActaNoDescargo(NOTA_SIN_DESCARGO, EFECTIVOS, nada));
    }
  });
  test("el testigo de siempre no firma dos veces: si es parte del caso, su lugar sale en blanco", () => {
    const suya = { ...NOTA_SIN_DESCARGO, oficial_constato_cip: TESTIGO.cip };
    const acta = construirDatosActaNoDescargo(suya, [...EFECTIVOS, TESTIGO], TESTIGO);
    assert.match(testigoPorCompletar(suya, [...EFECTIVOS, TESTIGO], TESTIGO), /parte de este caso/);
    assert.equal(acta.superior_cip, TESTIGO.cip);
    testigoEnBlanco(acta);

    const investigado = { ...NOTA_SIN_DESCARGO, investigado_cip: TESTIGO.cip, investigado_dni: TESTIGO.dni };
    assert.match(testigoPorCompletar(investigado, EFECTIVOS, TESTIGO), /parte de este caso/);
    testigoEnBlanco(construirDatosActaNoDescargo(investigado, EFECTIVOS, TESTIGO));
  });

  // El oficial que no es administrador solo recibe, del padrón, su propia
  // ficha (RLS de `efectivos`): si el investigado es otra persona, su fila NO
  // llega en `efectivos`. La nota ya trae `investigado_cip`/`investigado_dni`
  // guardados (ver ordenSancion.js) -- deben usarse en vez de exigir el
  // padrón completo, o esta acta solo se podía generar como administrador.
  describe("con el padrón restringido (como lo ve un oficial no-admin)", () => {
    const SOLO_MI_FICHA = [EFECTIVOS[0]]; // el oficial ve su propia ficha (RIOS PAREDES), no la de MENDOZA RAMOS
    const NOTA_CON_CIP_DNI = { ...NOTA_SIN_DESCARGO, investigado_cip: "30000001", investigado_dni: "22222222" };

    test("puedeGenerarActaNoDescargo es true usando el CIP/DNI de la propia nota", () => {
      assert.equal(puedeGenerarActaNoDescargo(NOTA_CON_CIP_DNI, SOLO_MI_FICHA), true);
    });
    test("sin esos campos en la nota, y sin ver al investigado en Efectivos, no se puede generar", () => {
      assert.equal(puedeGenerarActaNoDescargo(NOTA_SIN_DESCARGO, SOLO_MI_FICHA), false);
    });
    test("construirDatosActaNoDescargo arma el acta igual, sin necesitar la ficha del investigado", () => {
      const d = construirDatosActaNoDescargo(NOTA_CON_CIP_DNI, SOLO_MI_FICHA);
      assert.equal(d.investigado_cip, "30000001");
      assert.equal(d.investigado_dni, "22222222");
      assert.equal(d.investigado_apellidos, "MENDOZA RAMOS"); // viene de la propia nota, no de Efectivos
      assert.equal(d.superior_apellidos, "RIOS PAREDES"); // el superior sí es visible: es el propio oficial
    });
  });
});

describe("faltaParaOrdenSancion", () => {
  test("vacía cuando la Orden ya se puede generar (coincide con puedeGenerarOrdenSancion)", () => {
    assert.equal(puedeGenerarOrdenSancion(NOTA, EFECTIVOS), true);
    assert.deepEqual(faltaParaOrdenSancion(NOTA, EFECTIVOS), []);
  });
  test("dice que solo hay Orden para L21 y L24", () => {
    const faltas = faltaParaOrdenSancion({ ...NOTA, codigo_infraccion: "L10" }, EFECTIVOS);
    assert.equal(faltas.length, 1);
    assert.match(faltas[0], /solo está disponible para L21 y L24 \(este caso es L10\)/);
  });
  test("pide la fecha de notificación cuando falta", () => {
    const nota = { ...NOTA, imputacion_generada_at: null, fecha_descargo: null };
    assert.equal(puedeGenerarOrdenSancion(nota, EFECTIVOS), false);
    assert.deepEqual(faltaParaOrdenSancion(nota, EFECTIVOS), ["La fecha de notificación de la Imputación."]);
  });
  test("nombra al oficial que no está en Efectivos y al investigado sin CIP", () => {
    const faltas = faltaParaOrdenSancion(NOTA, []);
    assert.equal(faltas.length, 2);
    assert.match(faltas[0], /TNTE RIOS PAREDES Diego/);
    assert.match(faltas[1], /investigado/);
  });
  test("con el CIP en la nota no exige al investigado en Efectivos", () => {
    assert.deepEqual(faltaParaOrdenSancion({ ...NOTA, investigado_cip: "30000001" }, [EFECTIVOS[0]]), []);
  });
});