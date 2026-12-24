// node --test lib/vistaDelEnlace.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { casoDelEnlace, vistaDelEnlace } from "./vistaDelEnlace.js";

const ADMIN = ["dashboard", "seguimiento", "historial", "cuentas"];
const OFICIAL = ["dashboard", "seguimiento"];

test("abre la pestaña del enlace si existe y la persona puede verla", () => {
  assert.equal(vistaDelEnlace("#cuentas", ADMIN), "cuentas");
  assert.equal(vistaDelEnlace("#/historial", ADMIN), "historial");
  assert.equal(vistaDelEnlace("#Seguimiento ", OFICIAL), "seguimiento");
});

test("sin permiso, pestaña desconocida o enlace vacío: el inicio de siempre", () => {
  // «Cuentas» solo la ve el administrador.
  assert.equal(vistaDelEnlace("#cuentas", OFICIAL), null);
  assert.equal(vistaDelEnlace("#otra", ADMIN), null);
  assert.equal(vistaDelEnlace("", ADMIN), null);
  assert.equal(vistaDelEnlace("#", ADMIN), null);
  assert.equal(vistaDelEnlace(undefined, ADMIN), null);
  assert.equal(vistaDelEnlace("#cuentas"), null);
});

test("enlace directo a un caso", () => {
  const id = "0a1b2c3d-1111-4222-8333-444455556666";
  assert.equal(casoDelEnlace(`#caso-${id}`), id);
  assert.equal(casoDelEnlace(`#caso-${id.toUpperCase()}`), id);
  assert.equal(vistaDelEnlace(`#caso-${id}`, ADMIN), null);
  for (const otro of ["", undefined, "#caso-", "#caso-123", `#caso-${id}x`, `#caso-${id}&x=1`, "#cuentas", "#access_token=abc"]) {
    assert.equal(casoDelEnlace(otro), null, String(otro));
  }
});

test("lo que deja Supabase al volver de Google no se confunde con una pestaña", () => {
  assert.equal(vistaDelEnlace("#access_token=abc&refresh_token=def&type=bearer", ADMIN), null);
  assert.equal(vistaDelEnlace("#error=access_denied&error_description=x", ADMIN), null);
});
