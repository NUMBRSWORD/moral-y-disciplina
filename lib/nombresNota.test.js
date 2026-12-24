// Pruebas de la lectura de personal por texto -- ver lib/nombresNota.js.
// Los nombres son ficticios; el texto reproduce la forma de una reincorporación
// grupal real (lista sin coma entre uno y otro, iniciales sueltas, "y" final).
//
// Corre con: node --test lib/

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { bloqueReincorporados, personalPNPEnTexto, mismoEfectivo, completarCandidatos, buscarReincorporada } from "./nombresNota.js";

// Nótese "Marcos R.P S2 PNP" (sin coma) y el "y" antes del último.
const TEXTO = `NOTA INFORMATIVA N° 202601000002 ASUNTO Ampliación de información sobre reincorporación al servicio del S3 PNP VEGA RIOS Luis
Alberto, S2 PNP CASTRO PAREDES Ana Maria, S3 PNP LUNA ROJAS Marcos R.P S2 PNP MENDOZA RAMOS Carlos Jose, S3 PNP REYES MEDINA
Jorge y S2 PNP GOMEZ PRADO Diego pertenecientes a la CPNP Ventanilla. Siendo las 06:55 horas del 21SET2026, el Comisario de la
CPNP Ventanilla, MAY. PNP TORRES SOTO Mario Enrique, con celular Nro. 900000000, da cuenta que el S3 PNP VEGA RIOS Luis Alberto,
S2 PNP CASTRO PAREDES Ana Maria, S3 PNP LUNA ROJAS Marcos R.P S2 PNP MENDOZA RAMOS Carlos Jose, S3 PNP REYES MEDINA Jorge y S2 PNP
GOMEZ PRADO Diego, se reincorporaron a esta sub unidad PNP a las 07:45 horas del día 21SET2026, quienes se encontraban faltos.
Formulado por S2 LUIS PEREZ SOTO`;

describe("bloqueReincorporados", () => {
  test("toma el párrafo de 'da cuenta que' hasta 'se reincorporaron' y deja fuera a quien firma", () => {
    const b = bloqueReincorporados(TEXTO);
    assert.match(b, /^el S3 PNP VEGA RIOS Luis Alberto/);
    assert.match(b, /GOMEZ PRADO Diego$/);
    assert.doesNotMatch(b, /TORRES SOTO/);
  });
  test("también corta en 'quienes se encontraban'", () => {
    const b = bloqueReincorporados("da cuenta que el S3 PNP VEGA RIOS Luis y S2 PNP GOMEZ PRADO Diego, quienes se encontraban faltos");
    assert.match(b, /GOMEZ PRADO Diego$/);
  });
  test("sin ese párrafo devuelve vacío (no agrega a nadie)", () => {
    assert.equal(bloqueReincorporados("Nota de otro tipo sin la frase esperada"), "");
    assert.equal(bloqueReincorporados(""), "");
  });
});

describe("lista de faltos de la nota", async () => {
  const { faltosEnumerados } = await import("./nombresNota.js");
  const nota = (lista) => `da cuenta que, el ALFZ. PNP CASTRO PAREDES Ana Maria, constató la ausencia física de los siguientes
    efectivos policiales que a continuación se indica: ${lista} II. Al respecto, no se sabe el estado actual del S1 PNP GOMEZ PRADO Diego.`;
  test("lee la lista con números, letras o guiones y no toma a nadie de fuera", () => {
    const esperado = [["S2", "VEGA RIOS", "Luis Alberto"], ["S3", "MORA PINTO", "Marco Alberto"]];
    for (const marcas of [["1.", "2."], ["a)", "b)"], ["-", "-"], ["01.-", "02.-"], ["", ""]]) {
      const lista = `${marcas[0]} S2 PNP VEGA RIOS Luis Alberto ${marcas[1]} S3 PNP MORA PINTO Marco Alberto`;
      assert.deepEqual(faltosEnumerados(nota(lista)).map((p) => [p.grado, p.apellidos, p.nombres]), esperado, marcas[0]);
    }
  });
  test("sin lista no inventa a nadie", () => {
    assert.deepEqual(faltosEnumerados(nota("")), []);
    assert.deepEqual(faltosEnumerados("ASUNTO : Falto al servicio de personal PNP perteneciente a esta Comisaria PNP Ventanilla."), []);
    assert.deepEqual(faltosEnumerados(""), []);
  });
});

