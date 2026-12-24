-- Deshace la migración 20261217120000_dias_no_laborables.
-- Los plazos vuelven a contarse solo con fines de semana y feriados nacionales.
-- OJO: borra la lista de días no laborables cargada por el administrador.
begin;
drop table if exists public.dias_no_laborables;
notify pgrst, 'reload schema';
commit;
