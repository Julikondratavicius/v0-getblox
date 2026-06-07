-- ================================================================
-- MIGRACIÓN: WOD Feed — Blox
-- Tablas: wods, wod_scores, wod_reactions
-- Nota: no creamos coach_athletes porque ya existe `clients`
--       con trainer_id (coach) y user_id (atleta autenticado)
-- ================================================================

-- 1. TABLA: wods
CREATE TABLE IF NOT EXISTS public.wods (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  box_slug            TEXT,
  title               TEXT NOT NULL,
  description         TEXT,
  type                TEXT CHECK (type IN (
    'strength', 'metcon', 'endurance',
    'skill', 'hyrox', 'benchmark', 'custom'
  )) DEFAULT 'custom',
  score_type          TEXT CHECK (score_type IN (
    'time', 'reps', 'rounds', 'weight',
    'calories', 'distance', 'pass_fail', 'custom'
  )) DEFAULT 'reps',
  rx_description      TEXT,
  scaled_description  TEXT,
  notes               TEXT,
  scheduled_date      DATE NOT NULL,
  published_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- 2. TABLA: wod_scores
CREATE TABLE IF NOT EXISTS public.wod_scores (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wod_id        UUID NOT NULL REFERENCES public.wods(id) ON DELETE CASCADE,
  athlete_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score_value   TEXT NOT NULL,
  score_numeric NUMERIC,
  modality      TEXT CHECK (modality IN ('rx', 'scaled', 'masters', 'custom')) DEFAULT 'rx',
  rpe           INTEGER CHECK (rpe BETWEEN 1 AND 10),
  notes         TEXT,
  is_pr         BOOLEAN DEFAULT false,
  created_at    TIMESTAMPTZ DEFAULT now(),
  UNIQUE(wod_id, athlete_id)
);

-- 3. TABLA: wod_reactions
CREATE TABLE IF NOT EXISTS public.wod_reactions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wod_score_id  UUID NOT NULL REFERENCES public.wod_scores(id) ON DELETE CASCADE,
  from_user_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type          TEXT DEFAULT 'fistbump',
  created_at    TIMESTAMPTZ DEFAULT now(),
  UNIQUE(wod_score_id, from_user_id)
);

-- 4. ÍNDICES
CREATE INDEX IF NOT EXISTS idx_wods_coach_date    ON public.wods(coach_id, scheduled_date DESC);
CREATE INDEX IF NOT EXISTS idx_wods_published     ON public.wods(published_at) WHERE published_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_wod_scores_wod     ON public.wod_scores(wod_id);
CREATE INDEX IF NOT EXISTS idx_wod_scores_athlete ON public.wod_scores(athlete_id);

-- 5. ROW LEVEL SECURITY
ALTER TABLE public.wods         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wod_scores   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wod_reactions ENABLE ROW LEVEL SECURITY;

-- ── POLÍTICAS: wods ──────────────────────────────────────────────────────────

-- Coach gestiona sus propios WODs
CREATE POLICY "coaches_manage_own_wods" ON public.wods
  FOR ALL USING (auth.uid() = coach_id);

-- Atletas ven WODs publicados de sus coaches (via tabla clients)
CREATE POLICY "athletes_read_coach_wods" ON public.wods
  FOR SELECT USING (
    published_at IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.clients c
      WHERE c.user_id  = auth.uid()
        AND c.trainer_id = wods.coach_id
        AND c.archived_at IS NULL
    )
  );

-- WODs publicados son públicos (BoxTV, sin auth)
CREATE POLICY "public_published_wods" ON public.wods
  FOR SELECT USING (published_at IS NOT NULL);

-- ── POLÍTICAS: wod_scores ────────────────────────────────────────────────────

-- Atletas gestionan sus propios scores
CREATE POLICY "athletes_manage_own_scores" ON public.wod_scores
  FOR ALL USING (auth.uid() = athlete_id);

-- Todos los atletas del mismo coach ven el leaderboard
CREATE POLICY "athletes_read_group_scores" ON public.wod_scores
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.wods w
      JOIN public.clients c ON c.trainer_id = w.coach_id
      WHERE w.id = wod_scores.wod_id
        AND c.user_id = auth.uid()
        AND c.archived_at IS NULL
    )
  );

-- Coaches ven todos los scores de sus WODs
CREATE POLICY "coaches_read_wod_scores" ON public.wod_scores
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.wods w
      WHERE w.id = wod_scores.wod_id
        AND w.coach_id = auth.uid()
    )
  );

-- ── POLÍTICAS: wod_reactions ─────────────────────────────────────────────────

CREATE POLICY "anyone_reads_reactions" ON public.wod_reactions
  FOR SELECT USING (true);

CREATE POLICY "athletes_manage_reactions" ON public.wod_reactions
  FOR ALL USING (auth.uid() = from_user_id);

NOTIFY pgrst, 'reload schema';