describe("personalPNPEnTexto", () => {
  const personas = personalPNPEnTexto(bloqueReincorporados(TEXTO));

  test("encuentra a los 6, incluido el que viene sin coma con iniciales sueltas", () => {
    assert.deepEqual(personas.map((p) => p.apellidos), [
      "VEGA RIOS", "CASTRO PAREDES", "LUNA ROJAS", "MENDOZA RAMOS", "REYES MEDINA", "GOMEZ PRADO",
    ]);
  });
  test("separa nombres e iniciales", () => {
    assert.equal(personas[2].nombres, "Marcos R.P");
    assert.equal(personas[3].nombres, "Carlos Jose");
    assert.equal(personas[0].nombres, "Luis Alberto");
  });
  test("el 'y' antes del último no se cuela en el nombre", () => {
    assert.equal(personas[4].nombres, "Jorge");
    assert.equal(personas[5].grado, "S2");
  });
  test("una coma cierra al efectivo y lo que sigue no es nombre", () => {
    const p = personalPNPEnTexto("S2 PNP GOMEZ PRADO Diego, se reincorporaron a esta unidad");
    assert.deepEqual(p, [{ grado: "S2", apellidos: "GOMEZ PRADO", nombres: "Diego" }]);
  });
  test("acepta ñ y tildes en los apellidos", () => {
    const p = personalPNPEnTexto("S3 PNP PEÑA MUÑOZ Pablo Jose y S3 PNP ÁLVAREZ NÚÑEZ Pedro");
    assert.deepEqual(p.map((x) => x.apellidos), ["PEÑA MUÑOZ", "ÁLVAREZ NÚÑEZ"]);
  });
  test("texto sin ningún 'GRADO PNP' no da nadie", () => {
    assert.deepEqual(personalPNPEnTexto("no hay personal aquí"), []);
    assert.deepEqual(personalPNPEnTexto(undefined), []);
  });
});

describe("mismoEfectivo", () => {
  test("tolera iniciales sueltas en los nombres", () => {
    assert.equal(mismoEfectivo({ apellidos: "LUNA ROJAS", nombres: "Marcos" }, { apellidos: "LUNA ROJAS", nombres: "Marcos R.P" }), true);
  });
  test("ñ y tildes no impiden la coincidencia", () => {
    assert.equal(mismoEfectivo({ apellidos: "PEÑA MUÑOZ", nombres: "Pablo" }, { apellidos: "PENA MUNOZ", nombres: "Pablo Jose" }), true);
  });
  test("mismos apellidos y otro nombre son personas distintas", () => {
    assert.equal(mismoEfectivo({ apellidos: "LUNA ROJAS", nombres: "Marcos" }, { apellidos: "LUNA ROJAS", nombres: "Pedro" }), false);
  });
  test("un apellido suelto nunca coincide con otro más largo", () => {
    assert.equal(mismoEfectivo({ apellidos: "LUNA", nombres: "" }, { apellidos: "LUNA ROJAS", nombres: "" }), false);
  });
  test("todo en MAYÚSCULAS (nombres dentro de apellidos) coincide si contiene los apellidos", () => {
    assert.equal(mismoEfectivo({ apellidos: "LUNA ROJAS MARCOS", nombres: "" }, { apellidos: "LUNA ROJAS", nombres: "Marcos" }), true);
  });
  test("sin apellidos no hay coincidencia", () => {
    assert.equal(mismoEfectivo({ apellidos: "", nombres: "X" }, { apellidos: "", nombres: "X" }), false);
  });
  test("si las dos notas tienen CIP, decide el CIP y no cómo se escribió el nombre", () => {
    const a = { apellidos: "LUNA ROJAS", nombres: "Marcos", investigado_cip: "400001" };
    assert.equal(mismoEfectivo(a, { apellidos: "LUNNA ROJAS", nombres: "Markos", investigado_cip: "400001" }), true);
    assert.equal(mismoEfectivo(a, { ...a, investigado_cip: "400002" }), false);
    assert.equal(mismoEfectivo(a, { apellidos: "LUNA ROJAS", nombres: "Marcos" }), true, "sin CIP en una, por el nombre");
  });
});

