-- ═══════════════════════════════════════════════════════════════════════════
-- NOTAS — hilo interno del cuerpo técnico de un club
--
-- Reemplaza el último pedazo del stack viejo que BLOX no tocó: el bloc de
-- notas del celular. No es el chat con el atleta (`messages`), que es otra
-- cosa y vive en otro lado: acá el autor y el lector son staff del club, y el
-- atleta no lo ve nunca, en ninguna pantalla.
--
-- Idempotente. Correr a mano en el SQL Editor.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.club_notes (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id   uuid NOT NULL REFERENCES public.clubs(id)  ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id),

  body text NOT NULL CHECK (length(btrim(body)) > 0),

  -- Contexto que BLOX pone solo. Los dos opcionales: una nota sin contexto es
  -- una nota válida y nunca bloquea el guardado.
  --   SET NULL: si borran el evento, la nota sobrevive.
  event_id uuid REFERENCES public.club_events(id) ON DELETE SET NULL,

  -- Respuesta a otra nota. UN SOLO NIVEL: la app nunca deja responder a una
  -- respuesta. Hilos anidados en una cancha son ilegibles.
  parent_id uuid REFERENCES public.club_notes(id) ON DELETE CASCADE,

  -- El UUID que genera el celular ANTES de mandar. Es la pieza que hace que la
  -- cola offline no sea un generador de duplicados: reintentar cinco veces
  -- desde el vestuario no crea cinco notas.
  client_key text NOT NULL,

  edited_at  timestamptz,
  deleted_at timestamptz,                          -- soft delete, siempre
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Idempotencia de la cola offline.
CREATE UNIQUE INDEX IF NOT EXISTS club_notes_client_key_idx
  ON public.club_notes (club_id, client_key);

CREATE INDEX IF NOT EXISTS club_notes_club_created_idx
  ON public.club_notes (club_id, created_at DESC) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS club_notes_event_idx
  ON public.club_notes (event_id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS club_notes_parent_idx
  ON public.club_notes (parent_id) WHERE deleted_at IS NULL;


-- Jugadores nombrados en la nota. Tabla aparte y no un array: permite el
-- índice que en F3 hace que la nota vuelva sola en el armador de convocatoria.
CREATE TABLE IF NOT EXISTS public.club_note_players (
  note_id   uuid NOT NULL REFERENCES public.club_notes(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id)    ON DELETE CASCADE,
  PRIMARY KEY (note_id, player_id)
);

CREATE INDEX IF NOT EXISTS club_note_players_player_idx
  ON public.club_note_players (player_id);


-- ── RLS ─────────────────────────────────────────────────────────────────────
-- Segundo cinturón. Las rutas pegan con service_role validando el permiso,
-- pero si alguna vez se lee con el cliente del browser, esto tiene que estar.
--
-- Nota: el gate de la feature (trainers.features.notas) NO vive acá — es una
-- decisión de producto que cambia seguido y no queremos migrar la base cada
-- vez. Acá vive lo que no puede fallar nunca: solo staff del club.

ALTER TABLE public.club_notes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_note_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_notes: staff lee" ON public.club_notes;
CREATE POLICY "club_notes: staff lee" ON public.club_notes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships m
       WHERE m.workspace_id = club_notes.club_id
         AND m.user_id = auth.uid()
    )
  );

-- Escribir: staff del club, y siempre en nombre propio. Nadie firma por otro.
DROP POLICY IF EXISTS "club_notes: staff escribe" ON public.club_notes;
CREATE POLICY "club_notes: staff escribe" ON public.club_notes
  FOR INSERT WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.workspace_memberships m
       WHERE m.workspace_id = club_notes.club_id
         AND m.user_id = auth.uid()
    )
  );

-- Editar y borrar: SOLO el autor. Un head coach no reescribe la observación
-- de su preparador físico.
DROP POLICY IF EXISTS "club_notes: autor edita" ON public.club_notes;
CREATE POLICY "club_notes: autor edita" ON public.club_notes
  FOR UPDATE USING (author_id = auth.uid());

DROP POLICY IF EXISTS "club_note_players: staff lee" ON public.club_note_players;
CREATE POLICY "club_note_players: staff lee" ON public.club_note_players
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.club_notes n
        JOIN public.workspace_memberships m ON m.workspace_id = n.club_id
       WHERE n.id = club_note_players.note_id
         AND m.user_id = auth.uid()
    )
  );


-- ── Verificación ────────────────────────────────────────────────────────────
SELECT tablename,
       (SELECT count(*) FROM pg_policies p WHERE p.tablename = t.tablename) AS policies,
       rowsecurity AS rls
  FROM pg_tables t
 WHERE schemaname = 'public' AND tablename IN ('club_notes', 'club_note_players');
