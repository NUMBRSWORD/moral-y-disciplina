import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync("supabase/migrations/20261217170000_bot_usuarios.sql", "utf8");

test("bot_usuarios: RLS activa, solo el admin lee y nadie escribe desde la página", () => {
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.bot_usuarios from public, anon, authenticated/);
  assert.match(sql, /grant select on public\.bot_usuarios to authenticated/);
  assert.match(sql, /using \(\(select public\.es_admin\(\)\)\)/);
  assert.doesNotMatch(sql, /grant (insert|update|delete)/i);
});

test("no toca datos de casos", () => {
  assert.doesNotMatch(sql, /notas_informativas|expedientes|delete from/i);
});