describe("completarCandidatos", () => {
  const texto = personalPNPEnTexto(bloqueReincorporados(TEXTO));

  test("agrega a quien la IA se saltó y no duplica a los demás", () => {
    const ia = [
      { grado: "S3", apellidos: "VEGA RIOS", nombres: "Luis Alberto" },
      { grado: "S2", apellidos: "CASTRO PAREDES", nombres: "Ana Maria" },
      { grado: "S2", apellidos: "MENDOZA RAMOS", nombres: "Carlos Jose" },
      { grado: "S3", apellidos: "REYES MEDINA", nombres: "Jorge" },
      { grado: "S2", apellidos: "GOMEZ PRADO", nombres: "Diego" },
    ]; // falta LUNA ROJAS
    const r = completarCandidatos(ia, texto);
    assert.equal(r.length, 6);
    assert.deepEqual(r[5], { grado: "S3", apellidos: "LUNA ROJAS", nombres: "Marcos R.P" });
  });
  test("si la IA ya los trajo a todos no cambia nada", () => {
    const ia = texto.map((p) => ({ ...p }));
    assert.equal(completarCandidatos(ia, texto).length, 6);
  });
  test("tolera listas ausentes", () => {
    assert.deepEqual(completarCandidatos(undefined, undefined), []);
  });
});

describe("buscarReincorporada", () => {
  const notas = [
    { apellidos: "LUNA ROJAS", nombres: "Marcos", fecha_falta: "2026-09-10", fecha_reincorporacion: "2026-09-11", numero_nota_reincorporacion: "111" },
    { apellidos: "LUNA ROJAS", nombres: "Marcos", fecha_falta: "2026-09-20", fecha_reincorporacion: "2026-09-21", numero_nota_reincorporacion: "202601000002" },
    { apellidos: "GOMEZ PRADO", nombres: "Diego", fecha_falta: "2026-09-20", fecha_reincorporacion: null },
  ];
  const cand = { apellidos: "LUNA ROJAS", nombres: "Marcos R.P" };

  test("reconoce que ya se registró con ESTA misma nota", () => {
    const r = buscarReincorporada(notas, cand, { numeroNota: "202601000002", fecha: "2026-09-21" });
    assert.equal(r.mismaNota, true);
    assert.equal(r.nota.fecha_falta, "2026-09-20");
  });
  test("si fue con otra nota, lo dice sin marcarla como la misma (prefiere la de esa fecha)", () => {
    const r = buscarReincorporada(notas, cand, { numeroNota: "999", fecha: "2026-09-21" });
    assert.equal(r.mismaNota, false);
    assert.equal(r.nota.numero_nota_reincorporacion, "202601000002");
  });
  test("sin coincidencia de fecha, toma la reincorporación más reciente", () => {
    const r = buscarReincorporada(notas, cand, { numeroNota: "999", fecha: "2026-01-01" });
    assert.equal(r.nota.fecha_falta, "2026-09-20");
  });
  test("quien tiene la falta abierta no cuenta como reincorporado", () => {
    assert.equal(buscarReincorporada(notas, { apellidos: "GOMEZ PRADO", nombres: "Diego" }, {}), null);
  });
  test("persona sin notas devuelve null", () => {
    assert.equal(buscarReincorporada(notas, { apellidos: "OTRO NOMBRE", nombres: "X" }, {}), null);
    assert.equal(buscarReincorporada(undefined, cand, {}), null);
  });
});

