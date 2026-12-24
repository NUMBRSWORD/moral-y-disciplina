// Respaldo diario de la base: qué se copia, qué nunca, y cuántos se guardan.
import test from "node:test";
import assert from "node:assert/strict";
import { stripTypeScriptTypes } from "node:module";
import { gunzipSync } from "node:zlib";
import { readdir, readFile } from "node:fs/promises";
import { EXCLUIDAS, nombreRespaldo, sobrantes, TABLAS } from "../supabase/functions/respaldo-diario/logica.mjs";

test("se copian los casos y nunca las llaves de acceso", () => {
  const nombres = TABLAS.map(([t]) => t);
  for (const t of ["notas_informativas", "expedientes", "documentos_generados", "efectivos", "apelaciones_expediente"]) assert.ok(nombres.includes(t), t);
  for (const t of EXCLUIDAS) assert.ok(!nombres.includes(t), `no debe copiarse ${t}`);
  assert.ok(EXCLUIDAS.includes("google_drive_conexion") && EXCLUIDAS.includes("codigos_recuperacion_token"));
});

test("ninguna tabla queda olvidada: o se copia o se dice por qué no", async () => {
  // Al crear el buscador, los usuarios del bot y su latido nadie los puso en ninguna de las dos listas.
  const raiz = new URL("../supabase/", import.meta.url);
  const sql = (await Promise.all((await readdir(raiz, { recursive: true })).filter((f) => f.endsWith(".sql"))
    .map((f) => readFile(new URL(f.replaceAll("\\", "/"), raiz), "utf8")))).join("\n");
  const creadas = [...sql.matchAll(/create table (?:if not exists )?(?:public\.)?([a-z_]+)\s*\(/gi)].map((m) => m[1]);
  assert.ok(creadas.includes("bot_usuarios") && creadas.includes("recepciones_fisicas"));
  const conocidas = new Set([...TABLAS.map(([t]) => t), ...EXCLUIDAS]);
  assert.deepEqual([...new Set(creadas)].filter((t) => !conocidas.has(t)), []);
});

test("se guardan los últimos 60 y lo demás va a la papelera", () => {
  const archivos = Array.from({ length: 63 }, (_, i) => ({ id: String(i), name: nombreRespaldo(`2026-${String(1 + Math.floor(i / 28)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`) }));
  archivos.push({ id: "otro", name: "notas personales.pdf" });
  const viejos = sobrantes(archivos);
  assert.equal(viejos.length, 3);
  assert.ok(!viejos.some((a) => a.id === "otro"), "no toca archivos ajenos al respaldo");
});

// La función de verdad, con dobles en lugar de Supabase y de Google. `hecho` anota lo que hizo.
async function cargarFuncion({ esAdmin = true, conToken = true, drive = true, fallaDrive = "", fallaAnotar = false } = {}) {
  const hecho = { anotado: [], respaldos: [], subidos: [] };
  const admin = {
    rpc: async (_nombre, { p }) => ({ data: p === "secreto-de-prueba" }),
    from(tabla) {
      const consulta = {
        order: () => consulta,
        range: async () => tabla === "apelaciones_expediente"
          ? { error: { message: 'relation "apelaciones_expediente" does not exist' } }
          : { data: tabla === "efectivos" ? [{ cip: "30000001" }, { cip: "30000002" }] : [] },
        single: async () => ({ data: { id: 7 } }),
        select: () => consulta,
        eq: async () => ({}),
        then: (seguir) => seguir({ error: fallaAnotar ? { message: "sin permiso" } : null }),
      };
      return {
        select: () => consulta,
        insert: (fila) => { (tabla === "audit_log" ? hecho.anotado : hecho.respaldos).push(fila); return consulta; },
        update: (fila) => { hecho.respaldos.push(fila); return consulta; },
      };
    },
  };
  const persona = {
    rpc: async (nombre) => ({ data: { es_admin: esAdmin, tiene_mfa_verificada: conToken }[nombre] }),
    auth: { getUser: async (jwt) => ({ data: { user: jwt === "jwt-de-prueba" ? { id: "u1", email: "admin@prueba.test" } : null } }) },
  };
  let atender;
  globalThis.Deno = { env: { get: (nombre) => nombre }, serve: (fn) => { atender = fn; } };
  globalThis.__dobles = {
    createClient: (_url, llave) => llave === "SUPABASE_SERVICE_ROLE_KEY" ? admin : persona,
    driveConfigurado: () => drive,
    accessToken: async () => { if (fallaDrive) throw new Error(fallaDrive); return "t"; },
    carpetaRaiz: async () => "raiz", crearCarpeta: async () => "carpeta", listarCarpeta: async () => [], aPapelera: async () => {},
    subirNuevo: async (nombre, _carpeta, archivo) => { hecho.subidos.push([nombre, archivo.size]); return { id: "drive-1" }; },
    hoyLima: () => "2026-12-23", CARPETA: "Respaldos", nombreRespaldo, sobrantes, TABLAS,
  };
  const fuente = await readFile(new URL("../supabase/functions/respaldo-diario/index.ts", import.meta.url), "utf8");
  const js = stripTypeScriptTypes(fuente).replace(/^import "jsr:[^"]+";/m, "")
    .replace(/^import \{([^}]+)\} from "[^"]+";/gm, "const {$1} = globalThis.__dobles;");
  await import("data:text/javascript;base64," + Buffer.from(js + "\n// " + crypto.randomUUID()).toString("base64"));
  const pedir = (cuerpo, cabeceras = { authorization: "Bearer jwt-de-prueba" }) =>
    atender(new Request("https://prueba.test/", { method: "POST", headers: cabeceras, body: cuerpo && JSON.stringify(cuerpo) }));
  return { pedir, hecho };
}

