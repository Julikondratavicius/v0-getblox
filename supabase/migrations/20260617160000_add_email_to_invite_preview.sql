-- Agrega campo email al preview de invitación.
-- Necesario para que la página /club/unirse pueda mandar el OTP al email correcto
-- sin requerir que el usuario lo escriba manualmente.
-- Correr en el SQL Editor de Supabase.

CREATE OR REPLACE FUNCTION public.get_club_invite_preview(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'ok',              true,
    'email',           ci.email,
    'club_name',       c.name,
    'club_slug',       c.slug,
    'role',            ci.role,
    'invited_by_name', COALESCE(t.name, u.email),
    'status',          ci.status
  )
  INTO v_result
  FROM   public.club_invitations ci
  JOIN   public.clubs c ON c.id = ci.club_id
  LEFT JOIN auth.users u ON u.id = ci.invited_by
  LEFT JOIN public.trainers t ON t.id = ci.invited_by
  WHERE  ci.token = p_token;

  RETURN COALESCE(v_result, jsonb_build_object('ok', false, 'reason', 'not_found'));
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_invite_preview(text) TO authenticated, anon;

NOTIFY pgrst, 'reload schema';
