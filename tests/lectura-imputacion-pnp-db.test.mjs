// PostgreSQL real en memoria (PGlite); sin red, cuentas ni datos de producción.
// npm ci --ignore-scripts && node tests/lectura-imputacion-pnp-db.test.mjs
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const adminAqui = '00000000-0000-0000-0000-000000000001';
const adminAlla = '00000000-0000-0000-0000-000000000002';
const oficial = '00000000-0000-0000-0000-000000000003';
const sinAprobar = '00000000-0000-0000-0000-000000000004';
let count = 0;
async function check(name, fn) { await fn(); count++; console.log('OK ' + name); }
const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
async function comoQuien(id, role, consulta) {
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
  await db.exec('set role ' + role);
  try { return (await db.query(consulta)).rows; } finally { await db.exec('reset role'); }
}
const cuantos = async (id, tabla) => (await comoQuien(id, 'authenticated', `select count(*)::int n from imputacion_pnp.${tabla}`))[0].n;

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema imputacion_pnp;
    grant usage on schema public, auth, imputacion_pnp to authenticated, anon;
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table public.profiles(id uuid primary key, role text, estado text);
    insert into public.profiles values ('${adminAqui}','admin','aprobado'), ('${adminAlla}','viewer','aprobado'),
      ('${oficial}','viewer','aprobado'), ('${sinAprobar}','viewer','pendiente');
    create function public.es_admin() returns boolean language sql stable security definer set search_path=public as
      $$select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin' and estado = 'aprobado')$$;
    create table imputacion_pnp.perfiles(id uuid primary key, role text);
    insert into imputacion_pnp.perfiles values ('${adminAlla}','admin'), ('${sinAprobar}','viewer');
    create function imputacion_pnp.es_admin() returns boolean language sql security definer set search_path=imputacion_pnp as
      $$select exists(select 1 from imputacion_pnp.perfiles where id = auth.uid() and role = 'admin')$$;
    create table imputacion_pnp.efectivos(cip text primary key, dni text);
    create table imputacion_pnp.casos(id int primary key);
    insert into imputacion_pnp.efectivos values ('900001','99000001'), ('900002','99000002');
    insert into imputacion_pnp.casos values (1);
    alter table imputacion_pnp.efectivos enable row level security;
    alter table imputacion_pnp.casos enable row level security;
    alter table imputacion_pnp.perfiles enable row level security;
    create policy "autenticados ven efectivos" on imputacion_pnp.efectivos for select to authenticated using (true);
    create policy "autenticados ven casos" on imputacion_pnp.casos for select to authenticated using (true);
    grant select on all tables in schema imputacion_pnp to authenticated, anon;
  `);
  const sql = await leer('../supabase/migrations/20261222130000_lectura_imputacion_pnp_solo_admin.sql');
  const revertir = await leer('../supabase/lectura-imputacion-pnp-REVERTIR.sql');

  await check('la migración se puede repetir y no toca datos', async () => {
    await db.exec(sql); await db.exec(sql);
    assert.equal((await db.query('select count(*)::int n from imputacion_pnp.efectivos')).rows[0].n, 2);
    assert.doesNotMatch(sql, /\b(delete from|drop table|truncate|update )\b/i);
  });
  await check('solo leen los administradores, los de aquí y los de esa herramienta', async () => {
    for (const quien of [adminAqui, adminAlla]) {
      assert.equal(await cuantos(quien, 'efectivos'), 2);
      assert.equal(await cuantos(quien, 'casos'), 1);
    }
  });
  await check('un oficial y una cuenta sin aprobar no ven a nadie', async () => {
    for (const quien of [oficial, sinAprobar]) {
      assert.equal(await cuantos(quien, 'efectivos'), 0);
      assert.equal(await cuantos(quien, 'casos'), 0);
    }
  });
  await check('sin iniciar sesión no se puede ni preguntar', async () => {
    for (const tabla of ['efectivos', 'casos', 'perfiles']) {
      await assert.rejects(comoQuien(null, 'anon', `select 1 from imputacion_pnp.${tabla}`), (e) => e.code === '42501');
    }
  });
  await check('la reversión deja todo como estaba', async () => {
    await db.exec(revertir); await db.exec(revertir);
    assert.equal(await cuantos(oficial, 'efectivos'), 2);
    assert.equal(await cuantos(oficial, 'casos'), 1);
    assert.equal((await comoQuien(null, 'anon', 'select 1 from imputacion_pnp.efectivos')).length, 0);
  });
  console.log(`${count} comprobaciones correctas`);
} finally {
  await db.close();
}
