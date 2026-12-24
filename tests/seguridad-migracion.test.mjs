// La revisión de seguridad de diciembre de 2026 no debe deshacerse sin querer.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const sql = await readFile(new URL("../supabase/migrations/20261217130000_seguridad_registro_y_archivos.sql", import.meta.url), "utf8");

test("toda cuenta nueva nace pendiente (nadie se aprueba solo con un correo de CIP)", () => {
  assert.match(sql, /values \(new\.id, new\.email, 'viewer', 'pendiente'\)/);
  assert.doesNotMatch(sql.split("create or replace function public.handle_new_user")[1].split("$$;")[0], /'aprobado'/);
});

test("un oficial solo sube archivos en la carpeta de un caso suyo", () => {
  assert.match(sql, /as restrictive for insert to authenticated/);
  assert.match(sql, /n\.id::text = \(storage\.foldername\(name\)\)\[1\]/);
  assert.match(sql, /n\.oficial_constato_cip = \(select public\.cip_actual\(\)\)/);
  assert.doesNotMatch(sql, /\bdelete from\b|\bdrop table\b/i);
});
