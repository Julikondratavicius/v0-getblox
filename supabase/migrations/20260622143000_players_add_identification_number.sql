-- Guarda el numero de identificacion informado al cargar jugadores por planilla.
-- No es UNIQUE todavia: puede variar por pais/tipo y aun no hay normalizacion de documento.

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS identification_number text;

CREATE INDEX IF NOT EXISTS idx_players_identification_number
  ON public.players (identification_number)
  WHERE identification_number IS NOT NULL;

NOTIFY pgrst, 'reload schema';
