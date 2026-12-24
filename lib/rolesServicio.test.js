// Pruebas del rol de servicio de una fecha. Personas inventadas.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { periodoDelRol, fechaDelNombre, rolCorrespondeA, rolParaFecha, fechaCorrectaDelRol, comoFiguraEnRol } from "./rolesServicio.js";

const ENCABEZADO = "ROL DE SERVICIO DEL PERSONAL PNP DE LA COMISARIA PNP VENTANILLA - REGPOL CALLAO";
const texto = (periodo, resto = "") => `${ENCABEZADO} ${periodo} (07:00 A 07:00 HRS.) ${resto}`;

describe("periodo que dice el documento", () => {
  test("lee el encabezado con y sin espacios, con año de dos o cuatro cifras", () => {
    assert.deepEqual(periodoDelRol(texto("DEL 08OCT26 AL 09OCT26")), { inicio: "2026-10-08", fin: "2026-10-09" });
    assert.deepEqual(periodoDelRol(texto("DEL 08 OCT 2026 AL 09 OCT 2026")), { inicio: "2026-10-08", fin: "2026-10-09" });
    assert.deepEqual(periodoDelRol(texto("DEL 31DIC26\nAL 01ENE27")), { inicio: "2026-12-31", fin: "2027-01-01" });
    assert.deepEqual(periodoDelRol(texto("DEL 30SEP26 AL 01OCT26")), { inicio: "2026-09-30", fin: "2026-10-01" });
  });
  test("no confunde unas vacaciones o un descanso médico con el periodo del rol", () => {
    const t = `12 S3 PNP SALAZAR ORTEGA Ana DEL 08SET2026 AL 13SET2026 VACACIONES ${texto("DEL 10SET26 AL 11SET26")}`;
    assert.deepEqual(periodoDelRol(t), { inicio: "2026-09-10", fin: "2026-09-11" });
    assert.equal(periodoDelRol("S3 PNP SALAZAR ORTEGA Ana DEL 08SET2026 AL 13SET2026 VACACIONES"), null);
  });
  test("si no se lee o la fecha no existe, null", () => {
    assert.equal(periodoDelRol(""), null);
    assert.equal(periodoDelRol(undefined), null);
    assert.equal(periodoDelRol(texto("DEL 31FEB26 AL 01MAR26")), null);
    assert.equal(periodoDelRol(texto("DEL 09OCT26 AL 08OCT26")), null);
  });
});

describe("el día que dice el nombre del archivo", () => {
  const HOY = "2026-12-23";
  test("con las formas en que llegan los roles", () => {
    for (const [nombre, dia] of [
      ["19- ROL DE SERVICIO DEL 19 DE SET CPNP VENTANILLA - NUEVO.pdf", "2026-09-19"],
      ["22- ROL DE SERVICIO DEL 22 DE SET CPNP VENTANILLA - NUEVO (2).pdf", "2026-09-22"],
      ["18- ROL DE SERVICIO DEL 18SET26 CPNP VENTANILLA - NUEVO (1).pdf", "2026-09-18"],
      ["02- ROL_DE_SERVICIO_02DIC26_CPNP_VENTANILLA.pdf", "2026-12-02"],
      ["30- ROL DE SERVICIOS DEL 30NOV2026.pdf", "2026-11-30"],
      ["04- 2026-12-04 ROL DE SERVICIO.pdf", "2026-12-04"],
      ["rol 10-09-2026.jpg", "2026-09-10"],
      ["Rol del 1 de setiembre de 2026.pdf", "2026-09-01"],
      ["ROL 5 SEPTIEMBRE.pdf", "2026-09-05"],
    ]) assert.equal(fechaDelNombre(nombre, HOY), dia, nombre);
  });
  test("sin año, el que corresponde: el rol de fin de año se sube también en enero", () => {
    assert.equal(fechaDelNombre("31- ROL DEL 31 DE DIC.pdf", "2027-01-04"), "2026-12-31");
    assert.equal(fechaDelNombre("01- ROL DEL 01 DE ENE.pdf", "2026-12-31"), "2027-01-01");
    assert.equal(fechaDelNombre("15- ROL DEL 15 DE JUN.pdf", HOY), "2026-06-15", "no un junio que todavía no llega");
  });
  test("si no lo dice, o ese día no existe, null", () => {
    for (const nombre of ["rol de servicio.pdf", "ROL 10 MARTES.pdf", "ROL DEL 31 DE SET.pdf", "scan0012.pdf", "", undefined]) {
      assert.equal(fechaDelNombre(nombre, HOY), null, String(nombre));
    }
  });
});

