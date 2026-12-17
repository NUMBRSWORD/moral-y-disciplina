// Respaldo diario de la base: qué se copia, qué nunca, y cuántos se guardan.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { EXCLUIDAS, nombreRespaldo, sobrantes, TABLAS } from "../supabase/functions/respaldo-diario/logica.mjs";

test("se copian los casos y nunca las llaves de acceso", () => {
  const nombres = TABLAS.map(([t]) => t);
  for (const t of ["notas_informativas", "expedientes", "documentos_generados", "efectivos", "apelaciones_expediente"]) assert.ok(nombres.includes(t), t);
  for (const t of EXCLUIDAS) assert.ok(!nombres.includes(t), `no debe copiarse ${t}`);
  assert.ok(EXCLUIDAS.includes("google_drive_conexion") && EXCLUIDAS.includes("codigos_recuperacion_token"));
});

test("se guardan los últimos 60 y lo demás va a la papelera", () => {
  const archivos = Array.from({ length: 63 }, (_, i) => ({ id: String(i), name: nombreRespaldo(`2026-${String(1 + Math.floor(i / 28)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`) }));
  archivos.push({ id: "otro", name: "notas personales.pdf" });
  const viejos = sobrantes(archivos);
  assert.equal(viejos.length, 3);
  assert.ok(!viejos.some((a) => a.id === "otro"), "no toca archivos ajenos al respaldo");
});

test("el secreto del cron no está en Git y la función lo valida", async () => {
  const sql = await readFile(new URL("../supabase/migrations/20261217140000_respaldo_diario_drive.sql", import.meta.url), "utf8");
  assert.match(sql, /vault\.create_secret\(\s*replace\(gen_random_uuid/);
  assert.match(sql, /grant execute on function public\.secreto_respaldo_valido\(text\) to service_role/);
  const fn = await readFile(new URL("../supabase/functions/respaldo-diario/index.ts", import.meta.url), "utf8");
  assert.match(fn, /rpc\("secreto_respaldo_valido"/);
  assert.match(fn, /rpc\("es_admin"\)/);
  const config = await readFile(new URL("../supabase/config.toml", import.meta.url), "utf8");
  assert.match(config, /\[functions\.respaldo-diario\]\r?\nverify_jwt = false/);
});
