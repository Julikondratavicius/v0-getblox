-- Gate BLOX global routine templates by plan.
--
-- Product rule:
-- - BLOX global templates are visible in paid admin contexts.
-- - Free personal admins should not see or read them.
-- - Club admins/staff can read them from the club workspace even if their
--   personal trainer plan is free.

create or replace function public.can_read_blox_global_templates()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select
    public.is_superadmin()
    or exists (
      select 1
      from public.trainers t
      where t.id = auth.uid()
        and coalesce(t.plan, 'free') <> 'free'
    )
    or exists (
      select 1
      from public.workspace_memberships wm
      where wm.user_id = auth.uid()
        and wm.workspace_type = 'club'
    );
$$;

grant execute on function public.can_read_blox_global_templates() to authenticated, anon;

drop policy if exists "routines_global_templates_select" on public.routines;
create policy "routines_global_templates_select" on public.routines
  for select
  using (
    is_template = true
    and is_global = true
    and status <> 'archived'
    and public.can_read_blox_global_templates()
  );

drop policy if exists "routine_days_global_templates_select" on public.routine_days;
create policy "routine_days_global_templates_select" on public.routine_days
  for select
  using (exists (
    select 1 from public.routines r
    where r.id = routine_days.routine_id
      and r.is_template = true
      and r.is_global = true
      and r.status <> 'archived'
      and public.can_read_blox_global_templates()
  ));

drop policy if exists "routine_sections_global_templates_select" on public.routine_sections;
create policy "routine_sections_global_templates_select" on public.routine_sections
  for select
  using (exists (
    select 1
    from public.routine_days d
    join public.routines r on r.id = d.routine_id
    where d.id = routine_sections.day_id
      and r.is_template = true
      and r.is_global = true
      and r.status <> 'archived'
      and public.can_read_blox_global_templates()
  ));

drop policy if exists "routine_exercises_global_templates_select" on public.routine_exercises;
create policy "routine_exercises_global_templates_select" on public.routine_exercises
  for select
  using (exists (
    select 1
    from public.routine_sections s
    join public.routine_days d on d.id = s.day_id
    join public.routines r on r.id = d.routine_id
    where s.id = routine_exercises.section_id
      and r.is_template = true
      and r.is_global = true
      and r.status <> 'archived'
      and public.can_read_blox_global_templates()
  ));

drop function if exists public.list_club_routine_templates(uuid);

create or replace function public.list_club_routine_templates(p_club_id uuid)
returns table (
  id uuid,
  trainer_id uuid,
  club_id uuid,
  name text,
  description text,
  duration_weeks int,
  start_date date,
  share_token text,
  status text,
  is_template boolean,
  template_category text,
  is_global boolean,
  has_template boolean,
  template_meta jsonb,
  created_at timestamptz,
  updated_at timestamptz,
  creator_name text
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  if not public.can_manage_club_routines(p_club_id) then
    raise exception 'access_denied';
  end if;

  return query
    select
      r.id,
      r.trainer_id,
      r.club_id,
      r.name,
      r.description,
      r.duration_weeks,
      r.start_date,
      r.share_token,
      r.status,
      r.is_template,
      r.template_category,
      r.is_global,
      r.has_template,
      r.template_meta,
      r.created_at,
      r.updated_at,
      case when r.is_global then 'BLOX' else coalesce(t.name, t.email, 'Coach') end as creator_name
    from public.routines r
    left join public.trainers t on t.id = r.trainer_id
    where r.status <> 'archived'
      and (
        (r.club_id = p_club_id and r.is_template = true)
        or (r.is_global = true and public.can_read_blox_global_templates())
      )
    order by r.is_global asc, r.updated_at desc;
end;
$$;

grant execute on function public.list_club_routine_templates(uuid) to authenticated;

notify pgrst, 'reload schema';
