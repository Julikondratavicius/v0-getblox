-- Vincula jugadores del plantel con el registro de client en la tabla clients.
-- Un jugador ES un cliente — misma persona, misma app del atleta.

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS players_client_id_idx ON public.players (client_id);
