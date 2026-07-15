-- Programacion de rutinas por atleta.
--
-- `assigned_at` queda como timestamp de creacion de la asignacion.
-- `starts_on` pasa a ser la fecha de inicio real del plan para ese atleta.
-- Esto permite dejar una proxima rutina programada sin pisar la rutina vigente.

alter table public.routine_assignments
  add column if not exists starts_on date;

update public.routine_assignments
set starts_on = (assigned_at at time zone 'America/Argentina/Buenos_Aires')::date
where starts_on is null;

create index if not exists idx_routine_assignments_client_schedule_active
  on public.routine_assignments (client_id, starts_on, end_date)
  where unassigned_at is null;

create or replace function public.assign_routine_to_client(
  p_routine_id     uuid,
  p_client_id      uuid,
  p_routine_name   text DEFAULT NULL,
  p_duration_weeks int  DEFAULT NULL,
  p_starts_on      date DEFAULT NULL
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_duration int;
  v_starts_on date := coalesce(p_starts_on, current_date);
  v_end_date timestamptz;
begin
  if not exists (
    select 1 from public.routines
    where id = p_routine_id and trainer_id = auth.uid()
  ) then
    raise exception 'Rutina no encontrada o no pertenece al coach';
  end if;

  if not exists (
    select 1 from public.clients
    where id = p_client_id and trainer_id = auth.uid()
  ) then
    raise exception 'Cliente no encontrado o no pertenece al coach';
  end if;

  if p_duration_weeks is not null then
    v_duration := greatest(1, least(52, p_duration_weeks));
  else
    select duration_weeks into v_duration
    from public.routines where id = p_routine_id;
  end if;

  v_duration := coalesce(v_duration, 4);
  v_end_date := (v_starts_on::timestamptz + (v_duration || ' weeks')::interval);

  -- Si arranca hoy, reemplaza la rutina vigente. Si arranca a futuro,
  -- se programa sin afectar lo que el atleta ve ahora.
  if v_starts_on <= current_date then
    update public.routine_assignments
    set unassigned_at = now()
    where client_id = p_client_id
      and unassigned_at is null
      and routine_id <> p_routine_id
      and coalesce(starts_on, (assigned_at at time zone 'America/Argentina/Buenos_Aires')::date) <= current_date;
  end if;

  update public.routine_assignments
  set unassigned_at = now()
  where client_id = p_client_id
    and routine_id = p_routine_id
    and unassigned_at is null;

  insert into public.routine_assignments (
    routine_id,
    client_id,
    starts_on,
    duration_weeks,
    end_date,
    kickoff_sent_at
  )
  values (
    p_routine_id,
    p_client_id,
    v_starts_on,
    v_duration,
    v_end_date,
    case when v_starts_on <= current_date then now() else null end
  );

  if p_routine_name is not null and v_starts_on <= current_date then
    update public.clients
    set current_routine_name = p_routine_name
    where id = p_client_id;
  end if;
end;
$$;

grant execute on function public.assign_routine_to_client(uuid, uuid, text, int, date) to authenticated;

create or replace function public.get_client_routine_preview(p_token text)
returns jsonb
language sql security definer stable set search_path = public as $$
  with cli as (
    select id from public.clients where client_token = p_token limit 1
  ),
  candidates as (
    select
      r.id,
      r.name,
      r.duration_weeks,
      r.start_date,
      ra.starts_on,
      ra.end_date,
      ra.assigned_at,
      case
        when coalesce(ra.starts_on, (ra.assigned_at at time zone 'America/Argentina/Buenos_Aires')::date) <= current_date
         and (ra.end_date is null or (ra.end_date at time zone 'America/Argentina/Buenos_Aires')::date >= current_date)
          then 0
        when coalesce(ra.starts_on, (ra.assigned_at at time zone 'America/Argentina/Buenos_Aires')::date) > current_date
          then 1
        else 2
      end as schedule_rank
    from public.routines r
    join public.routine_assignments ra on ra.routine_id = r.id and ra.unassigned_at is null
    join cli on cli.id = ra.client_id
    where r.status <> 'archived'
    order by
      schedule_rank asc,
      case when coalesce(ra.starts_on, (ra.assigned_at at time zone 'America/Argentina/Buenos_Aires')::date) <= current_date
        then coalesce(ra.starts_on, (ra.assigned_at at time zone 'America/Argentina/Buenos_Aires')::date)
      end desc,
      case when coalesce(ra.starts_on, (ra.assigned_at at time zone 'America/Argentina/Buenos_Aires')::date) > current_date
        then coalesce(ra.starts_on, (ra.assigned_at at time zone 'America/Argentina/Buenos_Aires')::date)
      end asc,
      ra.assigned_at desc
    limit 1
  ),
  rt as (
    select * from candidates where schedule_rank < 2
  )
  select jsonb_build_object(
    'id',             rt.id,
    'name',           rt.name,
    'duration_weeks', rt.duration_weeks,
    'start_date',     coalesce(rt.starts_on, rt.start_date),
    'starts_on',      rt.starts_on,
    'end_date',       rt.end_date,
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',          d.id,
        'name',        d.name,
        'order_index', d.order_index,
        'sections', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id',     s.id,
            'day_id', s.day_id,
            'name',   s.name,
            'exercises', coalesce((
              select jsonb_agg(jsonb_build_object(
                'id', e.id, 'section_id', e.section_id, 'name', e.name,
                'sets', e.sets, 'reps', e.reps
              ) order by e.order_index)
              from public.routine_exercises e where e.section_id = s.id
            ), '[]'::jsonb)
          ) order by s.order_index)
          from public.routine_sections s where s.day_id = d.id
        ), '[]'::jsonb)
      ) order by d.order_index)
      from public.routine_days d where d.routine_id = rt.id
    ), '[]'::jsonb)
  )
  from rt;
$$;

grant execute on function public.get_client_routine_preview(text) to anon, authenticated;

notify pgrst, 'reload schema';
