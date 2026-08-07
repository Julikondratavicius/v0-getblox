-- ═══════════════════════════════════════════════════════════════════════════
-- Prender NOTAS únicamente en getbloxapp@gmail.com
--
-- "Únicamente" en serio: además de prenderla en esa cuenta, la apaga en
-- cualquier otra que la tenga. Si mañana se prueba en una segunda cuenta y
-- alguien vuelve a correr esto, la deja como estaba definido acá y no como
-- quedó por acumulación.
--
-- Requisito de la feature: Notas vive en el panel del club, así que esta cuenta
-- tiene que ser miembro de algún club. Con el seed del Club Laboratorio ya lo
-- es (supabase/scripts/seed-club-laboratorio.sql).
--
-- Idempotente. Correr a mano en el SQL Editor.
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_email text := 'getbloxapp@gmail.com';
  v_uid   uuid;
  v_off   int;
BEGIN
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = v_email;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No existe la cuenta %', v_email;
  END IF;

  -- Apagar donde no corresponde.
  UPDATE public.trainers
     SET features = features - 'notas'
   WHERE id <> v_uid
     AND jsonb_exists(coalesce(features, '{}'::jsonb), 'notas');
  GET DIAGNOSTICS v_off = ROW_COUNT;

  -- Prender donde sí.
  UPDATE public.trainers
     SET features = coalesce(features, '{}'::jsonb) || '{"notas": true}'::jsonb
   WHERE id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cuenta % no tiene fila en public.trainers.', v_email;
  END IF;

  RAISE NOTICE 'Notas prendida en %. Apagada en % cuenta(s).', v_email, v_off;
END $$;


-- ── Verificación: tiene que devolver exactamente una fila ───────────────────
SELECT u.email,
       t.features -> 'notas' AS notas,
       (SELECT count(*) FROM public.workspace_memberships m
         WHERE m.user_id = t.id AND m.workspace_type = 'club') AS clubes
  FROM public.trainers t
  JOIN auth.users u ON u.id = t.id
 WHERE jsonb_exists(coalesce(t.features, '{}'::jsonb), 'notas');


-- ── Para apagarla ──────────────────────────────────────────────────────────
-- UPDATE public.trainers SET features = features - 'notas'
--  WHERE jsonb_exists(coalesce(features, '{}'::jsonb), 'notas');
