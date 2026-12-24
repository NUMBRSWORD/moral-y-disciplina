-- La lectura del esquema imputacion_pnp (la herramienta de imputaciones de agosto de 2026)
-- queda solo para administradores, igual que el padrón de «public». No borra ni cambia datos.
-- Para deshacerla: supabase/lectura-imputacion-pnp-REVERTIR.sql
begin;

drop policy if exists "autenticados ven efectivos" on imputacion_pnp.efectivos;
drop policy if exists "solo admin ve efectivos" on imputacion_pnp.efectivos;
create policy "solo admin ve efectivos" on imputacion_pnp.efectivos for select to authenticated
  using ((select public.es_admin()) or (select imputacion_pnp.es_admin()));

drop policy if exists "autenticados ven casos" on imputacion_pnp.casos;
drop policy if exists "solo admin ve casos" on imputacion_pnp.casos;
create policy "solo admin ve casos" on imputacion_pnp.casos for select to authenticated
  using ((select public.es_admin()) or (select imputacion_pnp.es_admin()));

revoke all on imputacion_pnp.efectivos, imputacion_pnp.casos, imputacion_pnp.perfiles from anon;

commit;
