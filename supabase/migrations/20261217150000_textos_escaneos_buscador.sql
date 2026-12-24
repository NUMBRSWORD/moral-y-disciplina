-- Buscador en expedientes: texto que la IA (o el PDF) ya leyó de cada escaneo
-- del caso (nota informativa, reincorporación, descargo, expediente firmado,
-- cargo del archivo), para poder buscar cualquier palabra dentro.
-- Mismos permisos que los casos: el administrador todo; cada oficial solo los
-- textos de los casos que constató. El texto se guarda desde la página.
-- Aditiva. Para deshacerla: supabase/textos-escaneos-REVERTIR.sql
begin;

create table if not exists public.textos_escaneos (
  nota_id uuid not null references public.notas_informativas(id) on delete cascade,
  path text not null,
  tipo text not null check (tipo in ('nota', 'reincorporacion', 'descargo', 'expediente', 'cargo_archivo', 'otro')),
  texto text not null check (length(texto) <= 300000),
  leido_at timestamptz not null default now(),
  leido_por uuid default auth.uid(),
  primary key (nota_id, path)
);
alter table public.textos_escaneos enable row level security;
revoke all on public.textos_escaneos from public, anon, authenticated;
grant select, insert, update on public.textos_escaneos to authenticated;

drop policy if exists "ve textos de sus casos o es admin" on public.textos_escaneos;
create policy "ve textos de sus casos o es admin" on public.textos_escaneos
  for select to authenticated using (
    (select public.es_admin()) or exists (
      select 1 from public.notas_informativas n
      where n.id = textos_escaneos.nota_id and n.oficial_constato_cip = (select public.cip_actual())));

drop policy if exists "guarda textos de sus casos o es admin" on public.textos_escaneos;
create policy "guarda textos de sus casos o es admin" on public.textos_escaneos
  for insert to authenticated with check (
    (select public.es_admin()) or exists (
      select 1 from public.notas_informativas n
      where n.id = textos_escaneos.nota_id and n.oficial_constato_cip = (select public.cip_actual())));

drop policy if exists "actualiza textos de sus casos o es admin" on public.textos_escaneos;
create policy "actualiza textos de sus casos o es admin" on public.textos_escaneos
  for update to authenticated using (
    (select public.es_admin()) or exists (
      select 1 from public.notas_informativas n
      where n.id = textos_escaneos.nota_id and n.oficial_constato_cip = (select public.cip_actual())))
  with check (
    (select public.es_admin()) or exists (
      select 1 from public.notas_informativas n
      where n.id = textos_escaneos.nota_id and n.oficial_constato_cip = (select public.cip_actual())));

-- Minúsculas y sin tildes, letra por letra (no cambia la longitud del texto).
create or replace function public.sin_tildes(t text)
returns text language sql immutable set search_path = ''
as $$ select translate(lower(t), 'áàäâéèëêíìïîóòöôúùüûñ', 'aaaaeeeeiiiioooouuuun') $$;

-- Busca casos cuyo texto escaneado contenga TODAS las palabras. Corre con los
-- permisos de quien busca (security invoker): cada uno solo encuentra lo suyo.
create or replace function public.buscar_texto_escaneos(p_q text)
returns table (nota_id uuid, tipo text, fragmento text)
language sql stable security invoker set search_path = ''
as $$
  with q as (
    select array_remove(regexp_split_to_array(public.sin_tildes(btrim(coalesce(p_q, ''))), '\s+'), '') as t
  )
  select e.nota_id, e.tipo,
         substr(e.texto, greatest(1, strpos(public.sin_tildes(e.texto), q.t[1]) - 80), 220) as fragmento
  from public.textos_escaneos e, q
  where cardinality(q.t) > 0 and length(array_to_string(q.t, '')) >= 3
    and not exists (select 1 from unnest(q.t) w where strpos(public.sin_tildes(e.texto), w) = 0)
  order by e.leido_at desc
  limit 60
$$;
revoke all on function public.buscar_texto_escaneos(text) from public, anon;
grant execute on function public.buscar_texto_escaneos(text) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
