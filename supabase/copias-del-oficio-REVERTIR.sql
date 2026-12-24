-- Deshace la migración 20261222120000_copias_del_oficio_y_cargo_del_archivo.
-- Las copias de oficios ya guardadas no se borran («not valid»: la regla vale solo para las
-- filas nuevas); el oficial del caso deja de ver el cargo de la Resolución de Archivo.
begin;

alter table public.documentos_generados drop constraint if exists documentos_generados_tipo_check;
alter table public.documentos_generados add constraint documentos_generados_tipo_check
  check (tipo in ('imputacion', 'acta_no_descargo', 'orden_sancion', 'archivo_leve')) not valid;

drop policy if exists "ve archivos de sus notas o es admin" on storage.objects;
create policy "ve archivos de sus notas o es admin" on storage.objects for select to authenticated
using (bucket_id = 'notas' and (
  public.es_admin()
  or owner_id = (select auth.uid())::text
  or exists (
    select 1 from public.notas_informativas n
    where n.oficial_constato_cip = public.cip_actual()
      and (objects.name in (n.archivo_nota_path, n.archivo_reincorporacion_path, n.archivo_descargo_path, n.archivo_orden_notificacion_path)
           or n.seguimiento_faltas @> jsonb_build_array(jsonb_build_object('archivo_path', objects.name)))
  )
  or exists (
    select 1 from public.documentos_generados d
    join public.notas_informativas n on n.id = d.nota_id
    where d.archivo_path = objects.name and n.oficial_constato_cip = public.cip_actual()
  )
));

commit;
