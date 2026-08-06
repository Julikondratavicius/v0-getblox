-- ═══════════════════════════════════════════════════════════════════════════
-- CLUB LABORATORIO — club de prueba exclusivo de la cuenta superadmin
--
-- Para qué: probar features de club (la Libreta, convocatorias, calendario)
-- sin entrar a un club real. Todos los datos son INVENTADOS.
--
-- Es el paso 1 de docs/superadmin-acceso.md: la cuenta superadmin tiene que
-- ser miembro REAL de este club, para poder cortar después el bypass que hoy
-- la deja entrar a cualquier club (paso 3).
--
-- Correr en el SQL Editor de Supabase. Idempotente: se puede correr N veces.
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_email    text := 'getbloxapp@gmail.com';   -- ← cuenta superadmin
  v_slug     text := 'laboratorio';
  v_uid      uuid;
  v_club_id  uuid;
  v_squad_id uuid;
  v_primera  uuid;
  v_hoy      date := (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date;
BEGIN
  -- ── 0. La cuenta ──────────────────────────────────────────────────────────
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(v_email);
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No existe el usuario %. Revisá el email antes de correr esto.', v_email;
  END IF;

  -- ── 1. El club ────────────────────────────────────────────────────────────
  SELECT id INTO v_club_id FROM public.clubs WHERE slug = v_slug;

  IF v_club_id IS NULL THEN
    INSERT INTO public.clubs (name, slug, sport, plan)
    VALUES ('Club Laboratorio', v_slug, ARRAY['rugby'], 'club_gym')
    RETURNING id INTO v_club_id;
  END IF;

  -- ── 2. Squads: Plantel (superior) + Primera ───────────────────────────────
  SELECT id INTO v_squad_id
  FROM public.squads
  WHERE club_id = v_club_id AND parent_squad_id IS NULL
  LIMIT 1;

  IF v_squad_id IS NULL THEN
    INSERT INTO public.squads (club_id, name, sport)
    VALUES (v_club_id, 'Plantel', 'rugby')
    RETURNING id INTO v_squad_id;
  END IF;

  SELECT id INTO v_primera
  FROM public.squads
  WHERE club_id = v_club_id AND parent_squad_id = v_squad_id AND name = 'Primera';

  IF v_primera IS NULL THEN
    INSERT INTO public.squads (club_id, name, sport, parent_squad_id)
    VALUES (v_club_id, 'Primera', 'rugby', v_squad_id)
    RETURNING id INTO v_primera;
  END IF;

  -- ── 3. La cuenta, adentro del club ────────────────────────────────────────
  -- Membresía real, no bypass de superadmin. Esto es lo que tiene que seguir
  -- funcionando cuando se corte el bypass.
  INSERT INTO public.workspace_memberships (user_id, workspace_type, workspace_id, role)
  VALUES (v_uid, 'club', v_club_id, 'club_admin')
  ON CONFLICT (user_id, workspace_type, workspace_id) DO UPDATE SET role = 'club_admin';

  INSERT INTO public.squad_staff (
    squad_id, user_id, role,
    can_view_medical, can_view_tactical, can_edit_roster, can_invite_staff,
    can_create_match_events, can_create_training_events, can_create_gym_events,
    can_create_travel_events, can_create_institutional_events
  ) VALUES (
    v_squad_id, v_uid, 'club_admin',
    true, true, true, true,
    true, true, true, true, true
  )
  ON CONFLICT (squad_id, user_id, role) DO UPDATE SET
    can_view_medical                = true,
    can_view_tactical               = true,
    can_edit_roster                 = true,
    can_invite_staff                = true,
    can_create_match_events         = true,
    can_create_training_events      = true,
    can_create_gym_events           = true,
    can_create_travel_events        = true,
    can_create_institutional_events = true;

  -- ── 4. Plantel de prueba — nombres inventados ─────────────────────────────
  -- 12 jugadores con puestos repartidos (1-8 forwards, 9-15 tres cuartos) y
  -- algunos estados distintos, para que el semáforo tenga qué mostrar.
  INSERT INTO public.players (
    club_id, current_squad_id, full_name, jersey_number, playing_position,
    player_status, date_of_birth
  )
  SELECT
    v_club_id, v_primera, s.full_name, s.jersey_number, s.playing_position,
    s.player_status, s.dob
  FROM (VALUES
    ('Ana Prueba',        1,  '1 - Pilar izquierdo',  'disponible',   DATE '1998-03-11'),
    ('Bruno Ensayo',      2,  '2 - Hooker',           'disponible',   DATE '1997-07-02'),
    ('Cami Muestra',      3,  '3 - Pilar derecho',    'disponible',   DATE '1999-01-25'),
    ('Dani Borrador',     4,  '4 - Segunda línea',    'lesionado',    DATE '1996-11-30'),
    ('Eli Testeo',        5,  '5 - Segunda línea',    'disponible',   DATE '2000-05-14'),
    ('Fran Simulacro',    6,  '6 - Ala',              'recuperacion', DATE '1995-09-08'),
    ('Gabi Probeta',      8,  '8 - Octavo',           'disponible',   DATE '1998-12-19'),
    ('Hugo Maqueta',      9,  '9 - Medio scrum',      'disponible',   DATE '2001-02-27'),
    ('Iña Bosquejo',     10,  '10 - Apertura',        'disponible',   DATE '1999-08-05'),
    ('Juli Croquis',     12,  '12 - Centro',          'suspendido',   DATE '1997-04-16'),
    ('Kim Prototipo',    14,  '14 - Wing',            'disponible_restriccion', DATE '2002-06-23'),
    ('Lu Referencia',    15,  '15 - Fullback',        'ausente',      DATE '1996-10-01')
  ) AS s(full_name, jersey_number, playing_position, player_status, dob)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.players p
    WHERE p.club_id = v_club_id AND p.full_name = s.full_name
  );

  -- ── 5. Calendario de prueba ───────────────────────────────────────────────
  -- Un entrenamiento HOY (para que la detección de "evento en curso" tenga qué
  -- detectar), uno pasado y un partido próximo.
  INSERT INTO public.club_events (club_id, squad_id, type, title, starts_at, ends_at, location, created_by)
  SELECT v_club_id, v_primera, e.type::public.event_type, e.title, e.starts_at, e.ends_at, e.location, v_uid
  FROM (VALUES
    ('entrenamiento', 'Entrenamiento Primera',
     (v_hoy + TIME '19:00') AT TIME ZONE 'America/Argentina/Buenos_Aires',
     (v_hoy + TIME '21:00') AT TIME ZONE 'America/Argentina/Buenos_Aires',
     'Cancha 1'),
    ('entrenamiento', 'Entrenamiento Primera',
     (v_hoy - 2 + TIME '19:00') AT TIME ZONE 'America/Argentina/Buenos_Aires',
     (v_hoy - 2 + TIME '21:00') AT TIME ZONE 'America/Argentina/Buenos_Aires',
     'Cancha 1'),
    ('partido', 'vs. Deportivo Ficticio',
     (v_hoy + 4 + TIME '15:30') AT TIME ZONE 'America/Argentina/Buenos_Aires',
     (v_hoy + 4 + TIME '17:00') AT TIME ZONE 'America/Argentina/Buenos_Aires',
     'Cancha de Deportivo Ficticio')
  ) AS e(type, title, starts_at, ends_at, location)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.club_events ce
    WHERE ce.club_id = v_club_id AND ce.title = e.title AND ce.starts_at = e.starts_at
  );

  RAISE NOTICE 'Club Laboratorio listo. club_id=%  slug=%  jugadores=%',
    v_club_id,
    v_slug,
    (SELECT count(*) FROM public.players WHERE club_id = v_club_id);
END $$;


-- ── Verificación: la membresía tiene que existir SIN mirar is_superadmin ────
-- Si esto devuelve 0 filas, no cortes el bypass todavía.
SELECT
  c.name        AS club,
  c.slug,
  wm.role       AS rol_workspace,
  ss.role       AS rol_staff,
  ss.can_edit_roster
FROM public.clubs c
JOIN public.workspace_memberships wm
  ON wm.workspace_id = c.id AND wm.workspace_type = 'club'
JOIN auth.users u
  ON u.id = wm.user_id
LEFT JOIN public.squads sq
  ON sq.club_id = c.id AND sq.parent_squad_id IS NULL
LEFT JOIN public.squad_staff ss
  ON ss.squad_id = sq.id AND ss.user_id = wm.user_id
WHERE c.slug = 'laboratorio'
  AND lower(u.email) = lower('getbloxapp@gmail.com');
