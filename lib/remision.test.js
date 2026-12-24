// Pruebas de la etapa de remisión: oficio y Hoja de Trámite, que se hacen
// después de subir el expediente firmado.

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  expedienteFirmadoRecibido,
  remisionDelCaso,
  estadoDeRemision,
  esperaOficio,
  esperaHojaDeTramite,
  casosQueEsperanOficio,
  pendienteDeRemision,
  porRegistrarEnRecepcion,
  resumenDeRecepcion,
  documentosDelExpediente,
  expedienteYaSubido,
  discrepanciaDeDias,
} from "./remision.js";

const enTramite = { id: "c1" };
const conExpediente = { id: "c2", archivo_orden_notificacion_path: "c2/expediente_firmado_1.pdf" };
const otroConExpediente = { id: "c3", archivo_orden_notificacion_path: "c3/expediente_firmado_1.pdf" };

describe("recibir el expediente completo", () => {
  const cerrado = {
    ...conExpediente, imputacion_generada_at: "2026-09-21", orden_sancion_generada_at: "2026-09-28", orden_notificada_at: "2026-09-30",
  };
  const noConstan = (nota, copias) => documentosDelExpediente(nota, copias).filter((d) => !d.consta).map((d) => d.etiqueta);

  test("la firma y la Orden registradas bastan, aunque no se guardara la copia del Word", () => {
    assert.deepEqual(noConstan(cerrado, ["acta_no_descargo"]), []);
  });

  test("dice qué no consta: el acta, o el archivo del descargo", () => {
    assert.deepEqual(noConstan(cerrado, []), ["Acta de No Descargo"]);
    assert.deepEqual(noConstan({ ...cerrado, fecha_descargo: "2026-09-23" }, ["acta_no_descargo"]), ["Descargo del investigado"]);
    assert.deepEqual(noConstan({ ...cerrado, fecha_descargo: "2026-09-23", archivo_descargo_path: "c2/d.pdf" }), []);
    assert.deepEqual(noConstan({ ...cerrado, orden_notificada_at: null }, ["acta_no_descargo"]), ["Cargo firmado de la Orden"]);
  });

  test("el PDF firmado que ya está en el caso no se vuelve a pedir; una foto sí", () => {
    assert.deepEqual(expedienteYaSubido({ ...cerrado, archivo_orden_notificacion_nombre: "Legajo.pdf" }), { path: "c2/expediente_firmado_1.pdf", nombre: "Legajo.pdf" });
    assert.equal(expedienteYaSubido(cerrado).nombre, "expediente_firmado.pdf");
    assert.equal(expedienteYaSubido({ archivo_orden_notificacion_path: "c2/expediente_firmado_1.jpg" }), null);
    assert.equal(expedienteYaSubido(enTramite), null);
    assert.equal(expedienteYaSubido(undefined), null);
  });
});

describe("en qué punto de la remisión está el caso", () => {
  test("sin el legajo firmado no hay nada que remitir", () => {
    assert.equal(estadoDeRemision(enTramite, []), "sin_expediente");
    assert.equal(expedienteFirmadoRecibido(enTramite), false);
    assert.equal(esperaOficio(enTramite, []), false);
  });

  test("con el legajo en mano y sin remisión registrada, falta el oficio", () => {
    assert.equal(estadoDeRemision(conExpediente, []), "falta_oficio");
    assert.equal(esperaOficio(conExpediente, []), true);
  });

  test("remitido pero sin el oficio adjunto, sigue faltando el oficio", () => {
    const remitidos = [{ nota_id: "c2", archivo_path: "x.pdf" }];
    assert.equal(estadoDeRemision(conExpediente, remitidos), "falta_oficio");
  });

  test("con el oficio y sin la HT, falta la HT de DIVOPUS", () => {
    const remitidos = [{ nota_id: "c2", archivo_oficio_path: "of.pdf" }];
    assert.equal(estadoDeRemision(conExpediente, remitidos), "falta_ht");
    assert.equal(esperaHojaDeTramite(conExpediente, remitidos), true);
    assert.equal(esperaOficio(conExpediente, remitidos), false);
  });

  test("con los dos adjuntos, no queda nada", () => {
    const remitidos = [{ nota_id: "c2", archivo_oficio_path: "of.pdf", archivo_ht_path: "ht.pdf" }];
    assert.equal(estadoDeRemision(conExpediente, remitidos), "remitido");
  });

  test("la remisión de otro caso no cuenta como la propia", () => {
    const remitidos = [{ nota_id: "c3", archivo_oficio_path: "of.pdf", archivo_ht_path: "ht.pdf" }];
    assert.equal(remisionDelCaso(conExpediente, remitidos), null);
    assert.equal(estadoDeRemision(conExpediente, remitidos), "falta_oficio");
  });

  test("sin datos no revienta", () => {
    assert.equal(estadoDeRemision(null, []), "sin_expediente");
    assert.equal(remisionDelCaso(null, []), null);
    assert.equal(estadoDeRemision(conExpediente, undefined), "falta_oficio");
  });
});

