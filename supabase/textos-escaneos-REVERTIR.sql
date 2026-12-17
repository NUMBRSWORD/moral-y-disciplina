-- Deshace la migración 20261217150000_textos_escaneos_buscador.
-- Borra los textos leídos de los escaneos (los escaneos en sí no se tocan).
begin;
drop function if exists public.buscar_texto_escaneos(text);
drop function if exists public.sin_tildes(text);
drop table if exists public.textos_escaneos;
notify pgrst, 'reload schema';
commit;
