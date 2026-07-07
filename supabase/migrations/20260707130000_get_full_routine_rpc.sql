-- get_full_routine: lectura del árbol completo de una rutina en UNA sola llamada,
-- saltando la evaluación fila-por-fila de las policies RLS de routine_exercises.
--
-- Problema que resuelve:
--   Al abrir/usar una PLANTILLA GLOBAL de BLOX, el browser leía routine_exercises
--   con `section_id in (...)` bajo 4 policies permisivas apiladas (una de ellas
--   llama can_read_blox_global_templates(), security definer). El plan resultante
--   era patológico y Postgres cancelaba la query por statement timeout
--   ("[routinesRepo:getFullRoutine:exercises] canceling statement due to ...").
--
--   El resto del sistema que cruza fronteras de dueño ya usa RPCs security definer
--   (get_client_routine_preview, list_club_routine_templates). Este RPC alinea las
--   plantillas con ese patrón.
--
-- Control de acceso (equivalente a las policies de lectura, pero evaluado una vez):
--   - superadmin
--   - dueño de la rutina (trainer_id = auth.uid())
--   - plantilla global BLOX visible según plan (can_read_blox_global_templates)
--   - rutina de un club que el usuario puede gestionar (can_manage_club_routines)
--   - atleta con la rutina asignada (clients.user_id = auth.uid())

create or replace function public.get_full_routine(p_routine_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_routine public.routines;
  v_allowed boolean;
  v_result jsonb;
begin
  select * into v_routine from public.routines where id = p_routine_id;
  if not found then
    return null;
  end if;

  v_allowed :=
    -- service_role (páginas server: editar, aplicar, duplicar) → confianza total
    coalesce(
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb) ->> 'role',
      ''
    ) = 'service_role'
    or public.is_superadmin()
    or v_routine.trainer_id = auth.uid()
    or (
      v_routine.is_template
      and v_routine.is_global
      and v_routine.status <> 'archived'
      and public.can_read_blox_global_templates()
    )
    or (
      v_routine.club_id is not null
      and public.can_manage_club_routines(v_routine.club_id)
    )
    or exists (
      select 1
      from public.routine_assignments ra
      join public.clients c on c.id = ra.client_id
      where ra.routine_id = v_routine.id
        and c.user_id = auth.uid()
    );

  if not v_allowed then
    raise exception 'access_denied';
  end if;

  select jsonb_build_object(
    'routine', to_jsonb(v_routine),
    'assignedClientIds', coalesce((
      select jsonb_agg(ra.client_id)
      from public.routine_assignments ra
      where ra.routine_id = v_routine.id
        and ra.unassigned_at is null
    ), '[]'::jsonb),
    'days', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', d.id,
          'routine_id', d.routine_id,
          'name', d.name,
          'order_index', d.order_index,
          'sections', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'id', s.id,
                'day_id', s.day_id,
                'name', s.name,
                'order_index', s.order_index,
                'exercises', coalesce((
                  select jsonb_agg(to_jsonb(e) order by e.order_index)
                  from public.routine_exercises e
                  where e.section_id = s.id
                ), '[]'::jsonb)
              ) order by s.order_index
            )
            from public.routine_sections s
            where s.day_id = d.id
          ), '[]'::jsonb)
        ) order by d.order_index
      )
      from public.routine_days d
      where d.routine_id = v_routine.id
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.get_full_routine(uuid) to authenticated, anon;

notify pgrst, 'reload schema';
