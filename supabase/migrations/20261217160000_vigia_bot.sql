-- Vigía del bot de Telegram (función vigia-bot).
-- - Tabla bot_latido (una sola fila): el bot de la PC anota cada 2 minutos que
--   sigue vivo y a qué chat avisar. Solo el administrador la ve; escribe solo
--   la llave de servicio (el bot y la función).
-- - Secreto del cron: se genera AQUÍ, al azar, dentro de Vault.
-- - Tarea cada 10 minutos. No toca datos de casos.
-- Para deshacerla: supabase/vigia-bot-REVERTIR.sql
begin;

create table if not exists public.bot_latido (
  id smallint primary key default 1 check (id = 1),
  latido_at timestamptz not null,
  inicio_at timestamptz,
  aviso_chat bigint,
  aviso_caido_at timestamptz
);
alter table public.bot_latido enable row level security;
revoke all on public.bot_latido from public, anon, authenticated;
grant select on public.bot_latido to authenticated;
drop policy if exists "admin ve el latido del bot" on public.bot_latido;
create policy "admin ve el latido del bot" on public.bot_latido
  for select to authenticated using ((select public.es_admin()));

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'vigia_cron_secret') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'vigia_cron_secret', 'Secreto del vigía del bot de Telegram (cron)');
  end if;
end $$;

create or replace function public.secreto_vigia_valido(p text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'vigia_cron_secret' and length(coalesce(p, '')) >= 32 and decrypted_secret = p
  );
$$;
revoke all on function public.secreto_vigia_valido(text) from public, anon, authenticated;
grant execute on function public.secreto_vigia_valido(text) to service_role;

select cron.unschedule(jobid) from cron.job where jobname = 'vigia-bot-10min';
select cron.schedule('vigia-bot-10min', '*/10 * * * *', $job$
  select net.http_post(
    url := 'https://tndjulaitywtoocqeeiy.supabase.co/functions/v1/vigia-bot',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-vigia-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'vigia_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
$job$);

notify pgrst, 'reload schema';
commit;
