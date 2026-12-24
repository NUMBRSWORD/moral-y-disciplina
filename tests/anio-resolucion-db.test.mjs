// PostgreSQL real en memoria (PGlite); sin red, cuentas ni datos de producción.
// npm ci --ignore-scripts && node tests/anio-resolucion-db.test.mjs
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const admin = '00000000-0000-0000-0000-000000000001';
const ajeno = '00000000-0000-0000-0000-000000000003';
let count = 0;
async function check(name, fn) { await fn(); count++; console.log('OK ' + name); }
const leer = (ruta) => readFile(new URL(ruta, import.meta.url), 'utf8');
// La misma función, como si se llamara en ese instante.
const alInstante = (sql, instante) => {
  assert.equal(sql.split('now()').length, 2, 'el instante se toma una sola vez');
  return sql.replace('now()', `timestamptz '${instante}'`);
};
let siguiente = 0;
async function numeroNuevo(quien = admin) {
  const id = `10000000-0000-0000-0000-${String(++siguiente).padStart(12, '0')}`;
  await db.query('insert into public.notas_informativas(id) values($1)', [id]);
  return numeroDe(id, quien);
}
async function numeroDe(id, quien = admin) {
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [quien]);
  await db.exec('set role authenticated');
  try { return (await db.query('select public.reservar_resolucion_archivo_leve($1) n', [id])).rows[0].n; }
  finally { await db.exec('reset role'); }
}

try {
  // En Supabase la base trabaja en UTC; aquí tomaría la hora de la computadora.
  await db.exec(`
    set timezone to 'UTC';
    create role anon; create role authenticated;
    create table public.notas_informativas(id uuid primary key, oficial_constato_cip text, archivo_leve_resolucion_numero text);
    create function public.es_admin() returns boolean language sql stable as
      $$select current_setting('request.jwt.claim.sub',true) = '${admin}'$$;
    create function public.cip_actual() returns text language sql stable as $$select '222222'$$;
  `);
  // La tabla del contador y las dos funciones, tal como se crearon en setiembre.
  const original = await leer('../supabase/migrations/20260916203622_archivo_leve_resolucion_correlativa.sql');
  await db.exec(original.slice(0, original.indexOf('-- registrar_archivo_leve ya no recibe')).replace(/\r/g, ''));
  await db.exec('revoke execute on function public.siguiente_correlativo(text, integer) from anon, authenticated');
  const sql = (await leer('../supabase/migrations/20261223120000_anio_de_la_resolucion_en_lima.sql')).replace(/\r/g, '');
  const revertir = (await leer('../supabase/anio-de-la-resolucion-REVERTIR.sql')).replace(/\r/g, '');
  const NOCHE_DEL_31 = '2027-01-01T01:30:00Z'; // 20:30 del 31 de diciembre de 2026 en Lima

  await check('antes, la noche del 31 de diciembre salía con el año siguiente', async () => {
    await db.exec(alInstante(revertir, NOCHE_DEL_31));
    assert.equal(await numeroNuevo(), 'N° 001-2027-DIVOPUS VENTANILLA-COM.VENTANILLA');
    await db.exec("delete from public.contadores_documentos; insert into public.contadores_documentos values ('archivo_leve', 2026, 3)");
  });

  await check('ahora sigue la numeración del año de Lima, y el 1 de enero empieza la nueva', async () => {
    await db.exec(alInstante(sql, NOCHE_DEL_31));
    assert.equal(await numeroNuevo(), 'N° 004-2026-DIVOPUS VENTANILLA-COM.VENTANILLA');
    await db.exec(alInstante(sql, '2027-01-01T05:00:00Z'));
    assert.equal(await numeroNuevo(), 'N° 001-2027-DIVOPUS VENTANILLA-COM.VENTANILLA');
  });

  await check('se puede repetir y no cambia los números ya dados', async () => {
    const antes = (await db.query('select id, archivo_leve_resolucion_numero n from public.notas_informativas order by id')).rows;
    await db.exec(sql); await db.exec(sql);
    for (const { id, n } of antes) assert.equal(await numeroDe(id), n);
    assert.doesNotMatch(sql, /\b(delete|drop|truncate|alter)\b/i);
  });

  await check('sigue pidiendo ser administrador o el oficial del caso', () =>
    assert.rejects(numeroNuevo(ajeno), /No autorizado/));

  await check('la reversión deja la función igual que en setiembre', async () => {
    const definicion = async () => (await db.query("select pg_get_functiondef('public.reservar_resolucion_archivo_leve(uuid)'::regprocedure) d")).rows[0].d;
    await db.exec(revertir);
    const revertida = await definicion();
    await db.exec(original.slice(original.indexOf('create or replace function public.reservar_resolucion'), original.indexOf('revoke execute on function public.reservar_resolucion')).replace(/\r/g, ''));
    assert.equal(revertida, await definicion());
  });
  console.log(`${count} comprobaciones del año de la resolución: todas OK.`);
} finally {
  await db.close();
}
