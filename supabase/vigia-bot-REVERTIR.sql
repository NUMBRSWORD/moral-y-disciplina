-- Deshace 20261217160000_vigia_bot.sql (no toca datos de casos).
begin;
select cron.unschedule(jobid) from cron.job where jobname = 'vigia-bot-10min';
drop function if exists public.secreto_vigia_valido(text);
delete from vault.secrets where name = 'vigia_cron_secret';
drop table if exists public.bot_latido;
notify pgrst, 'reload schema';
commit;