describe("rol de servicio de una fecha", () => {
  const dia5 = { id: "5", fecha: "2026-09-05", fecha_fin: "2026-09-06" };
  const dia6 = { id: "6", fecha: "2026-09-06", fecha_fin: "2026-09-07" };

  test("el último día ya es del rol siguiente: a las 07:00 hay relevo", () => {
    assert.equal(rolParaFecha([dia5, dia6], "2026-09-06", "07:00").id, "6");
    assert.equal(rolParaFecha([dia6, dia5], "2026-09-06").id, "6");
    // Sin el rol del 6 no se toma el del 5: daría el puesto del día anterior.
    assert.equal(rolParaFecha([dia5], "2026-09-06", "07:00"), null);
    assert.equal(rolParaFecha([dia5], "2026-09-06"), null);
  });
  test("la madrugada, antes del relevo, sigue siendo del rol que empezó la víspera", () => {
    assert.equal(rolParaFecha([dia5, dia6], "2026-09-06", "03:30").id, "5");
    assert.equal(rolParaFecha([dia5, dia6], "2026-09-06", "06:45").id, "6", "la formación previa al relevo es la del turno que entra");
  });
  test("un rol de un solo día cubre ese día completo", () => {
    const suelto = { id: "s", fecha: "2026-09-09", fecha_fin: null };
    assert.equal(rolParaFecha([suelto], "2026-09-09", "07:00").id, "s");
    assert.equal(rolParaFecha([suelto], "2026-09-10"), null);
  });
  test("un rol de varios días, si no se puede leer el documento, cubre los intermedios", () => {
    const varios = { id: "v", fecha: "2026-09-05", fecha_fin: "2026-09-08" };
    assert.equal(rolCorrespondeA(varios, "2026-09-06"), true);
    assert.equal(rolCorrespondeA(varios, "2026-09-07"), true);
    assert.equal(rolCorrespondeA(varios, "2026-09-08"), false);
    assert.equal(rolCorrespondeA(varios, "2026-09-04"), false);
  });

  // Caso real: el rol del 8 de octubre se subió con fecha 8 de enero.
  const malFechado = { id: "mal", fecha: "2026-01-08", fecha_fin: "2026-10-09", texto_extraido: texto("DEL 08OCT26 AL 09OCT26") };
  test("un rol subido con el mes equivocado no cubre nueve meses", () => {
    assert.equal(rolParaFecha([malFechado], "2026-05-20"), null);
    assert.equal(rolParaFecha([malFechado], "2026-01-08"), null);
    assert.equal(rolParaFecha([malFechado], "2026-10-08", "07:00").id, "mal", "sirve para el día que dice el documento");
    assert.equal(fechaCorrectaDelRol(malFechado), "2026-10-08");
  });
  test("si el mismo rol está dos veces, manda el que tiene bien la fecha", () => {
    const bien = { ...malFechado, id: "bien", fecha: "2026-10-08" };
    assert.equal(rolParaFecha([malFechado, bien], "2026-10-08").id, "bien");
    assert.equal(fechaCorrectaDelRol(bien), null);
  });
  test("sin rol, sin fecha o sin texto no falla", () => {
    assert.equal(rolParaFecha([], "2026-09-06"), null);
    assert.equal(rolParaFecha(undefined, "2026-09-06"), null);
    assert.equal(rolParaFecha([dia5], ""), null);
    assert.equal(rolCorrespondeA(null, "2026-09-06"), false);
    assert.equal(fechaCorrectaDelRol(dia5), null);
    assert.equal(fechaCorrectaDelRol(null), null);
  });
});

describe("cómo figura la persona en el rol", () => {
  const rol = {
    texto_extraido: texto("DEL 10SET26 AL 11SET26",
      "36 S3 PNP SALAZAR ORTEGA Ana VIGILANTE DE PUERTA / PUESTO COCHERA 37 S2 PNP QUIÑÓNEZ ROCA Luis PATRULLAJE INTEGRADO "
      + "NOVEDADES PERSONAL PNP FALTOS AL SERVICO 98 S3 PNP PEREZ QUISPE JUAN CARLOS FALTO DESDE EL 09SET26 "
      + "99 S3 PNP LOPEZ RAMOS MARIA NOTA INFORMATIVA N° 900001 DE FECHA 09SET2026 MOTOCICLETAS INOP: PL-1 (NOTA INFORMATIVA 1)"),
  };
  test("el rubro de faltos se reconoce por lo que dice su fila", () => {
    assert.equal(comoFiguraEnRol(rol, "PEREZ QUISPE"), "falto");
    assert.equal(comoFiguraEnRol(rol, "López Ramos"), "falto");
  });
  test("quien tiene puesto asignado no figura como falto, aunque la fila siguiente lo diga", () => {
    assert.equal(comoFiguraEnRol(rol, "SALAZAR ORTEGA"), "otro");
    assert.equal(comoFiguraEnRol(rol, "QUIÑONEZ ROCA"), "otro");
  });
  test("si no está, o el rol no tiene texto, lo dice", () => {
    assert.equal(comoFiguraEnRol(rol, "MENDOZA RAMOS"), "no_figura");
    assert.equal(comoFiguraEnRol(rol, ""), "no_figura");
    assert.equal(comoFiguraEnRol({ fecha: "2026-09-10" }, "PEREZ QUISPE"), "sin_texto");
  });
});
