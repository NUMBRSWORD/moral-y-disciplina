// Pruebas de los datos del «Resumen ejecutivo» -- ver lib/resumenCasos.js. Nombres ficticios.
import { test } from "node:test";
import assert from "node:assert/strict";
import { datosDelResumen, MAXIMO_URGENTES } from "./resumenCasos.js";
import { restaurarNombres, seudonimizarInvestigados } from "./privacidad.js";

test("los totales van contados, de la etapa con más casos a la que menos", () => {
  const datos = datosDelResumen(["Concluida", "Plazo vencido, pendiente", "Concluida", "Concluida", "Sanción generada"], [
    { investigado: "PERSONA UNO", accion: "Cargar expediente firmado" },
    { investigado: "PERSONA DOS", accion: "Plazo vencido" },
  ]);
  assert.equal(datos.total, 5);
  assert.deepEqual(datos.por_etapa, [
    { etapa: "Concluida", casos: 3 }, { etapa: "Plazo vencido, pendiente", casos: 1 }, { etapa: "Sanción generada", casos: 1 },
  ]);
  assert.equal(datos.por_etapa.reduce((n, e) => n + e.casos, 0), datos.total);
  assert.deepEqual(datos.por_accion, [{ accion: "Cargar expediente firmado", casos: 1 }, { accion: "Plazo vencido", casos: 1 }]);
});

test("con cientos de casos solo van los más urgentes, y se dice cuántos hay en total", () => {
  const pendientes = Array.from({ length: 333 }, (_, i) => ({ investigado: `PERSONA ${i}`, accion: i < 40 ? "Plazo vencido" : "Registrar reincorporación" }));
  const datos = datosDelResumen(pendientes.map(() => "Reincorporación pendiente"), pendientes);
  assert.equal(datos.urgentes.length, MAXIMO_URGENTES);
  assert.equal(datos.urgentes[0].investigado, "PERSONA 0", "se respeta el orden de urgencia");
  assert.equal(datos.pendientes_total, 333);
  assert.deepEqual(datos.por_accion.map((a) => a.casos), [293, 40]);
  assert.ok(JSON.stringify(datos).length < 6000, "cabe en el modelo de la oficina");
});

test("sin casos no hay nada que resumir", () => {
  assert.deepEqual(datosDelResumen(), { total: 0, por_etapa: [], pendientes_total: 0, por_accion: [], urgentes: [] });
});

test("los nombres solo salen como alias y vuelven en el texto", () => {
  const datos = datosDelResumen(["Sanción generada"], [{ investigado: "S1 Prueba FICTICIA", accion: "Cargar expediente firmado" }]);
  const { casos, mapa } = seudonimizarInvestigados(datos.urgentes);
  assert.doesNotMatch(JSON.stringify({ ...datos, urgentes: casos }), /FICTICIA/);
  assert.equal(restaurarNombres("Falta cargar el expediente de E01.", mapa), "Falta cargar el expediente de S1 Prueba FICTICIA.");
});