describe("elegirNotaPendiente", async () => {
  const { elegirNotaPendiente, apellidosParecidos } = await import("./nombresNota.js");
  const nota = (id, apellidos, nombres, numero, cerrada = false) =>
    ({ id, apellidos, nombres, numero_nota_falta: numero, fecha_reincorporacion: cerrada ? "2026-11-02" : null });
  // Falta grupal: tres ya reincorporados y uno pendiente bajo el mismo N.º.
  const grupo = [
    nota("a", "VEGA RIOS", "Luis", "900001", true),
    nota("b", "CASTRO PAREDES", "Ana", "900001", true),
    nota("c", "LUNA ROJAS", "Marcos", "900001", true),
    nota("d", "VILCA PANIAGUA", "Mario", "900001"),
  ];

  test("al volver a subir el PDF grupal, los ya reincorporados no caen en la nota del único pendiente", () => {
    assert.equal(elegirNotaPendiente(grupo, "900001", { apellidos: "VEGA RIOS", nombres: "Luis" }), null);
    assert.equal(elegirNotaPendiente(grupo, "900001", { apellidos: "CASTRO PAREDES", nombres: "Ana" }), null);
    assert.equal(elegirNotaPendiente(grupo, "900001", { apellidos: "VILCA PANIAGUA", nombres: "Mario" })?.id, "d");
  });

  test("tolera una letra mal leída dentro de la misma nota de falta", () => {
    assert.equal(elegirNotaPendiente(grupo, "900001", { apellidos: "VILLCA PANIAGUA", nombres: "Mario" })?.id, "d");
    const dos = [nota("x", "ARIZOLA MAMANI", "Rene", "900002"), nota("y", "ZEGARRA PANDURO", "Hector", "900002")];
    assert.equal(elegirNotaPendiente(dos, "900002", { apellidos: "ARIZOLA MAMENI", nombres: "Rene" })?.id, "x");
  });

  test("nota de una sola persona: el N.º basta aunque el nombre se lea mal", () => {
    const sola = [nota("s", "HUARACHI CALLAHUA", "Delfin", "900003")];
    assert.equal(elegirNotaPendiente(sola, "900003", { apellidos: "TARDIO QISPE", nombres: "" })?.id, "s");
  });

  test("si ya se reincorporó de esa falta, no se le pega a otra falta suya abierta", () => {
    const notas = [nota("v", "MOLLEAPAZA CHOQUENAIRA", "Ivan", "900004", true), nota("w", "MOLLEAPAZA CHOQUENAIRA", "Ivan", "900005")];
    assert.equal(elegirNotaPendiente(notas, "900004", { apellidos: "MOLLEAPAZA CHOQUENAIRA", nombres: "Ivan" }), null);
  });

  test("sin REF. busca por nombre entre los pendientes y tolera una letra si solo uno encaja", () => {
    const notas = [nota("p", "ARIZOLA MAMANI", "Rene", "900006"), nota("q", "SALAZAR ORTEGA", "Ana", "900007")];
    assert.equal(elegirNotaPendiente(notas, null, { apellidos: "ARIZOLA MAMANI", nombres: "Rene" })?.id, "p");
    assert.equal(elegirNotaPendiente(notas, null, { apellidos: "ARIZOLA MAMENI", nombres: "Rene" })?.id, "p");
    assert.equal(elegirNotaPendiente(notas, null, { apellidos: "ARIZOLA MAMETI", nombres: "Rene" }), null);
    const parecidos = [...notas, nota("r", "ARIZOLA MAMONI", "Juan", "900010")];
    assert.equal(elegirNotaPendiente(parecidos, null, { apellidos: "ARIZOLA MAMENI", nombres: "Rene" }), null);
  });

  test("con dos pendientes posibles no adivina", () => {
    const notas = [nota("m", "ESPINAR SALDIVAR", "Renzo", "900008"), nota("n", "ESPINAR SALDIVAR", "Renzo", "900009")];
    assert.equal(elegirNotaPendiente(notas, null, { apellidos: "ESPINAR SALDIVAR", nombres: "Renzo" }), null);
  });

  test("apellidos cortos exigen igualdad", () => {
    assert.equal(apellidosParecidos("RUIZ PAZ", "RUIZ PAS"), false); // 7 letras: debe ser igual
    assert.equal(apellidosParecidos("VILCA PANIAGUA", "VILLCA PANIAGUA"), true);
    assert.equal(apellidosParecidos("VILCA PANIAGUA", "VILCA BENAVENTE"), false);
  });
});

describe("oficialQuePasoLista", async () => {
  const { oficialQuePasoLista } = await import("./nombresNota.js");

  test("toma a quien pasó lista, no al Comisario que da cuenta", () => {
    const texto = "Siendo las 07:40 horas del día 23NOV2026, el Comisario (e) de la CPNP Ventanilla, MAY. PNP TORRES SOTO Mario Enrique, con Celular Nro. 900000000, da cuenta que, el ALFZ. PNP VEGA RIOS Luis Alberto, al pasar lista al personal Policial de servicio a horas 07:00, constató la ausencia física";
    assert.equal(oficialQuePasoLista(texto), "ALFZ. PNP VEGA RIOS Luis Alberto");
  });

  test("admite saltos de línea, sin coma y 'pasar revista'", () => {
    assert.equal(oficialQuePasoLista("da cuenta que, el TNTE. PNP\nLUNA ROJAS Marcos, al pasar lista"), "TNTE. PNP LUNA ROJAS Marcos");
    assert.equal(oficialQuePasoLista("da cuenta que el CAP. PNP CASTRO ORTIZ Pedro Jose al pasar revista"), "CAP. PNP CASTRO ORTIZ Pedro Jose");
    // Así viene en notas reales: "él" con tilde y coma antes del grado.
    assert.equal(oficialQuePasoLista("da cuenta que él, ALFZ. PNP GOMEZ PRADO Diana, al pasar lista"), "ALFZ. PNP GOMEZ PRADO Diana");
  });

  test("sin esa frase devuelve null (se queda lo que dijo la IA)", () => {
    assert.equal(oficialQuePasoLista("da cuenta que el S3 PNP REYES MEDINA Jorge, se reincorporó"), null);
    assert.equal(oficialQuePasoLista(""), null);
  });
});

