-- Backfill de acceso a Agenda para jugadores de club existentes.
--
-- La app del atleta muestra el tab Agenda cuando player_has_club(client_token)
-- encuentra un player vinculado al client del token. Los jugadores creados por
-- /api/club/players ya quedan vinculados; este backfill cubre jugadores cargados
-- antes de ese flujo o por importaciones directas.

CREATE OR REPLACE FUNCTION public.backfill_club_player_client_links(p_club_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_player record;
  v_owner_id uuid;
  v_client_id uuid;
  v_client_user_id uuid;
  v_created int := 0;
  v_linked_existing int := 0;
  v_updated int := 0;
  v_skipped_no_owner int := 0;
  v_tokens_filled int := 0;
  v_last_count int := 0;
BEGIN
  -- Asegurar tokens para clients ya existentes antes de vincular players.
  UPDATE public.clients
     SET client_token = replace(gen_random_uuid()::text, '-', '')
   WHERE client_token IS NULL;
  GET DIAGNOSTICS v_last_count = ROW_COUNT;
  v_tokens_filled := v_tokens_filled + v_last_count;

  FOR v_player IN
    SELECT p.*
      FROM public.players p
     WHERE p.club_id = p_club_id
       AND p.client_id IS NULL
     ORDER BY p.created_at, p.id
  LOOP
    v_owner_id := NULL;
    v_client_id := NULL;
    v_client_user_id := NULL;

    -- 1. Match fuerte: misma cuenta auth.
    IF v_player.user_id IS NOT NULL THEN
      SELECT c.id, c.user_id
        INTO v_client_id, v_client_user_id
        FROM public.clients c
       WHERE c.user_id = v_player.user_id
       ORDER BY c.created_at ASC
       LIMIT 1;
    END IF;

    -- 2. Match por email case-insensitive.
    IF v_client_id IS NULL AND v_player.email IS NOT NULL THEN
      SELECT c.id, c.user_id
        INTO v_client_id, v_client_user_id
        FROM public.clients c
       WHERE c.email IS NOT NULL
         AND lower(c.email) = lower(v_player.email)
       ORDER BY
         CASE WHEN c.user_id IS NOT NULL THEN 0 ELSE 1 END,
         c.created_at ASC
       LIMIT 1;
    END IF;

    -- 3. Si no existe client, crearlo usando un responsable del club como trainer_id.
    IF v_client_id IS NULL THEN
      SELECT wm.user_id
        INTO v_owner_id
        FROM public.workspace_memberships wm
       WHERE wm.workspace_type = 'club'
         AND wm.workspace_id = v_player.club_id
       ORDER BY
         CASE wm.role
           WHEN 'club_admin' THEN 0
           WHEN 'head_coach' THEN 1
           WHEN 'strength_coach' THEN 2
           ELSE 3
         END,
         wm.joined_at ASC
       LIMIT 1;

      IF v_owner_id IS NULL THEN
        v_skipped_no_owner := v_skipped_no_owner + 1;
        CONTINUE;
      END IF;

      INSERT INTO public.clients (
        name,
        email,
        trainer_id,
        training_days_per_week,
        training_days,
        whatsapp,
        notes
      ) VALUES (
        v_player.full_name,
        v_player.email,
        v_owner_id,
        v_player.training_days_per_week,
        CASE
          WHEN v_player.training_days_per_week IS NULL THEN NULL
          ELSE v_player.training_days_per_week::text
        END,
        COALESCE(v_player.whatsapp, ''),
        COALESCE(v_player.notes, '')
      )
      RETURNING id, user_id INTO v_client_id, v_client_user_id;

      v_created := v_created + 1;
    ELSE
      v_linked_existing := v_linked_existing + 1;
    END IF;

    UPDATE public.players p
       SET client_id = v_client_id,
           user_id = COALESCE(p.user_id, v_client_user_id)
     WHERE p.id = v_player.id;

    v_updated := v_updated + 1;
  END LOOP;

  -- Cubrir cualquier client creado por esta funcion si la default no estaba activa.
  UPDATE public.clients
     SET client_token = replace(gen_random_uuid()::text, '-', '')
   WHERE client_token IS NULL;
  GET DIAGNOSTICS v_last_count = ROW_COUNT;
  v_tokens_filled := v_tokens_filled + v_last_count;

  RETURN jsonb_build_object(
    'club_id', p_club_id,
    'players_linked', v_updated,
    'clients_created', v_created,
    'linked_to_existing_clients', v_linked_existing,
    'skipped_no_club_owner', v_skipped_no_owner,
    'client_tokens_filled', v_tokens_filled
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.backfill_club_player_client_links(uuid) TO service_role;

-- Club Los Caranchos
SELECT public.backfill_club_player_client_links('53a28fa1-7f8c-41b3-8941-24fa3f8a4d0d'::uuid);

NOTIFY pgrst, 'reload schema';
