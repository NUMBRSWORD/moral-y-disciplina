-- Notificación de la Resolución de Archivo (Archivo del Procedimiento leve).
-- La Resolución de Archivo también se notifica al efectivo con cargo, igual que
-- la Orden de Sanción: hasta que se registre esa notificación, el caso archivado
-- no está cerrado. Mismo patrón que registrar_notificacion_orden.
-- Aditiva: no borra ni cambia ningún dato existente, salvo marcar como
-- notificados los casos archivados antes de este cambio (ver al final).
-- Para deshacerla: supabase/notificacion-archivo-REVERTIR.sql
begin;

alter table public.notas_informativas
  add column if not exists archivo_leve_notificada_at timestamptz,
  add column if not exists archivo_leve_notificacion_path text,
  add column if not exists archivo_leve_notificacion_nombre text;

-- Admin o el oficial dueño del caso. La fecha es la del día en que el efectivo
-- firmó el cargo: no antes de la Resolución ni después de hoy (hora de Lima).
create or replace function public.registrar_notificacion_archivo(
  p_nota_id uuid, p_fecha date, p_archivo_path text, p_archivo_nombre text
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare n public.notas_informativas%rowtype;
begin
  select * into n from public.notas_informativas where id = p_nota_id for update;
  if not found or not (
    coalesce(public.es_admin(), false)
    or coalesce(n.oficial_constato_cip = public.cip_actual(), false)
  ) then
    raise exception 'No autorizado para modificar esta nota.' using errcode = '42501';
  end if;
  if n.archivo_leve_generada_at is null then
    raise exception 'Primero genere la Resolución de Archivo.' using errcode = '22023';
  end if;
  if p_fecha is null
     or p_fecha > (now() at time zone 'America/Lima')::date
     or p_fecha < (n.archivo_leve_generada_at at time zone 'America/Lima')::date then
    raise exception 'La fecha de notificación debe estar entre la fecha de la Resolución y hoy.' using errcode = '22023';
  end if;
  if nullif(btrim(p_archivo_path), '') is null
     or p_archivo_path not like p_nota_id::text || '/%'
     or nullif(btrim(p_archivo_nombre), '') is null
     or length(p_archivo_nombre) > 255 then
    raise exception 'Adjunte el cargo de notificación firmado.' using errcode = '22023';
  end if;

  update public.notas_informativas
  set archivo_leve_notificada_at = (p_fecha::text || 'T12:00:00.000Z')::timestamptz,
      archivo_leve_notificacion_path = p_archivo_path,
      archivo_leve_notificacion_nombre = p_archivo_nombre
  where id = p_nota_id;
end;
$$;

revoke all on function public.registrar_notificacion_archivo(uuid, date, text, text) from public, anon;
grant execute on function public.registrar_notificacion_archivo(uuid, date, text, text) to authenticated;

-- Casos archivados antes de este registro (todos de noviembre de 2026): por
-- decisión del administrador quedan como notificados, con la fecha de su
-- Resolución y sin cargo adjunto (se puede adjuntar después desde la página).
update public.notas_informativas
set archivo_leve_notificada_at =
  ((archivo_leve_generada_at at time zone 'America/Lima')::date::text || 'T12:00:00.000Z')::timestamptz
where archivo_leve_generada_at is not null
  and archivo_leve_generada_at < '2026-12-01T05:00:00Z'
  and archivo_leve_notificada_at is null;

notify pgrst, 'reload schema';
commit;
