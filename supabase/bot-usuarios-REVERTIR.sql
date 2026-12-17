-- Deshace 20261217170000_bot_usuarios.sql. El bot sigue usando su archivo de la PC.
begin;
drop table if exists public.bot_usuarios;
notify pgrst, 'reload schema';
commit;
