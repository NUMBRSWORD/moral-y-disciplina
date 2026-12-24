// Pruebas de cómo se ubica al investigado en el padrón. Personas y CIP inventados.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { ubicarInvestigado, avisoDelPadron, datosDelPadron, fichaDeEfectivo, problemaDeFicha } from "./investigado.js";

const ef = (cip, apellidos_nombres) => ({ cip, dni: `9${cip}`, apellidos_nombres });
const PADRON = [
  ef("400001", "RIOS PAREDES,DIEGO MARTIN"),
  ef("400002", "MENDOZA RAMOS CARLOS"),
  ef("400003", "VILCA PANIAGUA MARIO"),
  ef("400004", "SALAZAR ORTEGA CHRISTIAN LUIS"),
  ef("400005", "LUNA ROJAS MARCOS RENE"),
];
const cipDe = (apellidos, nombres, padron = PADRON) => ubicarInvestigado({ apellidos, nombres }, padron)?.efectivo.cip ?? null;
const parecido = (apellidos, nombres, padron = PADRON) => ubicarInvestigado({ apellidos, nombres }, padron)?.parecido;

describe("ficha de Efectivos", () => {
  const datos = { grado: " s3 ", cip: " 400099 ", dni: "94000990", apellidos_nombres: "tapia  quiroz , Elena rosa" };
  const padron = [{ id: "a", grado: "S2", cip: "400001", dni: "94000010", apellidos_nombres: "RIOS PAREDES, DIEGO MARTIN" }];

  test("se guarda en mayúsculas y sin espacios de más, como el resto", () => {
    assert.deepEqual(fichaDeEfectivo(datos, padron), { problema: "",
      ficha: { grado: "S3", cip: "400099", dni: "94000990", apellidos_nombres: "TAPIA QUIROZ, ELENA ROSA" } });
  });
  test("un CIP o un DNI incompleto no se guarda", () => {
    assert.match(fichaDeEfectivo({ ...datos, cip: "12" }, padron).problema, /CIP/);
    assert.match(fichaDeEfectivo({ ...datos, dni: "940009" }, padron).problema, /DNI/);
    assert.match(fichaDeEfectivo({ ...datos, dni: "9400O990" }, padron).problema, /DNI/, "una letra O no es un cero");
    assert.match(fichaDeEfectivo({ ...datos, apellidos_nombres: "TAPIA" }, padron).problema, /completos/);
    assert.equal(problemaDeFicha(padron[0]), "");
    assert.match(problemaDeFicha({ cip: "400001", dni: null }), /DNI/);
  });
  test("si el número ya es de otra persona dice de quién, pero no de uno mismo", () => {
    assert.match(fichaDeEfectivo({ ...datos, cip: "400001" }, padron).problema, /Ese CIP ya es de S2 RIOS PAREDES/);
    assert.match(fichaDeEfectivo({ ...datos, dni: "94000010" }, padron).problema, /Ese DNI ya es de S2 RIOS PAREDES/);
    assert.equal(fichaDeEfectivo({ ...datos, cip: "400001", dni: "94000010" }, padron, "a").problema, "");
  });
});

describe("corregir a quién pertenece el caso", () => {
  test("nombre, CIP y DNI salen juntos del padrón", () => {
    assert.deepEqual(datosDelPadron(" 400001 ", PADRON),
      { apellidos: "RIOS PAREDES", nombres: "DIEGO MARTIN", investigado_cip: "400001", investigado_dni: "9400001" });
    assert.deepEqual(datosDelPadron("400002", PADRON),
      { apellidos: "MENDOZA RAMOS", nombres: "CARLOS", investigado_cip: "400002", investigado_dni: "9400002" });
  });
  test("un CIP que no está en Efectivos no cambia nada", () => {
    assert.equal(datosDelPadron("999999", PADRON), null);
    assert.equal(datosDelPadron("", [{ cip: "", apellidos_nombres: "SIN CIP" }]), null);
    assert.equal(datosDelPadron("400001", undefined), null);
  });
});