test("el administrador se lleva la copia a su computadora aunque Google Drive no funcione", async () => {
  const { pedir, hecho } = await cargarFuncion({ drive: false });
  const r = await pedir({ descargar: true });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-type"), "application/octet-stream", "así la página la recibe como archivo");
  assert.equal(r.headers.get("cache-control"), "no-store");
  const bytes = Buffer.from(await r.arrayBuffer());
  const copia = JSON.parse(gunzipSync(bytes));
  assert.equal(copia.fecha_lima, "2026-12-23");
  assert.deepEqual(copia.datos.efectivos, [{ cip: "30000001" }, { cip: "30000002" }]);
  assert.equal(copia.filas.efectivos, 2);
  assert.ok(!("apelaciones_expediente" in copia.datos), "una tabla que no existe no frena a las demás");
  // Queda en el Historial quién se la llevó, y no cuenta como respaldo hecho en Drive.
  assert.deepEqual(hecho.anotado, [{ table_name: "respaldos_base", action: "INSERT", changed_by: "u1", changed_by_email: "admin@prueba.test",
    new_data: { evento: "copia_descargada", bytes: bytes.length } }]);
  assert.deepEqual([hecho.respaldos, hecho.subidos], [[], []]);
});

test("la copia no sale sin Token Digital, sin ser administrador, desde el cron ni sin quedar anotada", async (t) => {
  t.mock.method(console, "error", () => {});
  const casos = [
    [{ conToken: false }, undefined, 403, /Token Digital/],
    [{ esAdmin: false }, undefined, 403, /No autorizado/],
    [{}, { "x-respaldo-cron-secret": "secreto-de-prueba" }, 403, /No autorizado/],
    [{}, { "x-respaldo-cron-secret": "otro" }, 403, /No autorizado/],
    [{}, {}, 403, /No autorizado/],
    [{ fallaAnotar: true }, undefined, 500, /Historial/],
  ];
  for (const [opciones, cabeceras, estado, mensaje] of casos) {
    const { pedir } = await cargarFuncion(opciones);
    const r = await pedir({ descargar: true }, cabeceras);
    assert.equal(r.status, estado);
    assert.match((await r.json()).error, mensaje);
  }
});

test("la copia diaria a Drive sigue igual, y si Google falla queda escrito el motivo", async (t) => {
  t.mock.method(console, "error", () => {});
  const cron = { "x-respaldo-cron-secret": "secreto-de-prueba" };
  const bien = await cargarFuncion();
  // El cron puede llamar sin cuerpo: no por eso deja de hacerse.
  const r = await (await bien.pedir(undefined, cron)).json();
  assert.equal(r.archivo, "respaldo-base-2026-12-23.json.gz");
  assert.deepEqual(bien.hecho.subidos, [[r.archivo, r.bytes]]);
  assert.deepEqual(bien.hecho.respaldos[0], { origen: "cron" });
  assert.equal(bien.hecho.respaldos[1].ok, true);
  assert.deepEqual(bien.hecho.anotado, []);

  const mal = await cargarFuncion({ fallaDrive: "Google rechazó la autorización guardada" });
  assert.equal((await mal.pedir({ origen: "manual" })).status, 500);
  assert.deepEqual([mal.hecho.respaldos[0].origen, mal.hecho.respaldos[1].ok, mal.hecho.respaldos[1].error],
    ["manual", false, "Google rechazó la autorización guardada"]);

  const sinDrive = await cargarFuncion({ drive: false });
  assert.equal((await sinDrive.pedir({ origen: "manual" })).status, 503);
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
