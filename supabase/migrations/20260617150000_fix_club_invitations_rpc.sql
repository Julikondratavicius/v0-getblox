-- Fix: 42702 column reference "id" is ambiguous en get_club_invitations.
-- Causa: RETURNS TABLE define un OUT param llamado "id" que conflictuaba
-- con trainers.id en el WHERE. Se califica explícitamente como trainers.id.

CREATE OR REPLACE FUNCTION public.get_club_invitations(p_club_id uuid)
RETURNS TABLE (
  id          uuid,
  email       text,
  role        text,
  status      text,
  created_at  timestamptz,
  accepted_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.trainers
    WHERE trainers.id = auth.uid() AND trainers.is_superadmin = true
  ) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT ci.id, ci.email, ci.role::text, ci.status, ci.created_at, ci.accepted_at
    FROM   public.club_invitations ci
    WHERE  ci.club_id = p_club_id
    ORDER  BY ci.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_invitations(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
