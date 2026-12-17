-- Respaldo diario de la base de datos en Google Drive (función respaldo-diario).
-- - Tabla respaldos_base: cada intento (fecha, resultado, tamaño, error). Solo
--   el administrador la ve; escribe solo la función (llave de servicio).
-- - Secreto del cron: se genera AQUÍ, al azar, dentro de Vault. No va en Git ni
--   hay que copiarlo a ningún lado: la función lo compara con
--   secreto_respaldo_valido(), que solo puede llamar la llave de servicio.
-- - Tarea diaria a las 08:00 UTC = 03:00 en Lima.
-- Requiere Drive conectado (Recepción → Conectar Drive) y que la función esté
-- desplegada (se despliega sola al hacer merge).
-- Para deshacerla: supabase/respaldo-diario-REVERTIR.sql
begin;

create table if not exists public.respaldos_base (
  id bigserial primary key,
  inicio timestamptz not null default now(),
  fin timestamptz,
  origen text not null check (origen in ('cron', 'manual')),
  ok boolean,
  archivo text,
  drive_file_id text,
  bytes bigint,
  filas jsonb,
  error text
);
alter table public.respaldos_base enable row level security;
revoke all on public.respaldos_base from public, anon, authenticated;
grant select on public.respaldos_base to authenticated;
drop policy if exists "admin ve los respaldos" on public.respaldos_base;
create policy "admin ve los respaldos" on public.respaldos_base
  for select to authenticated using ((select public.es_admin()));

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'respaldo_cron_secret') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'respaldo_cron_secret', 'Secreto del respaldo diario a Drive (cron)');
  end if;
end $$;

create or replace function public.secreto_respaldo_valido(p text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'respaldo_cron_secret' and length(coalesce(p, '')) >= 32 and decrypted_secret = p
  );
$$;
revoke all on function public.secreto_respaldo_valido(text) from public, anon, authenticated;
grant execute on function public.secreto_respaldo_valido(text) to service_role;

select cron.unschedule(jobid) from cron.job where jobname = 'respaldo-diario-0300';
select cron.schedule('respaldo-diario-0300', '0 8 * * *', $job$
  select net.http_post(
    url := 'https://tndjulaitywtoocqeeiy.supabase.co/functions/v1/respaldo-diario',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-respaldo-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'respaldo_cron_secret')),
    body := '{"origen":"cron"}'::jsonb,
    timeout_milliseconds := 120000
  );
$job$);

notify pgrst, 'reload schema';
commit;
