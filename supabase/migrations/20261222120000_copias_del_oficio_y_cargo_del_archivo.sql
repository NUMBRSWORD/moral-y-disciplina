-- Dos ajustes de permisos encontrados en la revisión general de diciembre de 2026.
-- No borra ni cambia ningún dato. Para deshacerla: supabase/copias-del-oficio-REVERTIR.sql
--
-- 1) Copia del Oficio de remisión. La página guarda una copia de cada documento que genera
--    (documentos_generados), pero la tabla solo aceptaba la imputación, el acta, la orden y
--    el archivo: la del oficio se rechazaba y nunca se guardó ninguna.
--
-- 2) Cargo de la Resolución de Archivo. Si lo subía el administrador, el oficial del caso no
--    podía abrirlo: la lista de archivos que puede leer es anterior a ese cargo.
begin;

alter table public.documentos_generados drop constraint if exists documentos_generados_tipo_check;
alter table public.documentos_generados add constraint documentos_generados_tipo_check
  check (tipo in ('imputacion', 'acta_no_descargo', 'orden_sancion', 'archivo_leve', 'oficio_remision'));

drop policy if exists "ve archivos de sus notas o es admin" on storage.objects;
create policy "ve archivos de sus notas o es admin" on storage.objects for select to authenticated
using (bucket_id = 'notas' and (
  (select public.es_admin())
  or owner_id = (select auth.uid())::text
  or exists (
    select 1 from public.notas_informativas n
    where n.oficial_constato_cip = (select public.cip_actual())
      and (objects.name in (n.archivo_nota_path, n.archivo_reincorporacion_path, n.archivo_descargo_path,
                            n.archivo_orden_notificacion_path, n.archivo_leve_notificacion_path)
           or n.seguimiento_faltas @> jsonb_build_array(jsonb_build_object('archivo_path', objects.name)))
  )
  or exists (
    select 1 from public.documentos_generados d
    join public.notas_informativas n on n.id = d.nota_id
    where d.archivo_path = objects.name and n.oficial_constato_cip = (select public.cip_actual())
  )
));

commit;
