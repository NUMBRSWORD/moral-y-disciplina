// PostgreSQL real en memoria (PGlite); sin red, cuentas ni datos de producción.
// npm ci --ignore-scripts && node tests/copias-oficio-db.test.mjs
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const admin = '00000000-0000-0000-0000-000000000001';
const oficial = '00000000-0000-0000-0000-000000000002';
const ajeno = '00000000-0000-0000-0000-000000000003';
const nota = '10000000-0000-0000-0000-000000000001';
let count = 0;
async function check(name, fn) { await fn(); count++; console.log('OK ' + name); }
async function como(id, role = 'authenticated') {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
  await db.exec('set role ' + role);
}
const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
const visibles = async (id) => {
  await como(id);
  const r = await db.query('select name from storage.objects order by name');
  await db.exec('reset role');
  return r.rows.map((f) => f.name);
};
const guardarCopia = (tipo) => db.query('insert into public.documentos_generados(nota_id,tipo,archivo_path) values($1,$2,$3)', [nota, tipo, `${nota}/generados/${tipo}.docx`]);

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    grant usage on schema public, auth, storage to authenticated, anon;
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table public.profiles(id uuid primary key, role text, cip text);
    insert into public.profiles values ('${admin}','admin','111111'), ('${oficial}','viewer','222222'), ('${ajeno}','viewer','333333');
    create function public.es_admin() returns boolean language sql stable security definer set search_path=public as
      $$select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin')$$;
    create function public.cip_actual() returns text language sql stable security definer set search_path=public as
      $$select cip from public.profiles where id = auth.uid()$$;
    create table public.notas_informativas(id uuid primary key, oficial_constato_cip text, archivo_nota_path text,
      archivo_reincorporacion_path text, archivo_descargo_path text, archivo_orden_notificacion_path text,
      archivo_leve_notificacion_path text, seguimiento_faltas jsonb not null default '[]');
    insert into public.notas_informativas values ('${nota}','222222','${nota}/nota.pdf',null,null,null,'${nota}/cargo.pdf',
      '[{"archivo_path":"${nota}/sigue-falto.pdf"}]');
    create table public.documentos_generados(id uuid primary key default gen_random_uuid(),
      nota_id uuid not null references public.notas_informativas(id), tipo text not null, archivo_path text not null,
      constraint documentos_generados_tipo_check check (tipo in ('imputacion','acta_no_descargo','orden_sancion','archivo_leve')));
    create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner_id text);
    alter table storage.objects enable row level security;
    grant select on storage.objects, public.notas_informativas, public.documentos_generados to authenticated;
    insert into storage.objects(bucket_id,name,owner_id) values
      ('notas','${nota}/cargo.pdf','${admin}'), ('notas','${nota}/nota.pdf','${admin}'), ('notas','${nota}/sigue-falto.pdf','${admin}'),
      ('notas','${nota}/generados/oficio_remision.docx','${admin}'), ('notas','otro-caso/nota.pdf','${admin}'),
      ('notas','otro-caso/propio.pdf','${ajeno}'), ('expedientes','otro-caso/firmado.pdf','${admin}');
  `);
  const sql = await leer('../supabase/migrations/20261222120000_copias_del_oficio_y_cargo_del_archivo.sql');
  const revertir = await leer('../supabase/copias-del-oficio-REVERTIR.sql');

  await check('antes, la copia del oficio se rechazaba', () => assert.rejects(guardarCopia('oficio_remision'), (e) => e.code === '23514'));

  await check('la migración se puede repetir y no toca datos', async () => {
    await guardarCopia('orden_sancion');
    await db.exec(sql); await db.exec(sql);
    const r = await db.query('select count(*)::int n from public.documentos_generados');
    assert.equal(r.rows[0].n, 1);
    assert.doesNotMatch(sql, /\b(delete from|drop table|truncate|update )\b/i);
  });

  await check('se guarda la copia del oficio y se sigue rechazando un tipo desconocido', async () => {
    await guardarCopia('oficio_remision');
    await assert.rejects(guardarCopia('cualquiera'), (e) => e.code === '23514');
  });

  await check('el oficial del caso ve todos sus archivos, también el cargo que subió el administrador', async () => {
    assert.deepEqual(await visibles(oficial), ['cargo.pdf', 'generados/oficio_remision.docx', 'nota.pdf', 'sigue-falto.pdf'].map((f) => `${nota}/${f}`));
  });

  await check('otro oficial solo ve lo que subió, y el administrador todo lo de «notas»', async () => {
    assert.deepEqual(await visibles(ajeno), ['otro-caso/propio.pdf']);
    assert.equal((await visibles(admin)).length, 6);
    assert.deepEqual(await visibles(null), []);
  });

  await check('al revertir no se pierden las copias guardadas', async () => {
    await db.exec(revertir);
    const r = await db.query("select count(*)::int n from public.documentos_generados where tipo = 'oficio_remision'");
    assert.equal(r.rows[0].n, 1);
    await assert.rejects(guardarCopia('oficio_remision'), (e) => e.code === '23514');
    assert.ok(!(await visibles(oficial)).includes(`${nota}/cargo.pdf`));
    await db.exec(sql);
    assert.ok((await visibles(oficial)).includes(`${nota}/cargo.pdf`));
  });
  console.log(`${count} comprobaciones correctas.`);
} finally { await db.close(); }