describe("ubicar al investigado", () => {
  test("mismos apellidos y nombres, con o sin coma en el padrón y sin importar tildes", () => {
    assert.equal(cipDe("Ríos Paredes", "Diego Martín"), "400001");
    assert.equal(cipDe("MENDOZA RAMOS", "Carlos"), "400002");
    assert.equal(parecido("MENDOZA RAMOS", "Carlos"), false);
  });
  test("la nota puede traer un solo nombre, o el segundo, o iniciales sueltas", () => {
    assert.equal(cipDe("RIOS PAREDES", "Diego"), "400001");
    assert.equal(cipDe("RIOS PAREDES", "Martin"), "400001");
    assert.equal(cipDe("LUNA ROJAS", "Marcos R.P"), "400005");
  });

  // Es el error que se corrige: con un apellido y un nombre en común ya se tomaba el CIP.
  test("un apellido y un nombre en común no bastan: es otra persona", () => {
    assert.equal(cipDe("RIOS QUISPE", "Diego"), null);
    assert.equal(cipDe("TORRES RAMOS", "Carlos"), null);
    assert.equal(cipDe("MENDOZA VEGA", "Carlos"), null);
    assert.equal(cipDe("MENDOZA", "Carlos"), null);
  });
  test("los mismos apellidos con otro nombre son un hermano, no él", () => {
    assert.equal(cipDe("MENDOZA RAMOS", "Luis"), null);
    assert.equal(cipDe("VILCA PANIAGUA", "Maria"), null, "MARIO y MARIA difieren en una letra");
  });
  test("sin nombres o sin apellidos no se busca", () => {
    assert.equal(cipDe("MENDOZA RAMOS", ""), null);
    assert.equal(cipDe("", "Carlos"), null);
    assert.equal(ubicarInvestigado(null, PADRON), null);
    assert.equal(ubicarInvestigado({ apellidos: "MENDOZA RAMOS", nombres: "Carlos" }, undefined), null);
  });

  test("tolera un error al escribir el nombre o el apellido, y lo avisa", () => {
    assert.equal(cipDe("SALAZAR ORTEGA", "Cristian"), "400004");
    assert.equal(parecido("SALAZAR ORTEGA", "Cristian"), true);
    assert.equal(cipDe("VILLCA PANIAGUA", "Mario"), "400003");
    assert.equal(parecido("VILLCA PANIAGUA", "Mario"), true);
    assert.equal(cipDe("PERALTA NINA", "Jhon", [ef("1", "PERALTA NINA JOHN ALEX")]), "1");
  });
  test("apellidos y nombres en el casillero del otro", () => {
    assert.equal(cipDe("DIEGO MARTIN", "RIOS PAREDES"), "400001");
    assert.equal(parecido("DIEGO MARTIN", "RIOS PAREDES"), true);
  });
  test("apellidos compuestos y apellidos pegados por el PDF", () => {
    const p = [ef("1", "DE LA CRUZ MAMANI ROSA"), ef("2", "ESPINAR CALLAHUA ARTURO")];
    assert.equal(cipDe("DE LA CRUZ MAMANI", "Rosa", p), "1");
    assert.equal(cipDe("ESPINARCALLAHUA", "Arturo", p), "2");
  });

  test("si dos personas encajan, no se adivina", () => {
    const dos = [ef("1", "MENDOZA RAMOS LUIS ALBERTO"), ef("2", "MENDOZA RAMOS LUIS ENRIQUE")];
    assert.equal(cipDe("MENDOZA RAMOS", "Luis", dos), null);
    assert.equal(cipDe("MENDOZA RAMOS", "Luis Enrique", dos), "2");
    const homonimos = [ef("1", "MENDOZA RAMOS LUIS"), ef("2", "MENDOZA RAMOS LUIS ALBERTO")];
    assert.equal(cipDe("MENDOZA RAMOS", "Luis", homonimos), "1", "el nombre completo idéntico decide");
  });
});

describe("aviso antes de firmar", () => {
  const nota = { apellidos: "VILCA PANIAGUA", nombres: "Mario", investigado_cip: "400003" };
  test("si están escritos igual no dice nada", () => {
    assert.equal(avisoDelPadron(nota, PADRON), "");
    assert.equal(avisoDelPadron({ ...nota, investigado_cip: null }, PADRON), "");
  });
  test("si se escriben distinto muestra las dos formas", () => {
    assert.match(avisoDelPadron({ ...nota, apellidos: "VILLCA PANIAGUA" }, PADRON), /«VILCA PANIAGUA MARIO».*«VILLCA PANIAGUA, MARIO»/);
    assert.match(avisoDelPadron({ apellidos: "SALAZAR ORTEGA", nombres: "Cristian" }, PADRON), /«SALAZAR ORTEGA CHRISTIAN LUIS»/);
  });
  test("si el CIP guardado es de otra persona, lo dice claro", () => {
    assert.match(avisoDelPadron({ ...nota, investigado_cip: "400002" }, PADRON), /CIP 400002 de esta nota es de «MENDOZA RAMOS CARLOS»/);
  });
  test("si no puede ver el padrón (el oficial solo ve su fila) no inventa un problema", () => {
    assert.equal(avisoDelPadron(nota, []), "");
    assert.equal(avisoDelPadron({ ...nota, investigado_cip: "999999" }, PADRON), "");
  });
});
