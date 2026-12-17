-- Deshace la migración 20261216120000_notificacion_resolucion_archivo.
-- OJO: borra las fechas y los cargos de notificación de la Resolución de Archivo
-- registrados desde entonces (los PDF siguen en el bucket "notas"). La web y el
-- bot siguen funcionando: tratan el caso archivado como "por notificar".
begin;
drop function if exists public.registrar_notificacion_archivo(uuid, date, text, text);
alter table public.notas_informativas
  drop column if exists archivo_leve_notificada_at,
  drop column if exists archivo_leve_notificacion_path,
  drop column if exists archivo_leve_notificacion_nombre;
notify pgrst, 'reload schema';
commit;
