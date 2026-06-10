-- ════════════════════════════════════════════════════════════════════════════
-- FIX: Recrear coach juanjofortuna@gmail.com con TODOS los campos que
--      GoTrue requiere para el login con password.
--
-- Causa del 500 anterior:
--   El INSERT inicial dejó campos como confirmation_token, recovery_token,
--   email_change, email_change_token_new, etc. en NULL. GoTrue espera
--   string vacío '' en esas columnas; si están NULL, revienta al hacer
--   signInWithPassword con un 500.
--
-- Este script:
--   1. Borra el trainer roto (y sus dependencias en cascada)
--   2. Borra la identity rota
--   3. Borra el user roto
--   4. Re-crea TODO con los campos correctos
-- ════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_old_user_id uuid;
  v_user_id     uuid;
BEGIN
  -- ── 1. Encontrar y borrar el user roto ─────────────────────────────────
  SELECT id INTO v_old_user_id
  FROM auth.users
  WHERE email = 'juanjofortuna@gmail.com';

  IF v_old_user_id IS NOT NULL THEN
    RAISE NOTICE 'Borrando user roto (id=%)…', v_old_user_id;
    DELETE FROM public.trainers WHERE id = v_old_user_id;
    DELETE FROM auth.identities WHERE user_id = v_old_user_id;
    DELETE FROM auth.users WHERE id = v_old_user_id;
  END IF;

  -- ── 2. Crear de cero con TODOS los campos ──────────────────────────────
  v_user_id := gen_random_uuid();

  INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    invited_at,
    confirmation_token,
    confirmation_sent_at,
    recovery_token,
    recovery_sent_at,
    email_change_token_new,
    email_change,
    email_change_sent_at,
    email_change_token_current,
    email_change_confirm_status,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    created_at,
    updated_at,
    phone,
    phone_confirmed_at,
    phone_change,
    phone_change_token,
    phone_change_sent_at,
    banned_until,
    reauthentication_token,
    reauthentication_sent_at,
    is_sso_user,
    deleted_at,
    is_anonymous
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'juanjofortuna@gmail.com',
    crypt('Ninguna123', gen_salt('bf')),
    now(),
    NULL,
    '',                   -- confirmation_token: string vacío, no NULL
    NULL,
    '',                   -- recovery_token
    NULL,
    '',                   -- email_change_token_new
    '',                   -- email_change
    NULL,
    '',                   -- email_change_token_current
    0,                    -- email_change_confirm_status
    NULL,
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('full_name', 'Juanjo Fortuna'),
    false,
    now(),
    now(),
    NULL,
    NULL,
    '',                   -- phone_change
    '',                   -- phone_change_token
    NULL,
    NULL,
    '',                   -- reauthentication_token
    NULL,
    false,
    NULL,
    false
  );

  -- ── 3. Identity para el provider "email" ────────────────────────────────
  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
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
    now(),
    now(),
    now()
  );

  -- ── 4. Trainer con plan free ───────────────────────────────────────────
  INSERT INTO public.trainers (id, name, email, role, plan)
  VALUES (
    v_user_id,
    'Juanjo Fortuna',
    'juanjofortuna@gmail.com',
    'coach_solo',
    'free'
  );

  RAISE NOTICE '✅ Coach recreado correctamente. user_id = %', v_user_id;
  RAISE NOTICE 'Login: coach.getblox.io con juanjofortuna@gmail.com / Ninguna123';
END $$;
