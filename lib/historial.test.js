import test from "node:test";
import assert from "node:assert/strict";
import { accionDelHistorial, asuntoDelHistorial, cambiosDelHistorial } from "./historial.js";

const caso = { id: "n1", apellidos: "PÉREZ QUISPE", nombres: "Juan", numero_nota_falta: "202600001" };

test("dice de quién es el caso, también cuando se eliminó", () => {
  assert.equal(asuntoDelHistorial({ table_name: "notas_informativas", action: "DELETE", old_data: caso, new_data: null }),
    "Caso — PÉREZ QUISPE Juan, nota N.º 202600001");
  assert.equal(accionDelHistorial({ action: "DELETE" }), "Eliminado");
});

test("el expediente toma el nombre del caso al que pertenece; el rol, su fecha", () => {
  const expediente = { table_name: "expedientes", action: "INSERT", new_data: { nota_id: "n1", numero_oficio: "045-2026" } };
  assert.equal(asuntoDelHistorial(expediente, (id) => (id === "n1" ? "PÉREZ QUISPE Juan" : "")), "Expediente — PÉREZ QUISPE Juan");
  assert.equal(asuntoDelHistorial(expediente), "Expediente");
  assert.equal(asuntoDelHistorial({ table_name: "roles_servicio", action: "INSERT", new_data: { fecha: "2026-12-02" } }), "Rol de servicio — del 02/12/2026");
});

test("queda dicho quién se llevó una copia de la base", () => {
  assert.equal(asuntoDelHistorial({ table_name: "respaldos_base", action: "INSERT", new_data: { evento: "copia_descargada", bytes: 1 } }),
    "Copia de la base — descargada a una computadora");
});

test("los cambios salen con nombre, fecha y hora de Lima", () => {
  const cambios = cambiosDelHistorial({
    action: "UPDATE",
    old_data: { ...caso, codigo_infraccion: null, hora_falta: "08:00:00", imputacion_generada_at: null, updated_at: "1" },
    new_data: { ...caso, codigo_infraccion: "L21", hora_falta: "08:30:00", imputacion_generada_at: "2026-12-02T02:30:00+00:00", updated_at: "2" },
  });
  assert.deepEqual(cambios, [
    { campo: "Código de infracción", antes: "(vacío)", despues: "L21" },
    { campo: "Hora de la falta", antes: "08:00", despues: "08:30" },
    // 02:30 UTC del día 2 son las 21:30 del día 1 en Lima.
    { campo: "Notificación de la Imputación", antes: "(vacío)", despues: "01/12/2026 21:30" },
  ]);
});

test("ni textos enteros, ni rutas internas, ni «[object Object]»", () => {
  const cambios = cambiosDelHistorial({
    action: "UPDATE",
    old_data: { sancion_analisis: null, archivo_nota_path: "a", texto_extraido: "x", seguimiento_faltas: [] },
    new_data: { sancion_analisis: "palabra ".repeat(900), archivo_nota_path: "b", texto_extraido: "y", seguimiento_faltas: [{ fecha: "2026-12-02" }] },
  });
  assert.deepEqual(cambios.map((c) => c.campo), ["Análisis", "Continúan faltos"]);
  assert.ok(cambios[0].despues.length <= 81 && cambios[0].despues.endsWith("…"));
  assert.deepEqual([cambios[1].antes, cambios[1].despues], ["0 días", "1 día"]);
});

test("una columna o tabla nueva se muestra con su nombre, sin romper nada", () => {
  assert.deepEqual(cambiosDelHistorial({ action: "UPDATE", old_data: { columna_nueva: 1 }, new_data: { columna_nueva: 2 } }),
    [{ campo: "columna_nueva", antes: "1", despues: "2" }]);
  assert.equal(asuntoDelHistorial({ table_name: "tabla_nueva", action: "INSERT", new_data: {} }), "tabla_nueva");
  assert.deepEqual(cambiosDelHistorial({ action: "INSERT", new_data: caso }), []);
});
