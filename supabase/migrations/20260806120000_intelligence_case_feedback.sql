-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX INTELLIGENCE — veredicto del staff sobre cada caso
--
-- Nivel 1 (observa) y 2 (recomienda) no automatizan nada. Antes de dejar que
-- Blox ejecute, hay que saber qué señales sirvieron y cuáles fueron ruido.
-- Esta tabla es ese registro.
--
-- No guarda las señales: se recalculan en cada request y son determinísticas.
-- Guarda el VEREDICTO sobre una combinación de reglas, que es lo que enseña.
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.intelligence_case_feedback (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id    uuid NOT NULL REFERENCES public.clubs(id)   ON DELETE CASCADE,
  player_id  uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  author_id  uuid NOT NULL REFERENCES auth.users(id)     ON DELETE CASCADE,

  verdict    text NOT NULL CHECK (verdict IN ('util', 'ruido')),

  -- Huella del caso: qué reglas lo elevaron y con qué prioridad. Es lo que
  -- permite preguntar después "cuando se combinan estas reglas, ¿sirve?".
  -- Se calcula ordenando los rule ids, así que es estable entre requests.
  signature  text   NOT NULL,
  rule_ids   text[] NOT NULL,
  priority   text   NOT NULL,

  -- Copia del titular que vio la persona al opinar. Sin esto, dentro de tres
  -- meses el veredicto no se puede interpretar.
  headline   text NOT NULL,
  note       text,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Un veredicto por persona, por atleta, por tipo de caso. Cambiar de opinión
-- actualiza la fila en vez de acumular contradicciones.
CREATE UNIQUE INDEX IF NOT EXISTS idx_intelligence_feedback_unique
  ON public.intelligence_case_feedback (club_id, player_id, author_id, signature);

CREATE INDEX IF NOT EXISTS idx_intelligence_feedback_club
  ON public.intelligence_case_feedback (club_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_intelligence_feedback_verdict
  ON public.intelligence_case_feedback (club_id, verdict);

ALTER TABLE public.intelligence_case_feedback ENABLE ROW LEVEL SECURITY;

-- Lectura: miembros del club. La API igual pega con service_role y valida
-- aparte, esto es el segundo cinturón.
DROP POLICY IF EXISTS "club_members_view_intelligence_feedback" ON public.intelligence_case_feedback;
CREATE POLICY "club_members_view_intelligence_feedback" ON public.intelligence_case_feedback
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships wm
      WHERE wm.user_id = auth.uid()
        AND wm.workspace_type = 'club'
        AND wm.workspace_id = intelligence_case_feedback.club_id
    )
  );

-- Escritura: cada uno maneja su propio veredicto.
DROP POLICY IF EXISTS "own_intelligence_feedback" ON public.intelligence_case_feedback;
CREATE POLICY "own_intelligence_feedback" ON public.intelligence_case_feedback
  FOR ALL USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());

NOTIFY pgrst, 'reload schema';
