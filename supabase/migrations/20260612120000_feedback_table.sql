-- ════════════════════════════════════════════════════════════════════════════
-- Tabla de feedback — opiniones de atletas y coaches sobre BLOX.
--
-- Categoría (general/bug/idea) + mensaje + screenshot opcional.
-- Cualquier usuario autenticado puede insertar. La lectura queda para el
-- service role / superadmin (no hay policy de SELECT).
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.feedback (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  source         text NOT NULL CHECK (source IN ('athlete', 'coach')),
  category       text CHECK (category IN ('general', 'bug', 'idea')),
  message        text NOT NULL,
  screenshot_url text,
  page           text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- Por si la tabla ya existía con un schema viejo
ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS category       text;
ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS screenshot_url text;

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Insert: cualquier usuario autenticado (atleta o coach)
DROP POLICY IF EXISTS "feedback_insert_authenticated" ON public.feedback;
CREATE POLICY "feedback_insert_authenticated"
  ON public.feedback FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE INDEX IF NOT EXISTS feedback_created_at_idx ON public.feedback (created_at DESC);

-- ── Bucket para screenshots de feedback ─────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('feedback', 'feedback', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "feedback_bucket_read"   ON storage.objects;
DROP POLICY IF EXISTS "feedback_bucket_insert" ON storage.objects;

CREATE POLICY "feedback_bucket_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'feedback');

CREATE POLICY "feedback_bucket_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'feedback');

NOTIFY pgrst, 'reload schema';
