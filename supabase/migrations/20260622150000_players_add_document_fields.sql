-- Separa el documento del jugador en tipo y numero.
-- Mantiene identification_number por compatibilidad con cargas anteriores.

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS document_type text,
  ADD COLUMN IF NOT EXISTS document_number text;

UPDATE public.players
SET
  document_type = COALESCE(document_type, split_part(identification_number, ' ', 1)),
  document_number = COALESCE(
    document_number,
    NULLIF(trim(regexp_replace(identification_number, '^[^ ]+ ?', '')), '')
  )
WHERE identification_number IS NOT NULL
  AND (document_type IS NULL OR document_number IS NULL);

CREATE INDEX IF NOT EXISTS idx_players_document_number
  ON public.players (document_number)
  WHERE document_number IS NOT NULL;

NOTIFY pgrst, 'reload schema';
