-- Días no laborables que el Poder Ejecutivo decreta para el sector público (y
-- feriados regionales que apliquen). Los feriados nacionales NO van aquí: el
-- código los calcula solo para cada año (lib/fechas.js, incluida Semana Santa).
-- La página, el bot y los avisos automáticos los excluyen del cómputo de plazos.
-- Lectura: usuarios aprobados. Alta y baja: solo el administrador.
-- Aditiva. Para deshacerla: supabase/dias-no-laborables-REVERTIR.sql
begin;

create table if not exists public.dias_no_laborables (
  fecha date primary key,
  motivo text not null check (length(btrim(motivo)) between 3 and 200),
  creado_por uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);

alter table public.dias_no_laborables enable row level security;
revoke all on public.dias_no_laborables from public, anon, authenticated;
grant select, insert, delete on public.dias_no_laborables to authenticated;

drop policy if exists "aprobados ven dias no laborables" on public.dias_no_laborables;
create policy "aprobados ven dias no laborables" on public.dias_no_laborables
  for select to authenticated using ((select public.esta_aprobado()));

drop policy if exists "admin agrega dias no laborables" on public.dias_no_laborables;
create policy "admin agrega dias no laborables" on public.dias_no_laborables
  for insert to authenticated with check ((select public.es_admin()));

drop policy if exists "admin quita dias no laborables" on public.dias_no_laborables;
create policy "admin quita dias no laborables" on public.dias_no_laborables
  for delete to authenticated using ((select public.es_admin()));

notify pgrst, 'reload schema';
commit;
