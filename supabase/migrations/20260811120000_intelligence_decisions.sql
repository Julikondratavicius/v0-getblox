-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX INTELLIGENCE — memoria de decisión
--
-- La cadena completa: Observación → Señal → Decisión → Acción → Resultado.
--
-- Convive con `intelligence_case_feedback`, no la reemplaza. Son cosas
-- distintas y por eso no pueden compartir tabla:
--
--   · case_feedback  = una OPINIÓN por persona por caso (upsert). Aprende
--                      "¿esta combinación de reglas sirve?".
--   · decisions      = un LIBRO MAYOR append-only. Decidir dos veces sobre el
--                      mismo caso deja dos filas, y eso ES la historia.
--
-- Los índices únicos de una y otra son incompatibles: si `decisions` tuviera
-- el único de case_feedback, la segunda decisión pisaría a la primera.
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.intelligence_decisions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id    uuid NOT NULL REFERENCES public.clubs(id)   ON DELETE CASCADE,
  player_id  uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  author_id  uuid NOT NULL REFERENCES auth.users(id)     ON DELETE CASCADE,

  -- ── Señal: qué elevó el caso ─────────────────────────────────────────────
  signature      text    NOT NULL,
  rule_ids       text[]  NOT NULL,
  priority       text    NOT NULL,
  rules_version  integer NOT NULL DEFAULT 2,
  headline       text    NOT NULL,
  -- Copia CONGELADA de la evidencia que vio la persona al decidir. Las reglas
  -- se recalculan en cada request y el dato de origen puede cambiar; sin esta
  -- copia, dentro de tres meses la decisión no se puede interpretar.
  evidence       jsonb   NOT NULL DEFAULT '[]'::jsonb,
  recommendation text,

  -- ── Decisión: qué hizo la persona ────────────────────────────────────────
  -- `descartado` no es ausencia de decisión: es la decisión de no hacer nada,
  -- y es la que después permite medir cuánto de lo que Blox eleva es ruido.
  decision  text NOT NULL CHECK (decision IN ('accion', 'descartado', 'postergado')),
  verdict   text CHECK (verdict IN ('util', 'ruido')),
  note      text,

  -- ── Acción: qué se ejecutó ───────────────────────────────────────────────
  action_type    text,
  action_payload jsonb,
  action_status  text NOT NULL DEFAULT 'no_aplica'
                 CHECK (action_status IN ('no_aplica', 'pendiente', 'ejecutada', 'fallida')),
  -- Por qué falló, en castellano. Una acción que dice "ejecutada" cuando no
  -- llegó a nadie es peor que una que falla fuerte.
  action_error   text,
  executed_at    timestamptz,

  -- ── Resultado: diferido ──────────────────────────────────────────────────
  -- Hoy nadie llena esto automáticamente. Se guarda igual desde el día uno:
  -- el valor de la memoria aparece cuando hay meses de historia, y esa
  -- historia no se puede reconstruir hacia atrás.
  review_due_at     timestamptz,
  outcome           text CHECK (outcome IN ('mejoro', 'igual', 'empeoro', 'sin_datos')),
  outcome_note      text,
  outcome_at        timestamptz,
  outcome_author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Idempotencia del cliente, mismo patrón que `club_notes`: doble tap o
  -- reintento sin señal no puede mandar dos pushes.
  client_key text,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_intel_decisions_client_key
  ON public.intelligence_decisions (club_id, client_key)
  WHERE client_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_intel_decisions_club
  ON public.intelligence_decisions (club_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_intel_decisions_player
  ON public.intelligence_decisions (club_id, player_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_intel_decisions_signature
  ON public.intelligence_decisions (club_id, signature);

-- "Qué quedó abierto y ya venció" — el índice del outcome diferido.
CREATE INDEX IF NOT EXISTS idx_intel_decisions_pending_review
  ON public.intelligence_decisions (club_id, review_due_at)
  WHERE outcome IS NULL AND review_due_at IS NOT NULL;

ALTER TABLE public.intelligence_decisions ENABLE ROW LEVEL SECURITY;

-- ── Lectura: TODO el que puede leer el club ────────────────────────────────
-- Incluye `squad_staff` a propósito. La policy de `intelligence_case_feedback`
-- (20260806120000) mira solo `workspace_memberships` y por lo tanto DIVERGE de
-- `canReadClub()` en lib/club/access.ts, que también acepta squad_staff. Hoy no
-- se nota porque la API pega con service_role, pero es la misma trampa que ya
-- mordió con canEditRoster/getAccess. Acá no se repite.
DROP POLICY IF EXISTS "club_readers_view_decisions" ON public.intelligence_decisions;
CREATE POLICY "club_readers_view_decisions" ON public.intelligence_decisions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships wm
      WHERE wm.user_id        = auth.uid()
        AND wm.workspace_type = 'club'
        AND wm.workspace_id   = intelligence_decisions.club_id
    )
    OR EXISTS (
      SELECT 1
      FROM public.squad_staff ss
      JOIN public.squads s ON s.id = ss.squad_id
      WHERE ss.user_id = auth.uid()
        AND s.club_id  = intelligence_decisions.club_id
    )
    OR EXISTS (
      SELECT 1 FROM public.trainers t
      WHERE t.id = auth.uid() AND t.is_superadmin = true
    )
  );

-- ── Escritura: cada uno firma lo suyo ──────────────────────────────────────
-- Sin policy de DELETE a propósito: es un libro mayor. Un error se corrige con
-- una decisión nueva, no borrando la anterior.
DROP POLICY IF EXISTS "own_decisions_insert" ON public.intelligence_decisions;
CREATE POLICY "own_decisions_insert" ON public.intelligence_decisions
  FOR INSERT WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "own_decisions_update" ON public.intelligence_decisions;
CREATE POLICY "own_decisions_update" ON public.intelligence_decisions
  FOR UPDATE USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());

-- ── Anclar los veredictos viejos a su versión de reglas ────────────────────
-- Los que ya están guardados se emitieron con v1. Sin esta columna no se puede
-- distinguir un "útil" sobre las reglas viejas de uno sobre las nuevas.
ALTER TABLE public.intelligence_case_feedback
  ADD COLUMN IF NOT EXISTS rules_version integer NOT NULL DEFAULT 1;

NOTIFY pgrst, 'reload schema';
