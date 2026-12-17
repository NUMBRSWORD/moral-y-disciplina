import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decidir, mensaje } from "../supabase/functions/vigia-bot/logica.mjs";

// 15:00 UTC = 10:00 en Lima.
const ahora = new Date("2026-12-17T15:00:00Z");
const hace = (min) => new Date(ahora.getTime() - min * 60000).toISOString();

test("avisa una vez cuando el latido se corta", () => {
  assert.equal(decidir({ latido_at: hace(5) }, ahora), null);
  assert.equal(decidir({ latido_at: hace(20) }, ahora), "caido");
  assert.equal(decidir({ latido_at: hace(40), aviso_caido_at: hace(20) }, ahora), null);
  assert.match(mensaje("caido", { latido_at: hace(20) }, ahora), /09:40/);
});

test("avisa cuando vuelve", () => {
  const fila = { latido_at: hace(1), aviso_caido_at: hace(30) };
  assert.equal(decidir(fila, ahora), "volvio");
  assert.match(mensaje("volvio", fila, ahora), /volvió/);
});

test("de noche no avisa la caída; sin latido no hace nada", () => {
  const noche = new Date("2026-12-17T06:00:00Z"); // 01:00 en Lima
  assert.equal(decidir({ latido_at: new Date(noche.getTime() - 3600000).toISOString() }, noche), null);
  assert.equal(decidir(null, ahora), null);
});

test("la migración no toca casos y el vigía no lleva el token en el código", () => {
  const sql = readFileSync("supabase/migrations/20261217160000_vigia_bot.sql", "utf8");
  assert.doesNotMatch(sql, /notas_informativas|delete from public\./i);
  const codigo = readFileSync("supabase/functions/vigia-bot/index.ts", "utf8");
  assert.doesNotMatch(codigo, /\d{8,10}:[A-Za-z0-9_-]{30,}/);
  assert.match(codigo, /Deno\.env\.get\("TELEGRAM_BOT_TOKEN"\)/);
});
