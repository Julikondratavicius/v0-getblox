-- ═══════════════════════════════════════════════════════════════════════════
-- NOTAS — color y fijado (vista Board)
--
-- Tres columnas para que el hilo pueda verse como un tablero de post-its sin
-- dejar de ser el mismo dato que ya se ve como historial. Board y Timeline son
-- dos lecturas de esta misma tabla, no dos features.
--
-- Idempotente. Correr a mano en el SQL Editor.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.club_notes
  -- El NOMBRE del color, nunca el HEX. La paleta se puede reafinar sin migrar
  -- una sola fila, y una nota vieja nunca queda con un color que ya no existe.
  ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT 'neutral',

  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false,

  -- Fijado con vencimiento — la vuelta de tuerca sobre Keep, donde todo lo
  -- fijado termina siendo ruido permanente. NULL = fijada hasta que la
  -- despeguen a mano. Se resuelve a una fecha al momento de fijar: si el
  -- entrenamiento se mueve, el pin no lo sigue (y la UI lo dice).
  ADD COLUMN IF NOT EXISTS pin_until timestamptz;

-- El color se valida acá y no con un enum: agregar uno a la paleta no puede
-- obligar a una migración.
DO $$
BEGIN
  ALTER TABLE public.club_notes DROP CONSTRAINT IF EXISTS club_notes_color_check;
  ALTER TABLE public.club_notes
    ADD CONSTRAINT club_notes_color_check
    CHECK (color IN ('neutral','verde','agua','arena','durazno','rosa','lavanda','limon'));
END $$;

-- Las fijadas vigentes se leen aparte del resto, así que se indexan aparte.
CREATE INDEX IF NOT EXISTS club_notes_pinned_idx
  ON public.club_notes (club_id, created_at DESC)
  WHERE pinned = true AND deleted_at IS NULL;


-- ── Verificación ────────────────────────────────────────────────────────────
SELECT column_name, data_type, column_default
  FROM information_schema.columns
 WHERE table_schema = 'public' AND table_name = 'club_notes'
   AND column_name IN ('color', 'pinned', 'pin_until')
 ORDER BY column_name;
