-- El N.º de la Resolución de Archivo lleva el año de Lima. Se tomaba el de la hora UTC, que
-- cambia cinco horas antes: una resolución generada el 31 de diciembre después de las 19:00
-- salía con el N.º 001 del año siguiente. No cambia ningún número ya dado.
-- Para deshacerla: supabase/anio-de-la-resolucion-REVERTIR.sql
begin;

create or replace function public.reservar_resolucion_archivo_leve(p_nota_id uuid)
returns text
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_existente text;
  v_anio integer := extract(year from now() at time zone 'America/Lima')::integer;
  v_correlativo integer;
  v_numero text;
begin
  if not (
    es_admin()
    or exists (
      select 1 from public.notas_informativas
      where id = p_nota_id and oficial_constato_cip = public.cip_actual()
    )
  ) then
    raise exception 'No autorizado para modificar esta nota.';
  end if;

  select archivo_leve_resolucion_numero into v_existente
  from public.notas_informativas where id = p_nota_id;

  if v_existente is not null and v_existente <> '' then
    return v_existente;
  end if;

  v_correlativo := public.siguiente_correlativo('archivo_leve', v_anio);
  v_numero := 'N° ' || lpad(v_correlativo::text, 3, '0') || '-' || v_anio || '-DIVOPUS VENTANILLA-COM.VENTANILLA';

  update public.notas_informativas
  set archivo_leve_resolucion_numero = v_numero
  where id = p_nota_id;

  return v_numero;
end;
$$;

commit;
