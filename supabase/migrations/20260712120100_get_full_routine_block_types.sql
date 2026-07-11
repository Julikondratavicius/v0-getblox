-- Actualiza get_full_routine para incluir el tipo/config de bloque en cada sección
-- (Fase 1 tipos de bloque, ver 20260712120000_routine_block_types.sql).
--
-- Los ejercicios ya usan to_jsonb(e) → superset_group fluye solo. Las secciones
-- se arman a mano, así que hay que agregar 'type' y 'config' explícitamente.
--
-- Idempotente (create or replace). Correr a mano en Supabase DESPUÉS de la
-- migración de tipos de bloque.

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
                'type', s.type,
                'config', s.config,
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
