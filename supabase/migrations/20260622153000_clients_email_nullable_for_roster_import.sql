-- Permite crear perfiles de cliente/jugador sin email.
-- En clubes, el email es opcional para evitar enviar invitaciones durante cargas de prueba o importaciones masivas.

ALTER TABLE public.clients
  ALTER COLUMN email DROP NOT NULL;

NOTIFY pgrst, 'reload schema';