describe("sinElOficial", async () => {
  const { sinElOficial, personasDelAsunto } = await import("./nombresNota.js");
  // Forma real: la lista del cuerpo vacía; solo el ASUNTO nombra a quien faltó.
  const SIN_LISTA = `NOTA INFORMATIVA N° 202601000009 ASUNTO : Falto al servicio del S2 PNP VEGA RIOS Luis Alberto. perteneciente a esta Comisaria PNP Ventanilla. REF. :
I. Siendo las 07:40 horas del día 23NOV2026, el Comisario (e) de la CPNP Ventanilla, MAY. PNP TORRES SOTO Mario Enrique, da cuenta que, el ALFZ. PNP CASTRO PAREDES Ana Maria, al pasar lista al personal Policial de servicio a horas 07:00, constató la ausencia física del siguiente efectivo policial que a continuación se indica:
II. Al respecto, no se sabe el estado actual`;
  const OFICIAL = "ALFZ. PNP CASTRO PAREDES Ana Maria";

  test("lee a quien nombra el ASUNTO", () => {
    assert.deepEqual(personasDelAsunto(SIN_LISTA), [{ grado: "S2", apellidos: "VEGA RIOS", nombres: "Luis Alberto" }]);
  });

  test("si la IA puso como falto al oficial que pasó lista, se cambia por el del ASUNTO", () => {
    const ia = [{ grado: "ALFZ", apellidos: "CASTRO PAREDES", nombres: "Ana Maria" }];
    assert.deepEqual(sinElOficial(ia, OFICIAL, SIN_LISTA), [{ grado: "S2", apellidos: "VEGA RIOS", nombres: "Luis Alberto" }]);
  });

  test("en una nota grupal solo se quita al oficial y quedan los demás", () => {
    const ia = [{ grado: "S2", apellidos: "VEGA RIOS", nombres: "Luis" }, { grado: "ALFZ", apellidos: "CASTRO PAREDES", nombres: "Ana" }];
    assert.deepEqual(sinElOficial(ia, OFICIAL, SIN_LISTA).map((c) => c.apellidos), ["VEGA RIOS"]);
  });

  test("sin oficial con grado no cambia nada", () => {
    const ia = [{ grado: "S2", apellidos: "VEGA RIOS", nombres: "Luis" }];
    assert.deepEqual(sinElOficial(ia, "CASTRO PAREDES Ana", SIN_LISTA), ia);
  });
});