describe("la lista con la que se hacen los oficios", () => {
  test("solo los que tienen el legajo y no tienen oficio", () => {
    const remitidos = [{ nota_id: "c3", archivo_oficio_path: "of.pdf" }];
    const lista = casosQueEsperanOficio([enTramite, conExpediente, otroConExpediente], remitidos);
    assert.deepEqual(lista.map((n) => n.id), ["c2"]);
  });

  test("sin casos, lista vacía", () => {
    assert.deepEqual(casosQueEsperanOficio([], []), []);
  });
});

describe("lo que falta de la remisión, según quién mira", () => {
  const caso = { id: "c1", archivo_orden_notificacion_path: "firmado.pdf" };

  test("al administrador se le pide primero el oficio y después la Hoja de Trámite", () => {
    assert.equal(pendienteDeRemision({ id: "c1" }, [], true), null, "aún no hay expediente firmado");
    assert.equal(pendienteDeRemision(caso, [], true), "oficio");
    assert.equal(pendienteDeRemision(caso, undefined, true), "oficio");
    assert.equal(pendienteDeRemision(caso, [{ nota_id: "c1", archivo_oficio_path: "of.pdf" }], true), "ht");
    assert.equal(pendienteDeRemision(caso, [{ nota_id: "c1", archivo_oficio_path: "of.pdf", archivo_ht_path: "ht.pdf" }], true), null);
  });

  test("a un oficial no se le pide nada: él no remite ni ve las remisiones", () => {
    assert.equal(pendienteDeRemision(caso, [], false), null);
    assert.equal(pendienteDeRemision(caso, null, false), null);
  });
});

describe("el resumen de Recepción", () => {
  const cerrado = (id) => ({ id, orden_sancion_generada_at: "2026-09-28", orden_notificada_at: "2026-09-30", archivo_orden_notificacion_path: `${id}/x.pdf` });
  const notas = [cerrado("a"), cerrado("b"), cerrado("c"), { id: "d", orden_sancion_generada_at: "2026-09-28" }];
  const completo = { estado: "recibido", archivo_oficio_path: "of.pdf", archivo_ht_path: "ht.pdf" };
  const titulo = (items, casos = notas) => resumenDeRecepcion(items, casos).titulo;

  test("solo dice que está al día cuando no queda nada por hacer", () => {
    assert.equal(titulo([], []), "La bandeja está al día");
    assert.equal(titulo(["a", "b", "c"].map((nota_id) => ({ ...completo, nota_id }))), "La bandeja está al día");
    assert.equal(titulo([]), "3 expedientes cerrados por registrar");
    assert.equal(titulo([{ ...completo, nota_id: "a" }, { ...completo, nota_id: "b" }]), "1 expediente cerrado por registrar");
  });
  test("lo recibido sin su oficio o su Hoja de Trámite cuenta como por completar", () => {
    const items = [{ estado: "recibido", nota_id: "a" }, { ...completo, nota_id: "b", archivo_ht_path: null }, { ...completo, nota_id: "c" }];
    assert.deepEqual(resumenDeRecepcion(items, notas), { porRevisar: 0, observados: 0, porCompletar: 2, archivados: 0, titulo: "Falta adjuntar oficios u Hojas de Trámite" });
  });
  test("primero lo que espera revisión, después lo observado", () => {
    const items = [{ estado: "observado", nota_id: "a" }, { estado: "recibido", nota_id: "b" }, { estado: "archivado", nota_id: "c" }];
    assert.deepEqual(resumenDeRecepcion(items, notas), { porRevisar: 0, observados: 1, porCompletar: 1, archivados: 1, titulo: "Hay expedientes observados" });
    assert.equal(titulo([...items, { estado: "remitido", nota_id: "x" }]), "Hay expedientes pendientes de revisión");
  });
  test("por registrar: con la Orden notificada y sin registro", () => {
    assert.deepEqual(porRegistrarEnRecepcion(notas, [{ nota_id: "b" }]).map((n) => n.id), ["a", "c"]);
    assert.deepEqual(porRegistrarEnRecepcion(), []);
  });
});

describe("los días del papel contra los del sistema", () => {
  test("avisa cuando no cuadran", () => {
    assert.deepEqual(discrepanciaDeDias(8, { sancion_dias: 4 }), { leidos: 8, registrados: 4 });
  });

  test("callado cuando cuadran", () => {
    assert.equal(discrepanciaDeDias(4, { sancion_dias: 4 }), null);
  });

  test("no inventa comparación si falta alguno de los dos", () => {
    assert.equal(discrepanciaDeDias(null, { sancion_dias: 4 }), null);
    assert.equal(discrepanciaDeDias(4, { sancion_dias: null }), null);
    assert.equal(discrepanciaDeDias(4, null), null);
  });

  test("la amonestación son cero días, no 'sin dato'", () => {
    assert.deepEqual(discrepanciaDeDias(0, { sancion_dias: 3 }), { leidos: 0, registrados: 3 });
    assert.equal(discrepanciaDeDias(0, { sancion_dias: 0 }), null);
  });
});
