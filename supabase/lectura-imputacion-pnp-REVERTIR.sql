-- Deshace la migración 20261222130000_lectura_imputacion_pnp_solo_admin: vuelve a dejar leer
-- el padrón y los casos de ese esquema a toda cuenta con sesión iniciada. Úselo solo si la
-- herramienta de imputaciones dejara de funcionar y se necesitara de inmediato.
begin;

drop policy if exists "solo admin ve efectivos" on imputacion_pnp.efectivos;
drop policy if exists "autenticados ven efectivos" on imputacion_pnp.efectivos;
create policy "autenticados ven efectivos" on imputacion_pnp.efectivos for select to authenticated using (true);

drop policy if exists "solo admin ve casos" on imputacion_pnp.casos;
drop policy if exists "autenticados ven casos" on imputacion_pnp.casos;
create policy "autenticados ven casos" on imputacion_pnp.casos for select to authenticated using (true);

grant select on imputacion_pnp.efectivos, imputacion_pnp.casos, imputacion_pnp.perfiles to anon;

commit;
