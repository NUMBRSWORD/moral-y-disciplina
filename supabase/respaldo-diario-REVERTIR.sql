-- Deshace la migración 20261217140000_respaldo_diario_drive.
-- Detiene el respaldo diario. Los respaldos ya subidos siguen en Drive.
begin;
select cron.unschedule(jobid) from cron.job where jobname = 'respaldo-diario-0300';
drop function if exists public.secreto_respaldo_valido(text);
delete from vault.secrets where name = 'respaldo_cron_secret';
drop table if exists public.respaldos_base;
notify pgrst, 'reload schema';
commit;