// Nota de reincorporación real del 07/12/2026 (nombres cambiados por ficticios): el ASUNTO nombra a
// cuatro efectivos y el párrafo I, por error de copia, a otro distinto.
describe("reincorporadosDeLaNota", async () => {
  const { reincorporadosDeLaNota, elegirNotaPendiente, mismoNumeroNota } = await import("./nombresNota.js");
  const NOTA = "NOTA INFORMATIVA N° 900500 - COMOPPOL-PNP/COM VENTANILLA A SEÑOR ASUNTO : : : REF. Sobre reincorporación " +
    "al servicio del S2 PNP VEGA RIOS Luisa Ana, S3 PNP CASTRO PAREDES Hugo Ivan, S2 PNP SOTO LUNA Gerardo Andres y S3 " +
    "PNP MORA PINTO Marco Alberto, pertenecientes a la CPNP Ventanilla. NOTA INFORMATIVA N° 900400 - COMOPPOL-PNP Siendo " +
    "las 06:50 horas del 07DIC2026, el Comisario (e) de la CPNP Ventanilla, MAY. PNP ROJAS DIAZ Aldo, con celular Nro. " +
    "900000000, da cuenta que el S2 PNP LARA CAMPOS Tony, se reincorporaron a esta subunidad PNP a las 06:40 horas del día " +
    "07DIC2026, quienes se encontraban faltos a la lista de diana del día 06DIC26 desde las 07:00 horas. Impreso por: S2 " +
    "PEREZ GOMEZ, JUAN";

  test("toma a los del ASUNTO y a los del cuerpo, y dice en qué no coinciden", () => {
    const r = reincorporadosDeLaNota(NOTA);
    assert.deepEqual(r.personas.map((p) => p.apellidos), ["LARA CAMPOS", "VEGA RIOS", "CASTRO PAREDES", "SOTO LUNA", "MORA PINTO"]);
    assert.deepEqual(r.soloAsunto.map((p) => p.apellidos), ["VEGA RIOS", "CASTRO PAREDES", "SOTO LUNA", "MORA PINTO"]);
    assert.deepEqual(r.soloCuerpo.map((p) => p.apellidos), ["LARA CAMPOS"]);
  });

  test("si el ASUNTO y el cuerpo coinciden, no hay aviso", () => {
    const una = "ASUNTO : : : REF. Sobre reincorporación al servicio del S1 PNP ARCE GRADOS Juan Erick, perteneciente a la CPNP " +
      "Ventanilla. NOTA INFORMATIVA N° 900300 da cuenta que el S1 PNP ARCE GRADOS Juan Erick, se reincorporo a esta subunidad";
    const r = reincorporadosDeLaNota(una);
    assert.deepEqual(r.personas.map((p) => p.apellidos), ["ARCE GRADOS"]);
    assert.deepEqual([r.soloAsunto, r.soloCuerpo], [[], []]);
  });

  test("una reincorporación no cierra una falta posterior a ella", () => {
    const notas = [{ id: "f", apellidos: "LUNA CARRASCO", nombres: "Patricio", numero_nota_falta: "900400", fecha_falta: "2026-12-06" }];
    const cand = { apellidos: "LUNA CARRASCO", nombres: "Patricio" };
    assert.equal(elegirNotaPendiente(notas, "900111", cand, "2026-12-04"), null);
    assert.equal(elegirNotaPendiente(notas, "900111", cand, "2026-12-07")?.id, "f");
    assert.equal(elegirNotaPendiente(notas, "900111", cand)?.id, "f");
  });

  test("el REF. con sufijo (_A) es el mismo N.º de nota", () => {
    assert.equal(mismoNumeroNota("900400_A", "900400"), true);
    assert.equal(mismoNumeroNota("900401", "900400"), false);
    assert.equal(mismoNumeroNota("", ""), false);
    const notas = [{ id: "g", apellidos: "ARCE GRADOS", nombres: "Juan", numero_nota_falta: "900300", fecha_falta: "2026-12-02" }];
    assert.equal(elegirNotaPendiente(notas, "900300_A", { apellidos: "ARCE GRADOS", nombres: "Juan" }, "2026-12-03")?.id, "g");
  });
});

describe("errorReincorporacion", async () => {
  const { errorReincorporacion } = await import("./nombresNota.js");
  const falta = { apellidos: "PEREZ RUIZ", fecha_falta: "2026-12-02", hora_falta: "12:00:00", numero_nota_falta: "900100", seguimiento_faltas: [] };

  test("acepta una reincorporación normal", () => {
    assert.equal(errorReincorporacion(falta, { fecha: "2026-12-04", hora: "06:30", numero: "900200" }), "");
  });

  test("rechaza la misma nota de la falta (también con sufijo)", () => {
    assert.match(errorReincorporacion(falta, { fecha: "2026-12-02", hora: "15:00", numero: "900100" }), /misma nota de la falta de PEREZ RUIZ/);
    assert.match(errorReincorporacion(falta, { fecha: "2026-12-03", numero: "900100_A" }), /misma nota/);
  });

  test("rechaza una nota de continúa falto, de esta falta o de otra", () => {
    const conSeguimiento = { ...falta, seguimiento_faltas: [{ fecha: "2026-12-03", numero_nota: "900150" }] };
    assert.match(errorReincorporacion(conSeguimiento, { fecha: "2026-12-04", numero: "900150" }), /continúa falto/);
    const otra = { id: "x", seguimiento_faltas: [{ numero_nota: "900160" }] };
    assert.match(errorReincorporacion(falta, { fecha: "2026-12-04", numero: "900160" }, [otra]), /continúa falto/);
  });

  test("rechaza una reincorporación anterior a la falta", () => {
    assert.match(errorReincorporacion(falta, { fecha: "2026-12-01", numero: "900200" }), /^La reincorporación \(01\/12\/2026\) es anterior a la falta/);
    assert.match(errorReincorporacion(falta, { fecha: "2026-12-02", hora: "11:00", numero: "900200" }), /anterior/);
    assert.equal(errorReincorporacion(falta, { fecha: "2026-12-02", hora: "13:00", numero: "900200" }), "");
    assert.equal(errorReincorporacion(falta, { fecha: "2026-12-02", numero: "900200" }), "");
  });
});
