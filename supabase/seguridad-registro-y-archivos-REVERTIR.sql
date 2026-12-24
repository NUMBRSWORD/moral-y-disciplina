-- Deshace la migración 20261217130000_seguridad_registro_y_archivos.
-- Vuelve a aprobar sola la cuenta nueva con correo @moralydisciplina.local
-- confirmado y a permitir subir archivos en la carpeta de cualquier caso.
begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.profiles (id, email, role, estado)
  values (
    new.id,
    new.email,
    'viewer',
    case
      when new.email_confirmed_at is not null
       and lower(split_part(new.email, '@', 2)) = 'moralydisciplina.local'
      then 'aprobado'
      else 'pendiente'
    end
  );
  return new;
end;
$$;

drop policy if exists "notas solo en carpeta de caso propio" on storage.objects;

commit;
