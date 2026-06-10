-- ════════════════════════════════════════════════════════════════════════════
-- NUKE + RECREATE: Limpia TODO rastro de juanjofortuna@gmail.com
-- y del id huérfano 572ee117..., y crea el coach de cero.
--
-- Bullet-proof: no asume nada sobre el estado actual de la DB. Borra
-- por email Y por id huérfano por las dudas. Después usa ON CONFLICT
-- DO UPDATE para que el INSERT del trainer no pueda fallar por dup key.
-- ════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_user_id uuid;
  v_orphan_id uuid := '572ee117-5b5e-4e4b-b199-f16f4edd988c';
BEGIN
  -- ── 1. Nuke total ──────────────────────────────────────────────────────
  -- Trainers — por email O por id huérfano O por cualquier id de auth.users con ese email
  DELETE FROM public.trainers
  WHERE email = 'juanjofortuna@gmail.com'
     OR id = v_orphan_id
     OR id IN (SELECT id FROM auth.users WHERE email = 'juanjofortuna@gmail.com');

  -- Identities — por user_id que corresponda al email O al id huérfano
  DELETE FROM auth.identities
  WHERE user_id = v_orphan_id
     OR user_id IN (SELECT id FROM auth.users WHERE email = 'juanjofortuna@gmail.com');

  -- Users — por email O por id huérfano
  DELETE FROM auth.users
  WHERE email = 'juanjofortuna@gmail.com'
     OR id = v_orphan_id;

  RAISE NOTICE 'Limpieza completa. Creando user nuevo…';

  -- ── 2. Crear user en auth.users con TODOS los campos ───────────────────
  v_user_id := gen_random_uuid();

  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, invited_at,
    confirmation_token, confirmation_sent_at,
    recovery_token, recovery_sent_at,
    email_change_token_new, email_change, email_change_sent_at,
    email_change_token_current, email_change_confirm_status,
    last_sign_in_at,
    raw_app_meta_data, raw_user_meta_data,
    is_super_admin, created_at, updated_at,
    phone, phone_confirmed_at, phone_change, phone_change_token, phone_change_sent_at,
    banned_until, reauthentication_token, reauthentication_sent_at,
    is_sso_user, deleted_at, is_anonymous
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated',
    'juanjofortuna@gmail.com',
    crypt('Ninguna123', gen_salt('bf')),
    now(), NULL,
    '', NULL,
    '', NULL,
    '', '', NULL,
    '', 0,
    NULL,
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('full_name', 'Juanjo Fortuna'),
    false, now(), now(),
    NULL, NULL, '', '', NULL,
    NULL, '', NULL,
    false, NULL, false
  );

  -- ── 3. Identity para provider "email" ──────────────────────────────────
  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    jsonb_build_object(
      'sub', v_user_id::text,
      'email', 'juanjofortuna@gmail.com',
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    v_user_id::text,
    now(), now(), now()
  );

  -- ── 4. Trainer con ON CONFLICT (defensa extra) ─────────────────────────
  INSERT INTO public.trainers (id, name, email, role, plan)
  VALUES (v_user_id, 'Juanjo Fortuna', 'juanjofortuna@gmail.com', 'coach_solo', 'free')
  ON CONFLICT (id) DO UPDATE SET
    name  = EXCLUDED.name,
    email = EXCLUDED.email,
    role  = EXCLUDED.role,
    plan  = EXCLUDED.plan;

  RAISE NOTICE '✅ Coach recreado. user_id = %', v_user_id;
  RAISE NOTICE 'Login: coach.getblox.io con juanjofortuna@gmail.com / Ninguna123';
END $$;
