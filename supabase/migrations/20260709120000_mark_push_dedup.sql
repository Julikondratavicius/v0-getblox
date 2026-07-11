-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams — Dedup para el push de "entraste al ranking"
--
-- Cuando una marca cruza el umbral y pasa a 'validated', se le avisa UNA sola
-- vez al dueño que entró al ranking. Este flag evita reenviar el aviso si la
-- marca recibe más validaciones después.
--
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.player_marks
  ADD COLUMN IF NOT EXISTS ranking_notified_at timestamptz;

NOTIFY pgrst, 'reload schema';
