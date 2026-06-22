-- Mantiene players.user_id alineado con clients.user_id cuando el atleta
-- reclama su app por /c/{client_token}. Esto permite usar el mismo usuario
-- para la app de atleta y las funciones del club (calendario/disponibilidad).

CREATE OR REPLACE FUNCTION public.sync_players_user_id_from_client()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    UPDATE public.players
       SET user_id = NEW.user_id
     WHERE client_id = NEW.id
       AND (user_id IS NULL OR user_id = NEW.user_id);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_players_user_id_from_client ON public.clients;
CREATE TRIGGER trg_sync_players_user_id_from_client
AFTER INSERT OR UPDATE OF user_id ON public.clients
FOR EACH ROW
EXECUTE FUNCTION public.sync_players_user_id_from_client();

UPDATE public.players p
   SET user_id = c.user_id
  FROM public.clients c
 WHERE p.client_id = c.id
   AND c.user_id IS NOT NULL
   AND p.user_id IS NULL;

NOTIFY pgrst, 'reload schema';
