-- Revisión de seguridad (RLS / Security Advisor), diciembre de 2026.
-- Para deshacerla: supabase/seguridad-registro-y-archivos-REVERTIR.sql
--
-- 1) Registro de cuentas: handle_new_user aprobaba sola cualquier cuenta nueva
--    con correo «CIP@moralydisciplina.local» ya confirmado. Si en Auth el
--    registro público está abierto sin confirmación de correo (o se cambia algún
--    día), cualquiera con la llave pública de la página podía crearse
--    «CIP_AJENO@moralydisciplina.local», quedar aprobado y, por cip_actual(), ver
--    los casos de ese oficial. Ahora TODA cuenta nueva nace «pendiente» y la
--    aprueba el administrador. Las cuentas existentes no cambian.
--
-- 2) Archivos del bucket «notas»: cualquier usuario aprobado podía SUBIR
--    archivos en la carpeta de cualquier caso (no leerlos). Ahora un oficial solo
--    sube dentro de la carpeta de un caso suyo («<id del caso>/...»); el
--    administrador, donde necesite (lotes, roles de servicio, archivo).
begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.profiles (id, email, role, estado)
  values (new.id, new.email, 'viewer', 'pendiente');
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

drop policy if exists "notas solo en carpeta de caso propio" on storage.objects;
create policy "notas solo en carpeta de caso propio" on storage.objects
  as restrictive for insert to authenticated
  with check (
    bucket_id <> 'notas'
    or (select public.es_admin())
    or exists (
      select 1 from public.notas_informativas n
      where n.id::text = (storage.foldername(name))[1]
        and n.oficial_constato_cip = (select public.cip_actual())
    )
  );

commit;
