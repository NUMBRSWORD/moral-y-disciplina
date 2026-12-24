// El testigo de las Actas de No Descargo: quién es y a quién se le entregan sus datos.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { elegirTestigo } from "../supabase/functions/testigo-acta/logica.mjs";
import { cipDelPerfil } from "../supabase/functions/_shared/casos.mjs";

const FICHA = { cip: "30000009", apellidos_nombres: "MUESTRA INVENTADA OSCAR LUIS", grado: "S2", dni: "33333333" };
const OTRA = { cip: "30000001", apellidos_nombres: "MENDOZA RAMOS CARLOS", grado: "ST3", dni: "22222222" };

test("es el administrador más antiguo que figure en el padrón", () => {
  assert.equal(elegirTestigo(["30000009", "30000001"], [OTRA, FICHA]), FICHA);
  assert.equal(elegirTestigo(["99999999", "30000001"], [OTRA, FICHA]), OTRA);
  assert.equal(elegirTestigo([], [FICHA]), null);
  assert.equal(elegirTestigo(["99999999"], [FICHA]), null);
  assert.equal(elegirTestigo(["30000009"], null), null);
});

// El manejador, con dobles en lugar de sus importaciones y de la base de datos.
async function manejador({ rechazo = null, perfiles = { data: [] }, padron = { data: [] } } = {}) {
  const pedido = {};
  const tabla = (nombre, respuesta) => {
    const q = Object.fromEntries(["select", "eq", "in", "order"].map((paso) => [paso, (...datos) => { (pedido[nombre] ||= []).push([paso, ...datos]); return q; }]));
    q.then = (listo, mal) => Promise.resolve({ error: null, ...respuesta }).then(listo, mal);
    return q;
  };
  globalThis.Deno = { env: { get: () => "de-prueba" } };
  globalThis.__doblesTestigo = {
    autorizar: async (_req, _cors, sinContar) => { pedido.sinContar = sinContar; return rechazo; },
    corsHeaders: () => ({}), cipDelPerfil, elegirTestigo,
    createClient: () => ({ from: (nombre) => tabla(nombre, nombre === "profiles" ? perfiles : padron) }),
  };
  const fuente = await readFile(new URL("../supabase/functions/testigo-acta/handler.ts", import.meta.url), "utf8");
  const js = stripTypeScriptTypes(fuente).replace(/^import \{([^}]+)\} from "[^"]+";/gm, "const {$1} = globalThis.__doblesTestigo;");
  const { atender } = await import("data:text/javascript;base64," + Buffer.from(js + "\n// " + crypto.randomUUID()).toString("base64"));
  const r = await atender(new Request("https://prueba.test/", { method: "POST", body: "{}" }));
  return { estado: r.status, cuerpo: await r.json(), pedido };
}

test("lo entrega a una cuenta aprobada, sin gastar su tope diario de IA", async () => {
  const { estado, cuerpo, pedido } = await manejador({
    perfiles: { data: [{ cip: null, email: "30000009@moralydisciplina.local" }, { cip: null, email: "persona@example.com" }] },
    padron: { data: [FICHA] },
  });
  assert.equal(estado, 200);
  assert.deepEqual(cuerpo, { testigo: FICHA });
  assert.equal(pedido.sinContar, true);
  // Solo administradores aprobados y, del padrón, solo sus fichas.
  assert.deepEqual(pedido.profiles.filter(([paso]) => paso === "eq"), [["eq", "role", "admin"], ["eq", "estado", "aprobado"]]);
  assert.deepEqual(pedido.efectivos.find(([paso]) => paso === "in"), ["in", "cip", ["30000009"]]);
});

test("a quien no tiene la cuenta aprobada no se le lee nada", async () => {
  const { estado, pedido } = await manejador({ rechazo: Response.json({ error: "Su cuenta no está autorizada." }, { status: 403 }) });
  assert.equal(estado, 403);
  assert.equal(pedido.profiles, undefined);
  assert.equal(pedido.efectivos, undefined);
});

test("si la base falla lo dice, sin contar detalles", async () => {
  for (const falla of [{ perfiles: { data: null, error: { message: "detalle interno" } } }, { padron: { data: null, error: { message: "detalle interno" } } }]) {
    const { estado, cuerpo } = await manejador(falla);
    assert.equal(estado, 503);
    assert.doesNotMatch(cuerpo.error, /interno/);
  }
});

test("pide sesión: no está entre las funciones que se llaman sin ella", async () => {
  const config = await readFile(new URL("../supabase/config.toml", import.meta.url), "utf8");
  assert.doesNotMatch(config, /testigo-acta/);
});
