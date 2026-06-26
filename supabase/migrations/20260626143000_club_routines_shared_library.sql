-- Shared club routine library.
-- Club routines keep their original trainer_id as creator, and are scoped to a club_id.

ALTER TABLE public.routines
  ADD COLUMN IF NOT EXISTS club_id uuid REFERENCES public.clubs(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS routines_club_id_idx
  ON public.routines (club_id, is_template, status, updated_at DESC)
  WHERE club_id IS NOT NULL;

COMMENT ON COLUMN public.routines.club_id IS
  'Club workspace that can see/manage the routine. Null means personal coach library.';

CREATE OR REPLACE FUNCTION public.can_manage_club_routines(p_club_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    public.is_superadmin()
    OR EXISTS (
      SELECT 1
      FROM public.squad_staff ss
      JOIN public.squads sq ON sq.id = ss.squad_id
      WHERE ss.user_id = auth.uid()
        AND sq.club_id = p_club_id
        AND (
          ss.role::text IN ('head_coach', 'strength_coach', 'club_admin')
          OR ss.can_create_training_events = true
          OR ss.can_create_gym_events = true
        )
    )
    OR EXISTS (
      SELECT 1
      FROM public.workspace_memberships wm
      WHERE wm.user_id = auth.uid()
        AND wm.workspace_type = 'club'
        AND wm.workspace_id = p_club_id
        AND wm.role IN ('head_coach', 'strength_coach', 'club_admin')
    );
$$;

GRANT EXECUTE ON FUNCTION public.can_manage_club_routines(uuid) TO authenticated;

-- Move Juanjo Fortuna's existing coach routines into his first club workspace.
-- If he is not linked to a club yet, this is a no-op and can be rerun after linking.
WITH target_club AS (
  SELECT wm.workspace_id AS club_id
  FROM public.workspace_memberships wm
  WHERE wm.user_id = '8c24fd32-9e3f-4374-a4af-16667b197fa8'::uuid
    AND wm.workspace_type = 'club'
  ORDER BY
    CASE wm.role
      WHEN 'club_admin' THEN 0
      WHEN 'head_coach' THEN 1
      WHEN 'strength_coach' THEN 2
      ELSE 3
    END,
    wm.joined_at ASC
  LIMIT 1
)
UPDATE public.routines r
SET club_id = target_club.club_id
FROM target_club
WHERE r.trainer_id = '8c24fd32-9e3f-4374-a4af-16667b197fa8'::uuid
  AND r.club_id IS NULL;

CREATE OR REPLACE FUNCTION public.list_club_routines(p_club_id uuid)
RETURNS TABLE (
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
  created_at timestamptz,
  updated_at timestamptz,
  creator_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_manage_club_routines(p_club_id) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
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
      r.created_at,
      r.updated_at,
      COALESCE(t.name, t.email, 'Coach') AS creator_name
    FROM public.routines r
    LEFT JOIN public.trainers t ON t.id = r.trainer_id
    WHERE r.club_id = p_club_id
      AND r.is_template = false
      AND r.status <> 'archived'
    ORDER BY r.updated_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_club_routine_templates(p_club_id uuid)
RETURNS TABLE (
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
  created_at timestamptz,
  updated_at timestamptz,
  creator_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_manage_club_routines(p_club_id) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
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
      r.created_at,
      r.updated_at,
      CASE WHEN r.is_global THEN 'BLOX' ELSE COALESCE(t.name, t.email, 'Coach') END AS creator_name
    FROM public.routines r
    LEFT JOIN public.trainers t ON t.id = r.trainer_id
    WHERE r.status <> 'archived'
      AND (
        (r.club_id = p_club_id AND r.is_template = true)
        OR r.is_global = true
      )
    ORDER BY r.is_global ASC, r.updated_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_club_archived_routines(p_club_id uuid)
RETURNS TABLE (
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
  created_at timestamptz,
  updated_at timestamptz,
  creator_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_manage_club_routines(p_club_id) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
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
      r.created_at,
      r.updated_at,
      COALESCE(t.name, t.email, 'Coach') AS creator_name
    FROM public.routines r
    LEFT JOIN public.trainers t ON t.id = r.trainer_id
    WHERE r.club_id = p_club_id
      AND r.status = 'archived'
    ORDER BY r.updated_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_club_clients(p_club_id uuid)
RETURNS SETOF public.clients
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_manage_club_routines(p_club_id) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT c.*
    FROM public.players p
    JOIN public.clients c ON c.id = p.client_id
    WHERE p.club_id = p_club_id
      AND p.client_id IS NOT NULL
      AND c.archived_at IS NULL
    ORDER BY p.full_name ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.list_club_routines(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_club_routine_templates(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_club_archived_routines(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_club_clients(uuid) TO authenticated;

DROP POLICY IF EXISTS "routines_club_staff_all" ON public.routines;
CREATE POLICY "routines_club_staff_all" ON public.routines
  FOR ALL
  USING (
    club_id IS NOT NULL
    AND public.can_manage_club_routines(club_id)
  )
  WITH CHECK (
    club_id IS NOT NULL
    AND public.can_manage_club_routines(club_id)
  );

DROP POLICY IF EXISTS "routine_assignments_club_staff_select" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_select" ON public.routine_assignments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_assignments.routine_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  );

DROP POLICY IF EXISTS "routine_assignments_club_staff_insert" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_insert" ON public.routine_assignments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.routines r
      JOIN public.players p ON p.club_id = r.club_id AND p.client_id = routine_assignments.client_id
      WHERE r.id = routine_assignments.routine_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  );

DROP POLICY IF EXISTS "routine_assignments_club_staff_update" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_update" ON public.routine_assignments
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_assignments.routine_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_assignments.routine_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  );

DROP POLICY IF EXISTS "routine_assignments_club_staff_delete" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_delete" ON public.routine_assignments
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_assignments.routine_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  );

DROP POLICY IF EXISTS "routine_days_club_staff_all" ON public.routine_days;
CREATE POLICY "routine_days_club_staff_all" ON public.routine_days
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_days.routine_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_days.routine_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  );

DROP POLICY IF EXISTS "routine_sections_club_staff_all" ON public.routine_sections;
CREATE POLICY "routine_sections_club_staff_all" ON public.routine_sections
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM public.routine_days d
      JOIN public.routines r ON r.id = d.routine_id
      WHERE d.id = routine_sections.day_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.routine_days d
      JOIN public.routines r ON r.id = d.routine_id
      WHERE d.id = routine_sections.day_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  );

DROP POLICY IF EXISTS "routine_exercises_club_staff_all" ON public.routine_exercises;
CREATE POLICY "routine_exercises_club_staff_all" ON public.routine_exercises
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM public.routine_sections s
      JOIN public.routine_days d ON d.id = s.day_id
      JOIN public.routines r ON r.id = d.routine_id
      WHERE s.id = routine_exercises.section_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.routine_sections s
      JOIN public.routine_days d ON d.id = s.day_id
      JOIN public.routines r ON r.id = d.routine_id
      WHERE s.id = routine_exercises.section_id
        AND r.club_id IS NOT NULL
        AND public.can_manage_club_routines(r.club_id)
    )
  );

NOTIFY pgrst, 'reload schema';
