-- Usuarios del bot de Telegram en la base de datos.
-- Hasta ahora la lista de oficiales vinculados (/vincular, aprobados por el
-- administrador) estaba solo en un archivo de la PC. El bot la copia aquí cada
-- vez que cambia, para que la ficha del caso dentro de Telegram (y más
-- adelante el bot en la nube) sepa quién es quién sin depender de la PC.
-- - Una fila por chat de Telegram: su CIP y si es el administrador.
-- - Solo el administrador la ve en la página; escribe solo la llave de
--   servicio (el bot). No toca datos de casos.
-- Para deshacerla: supabase/bot-usuarios-REVERTIR.sql
begin;

create table if not exists public.bot_usuarios (
  chat_id bigint primary key,
  rol text not null check (rol in ('admin', 'oficial')),
  cip text,
  nombre text,
  telegram text,
  desde date,
  actualizado_at timestamptz not null default now(),
  constraint bot_usuarios_cip_oficial check (rol = 'admin' or coalesce(cip, '') <> '')
);
alter table public.bot_usuarios enable row level security;
revoke all on public.bot_usuarios from public, anon, authenticated;
grant select on public.bot_usuarios to authenticated;
drop policy if exists "admin ve los usuarios del bot" on public.bot_usuarios;
create policy "admin ve los usuarios del bot" on public.bot_usuarios
  for select to authenticated using ((select public.es_admin()));

notify pgrst, 'reload schema';
commit;
