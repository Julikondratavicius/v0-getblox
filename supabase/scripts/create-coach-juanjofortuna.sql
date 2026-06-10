-- ════════════════════════════════════════════════════════════════════════════
-- Crear coach juanjofortuna@gmail.com con plan FREE.
--
-- IMPORTANTE — sobre "que entre logueado directamente":
--   Supabase NO permite pre-loguear desde la DB. Las sesiones se generan
--   cuando el usuario hace login con su email + password en el browser.
--
--   Lo que sí podemos hacer (y es lo que hace este script):
--     1. Crear el user en auth.users con email confirmado y password seteada
--     2. Crear el trainer asociado con plan='free'
--
--   Decile a Juanjo que entre a coach.getblox.io con:
--     Email:       juanjofortuna@gmail.com
--     Contraseña:  Ninguna123
--   En el primer login va a quedar autenticado y va a poder cambiar la
--   contraseña desde Perfil → Configuración.
--
-- IDEMPOTENTE: si el email ya existe en auth.users, el script aborta y no
-- pisa nada (no resetea password ni cambia el plan).
-- ════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_user_id uuid;
  v_existing_user_id uuid;
BEGIN
  -- 1. Verificar que no exista ya en auth.users
  SELECT id INTO v_existing_user_id
  FROM auth.users
  WHERE email = 'juanjofortuna@gmail.com';

  IF v_existing_user_id IS NOT NULL THEN
    RAISE EXCEPTION 'El email juanjofortuna@gmail.com ya existe en auth.users (id=%). Aborto para no pisar.', v_existing_user_id;
  END IF;

  -- 2. Generar id y crear user en auth.users
  v_user_id := gen_random_uuid();

  INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    is_anonymous
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'juanjofortuna@gmail.com',
    crypt('Ninguna123', gen_salt('bf')),
    now(),                                              -- email_confirmed_at: confirmado al toque
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('full_name', 'Juanjo Fortuna'),
    now(),
    now(),
    false
  );

  -- 3. Crear identity para el provider email (Supabase la usa para vincular)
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
    jsonb_build_object('sub', v_user_id::text, 'email', 'juanjofortuna@gmail.com', 'email_verified', true),
    'email',
    v_user_id::text,
    now(),
    now(),
    now()
  );

  -- 4. Crear el trainer asociado con plan='free'
  --    Si la migración 20260607130000 (features + is_superadmin) está aplicada,
  --    esos campos toman su default (features = '{}', is_superadmin = false).
  INSERT INTO public.trainers (id, name, email, role, plan)
  VALUES (
    v_user_id,
    'Juanjo Fortuna',
    'juanjofortuna@gmail.com',
    'coach_solo',
    'free'
  );

  RAISE NOTICE 'Coach creado correctamente. user_id = %', v_user_id;
  RAISE NOTICE 'Login en coach.getblox.io con: juanjofortuna@gmail.com / Ninguna123';
END $$;
