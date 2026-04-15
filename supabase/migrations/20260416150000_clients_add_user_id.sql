-- Vincula cada cliente (alumno) con su cuenta de Supabase Auth
-- Permite que los alumnos se logueen con email + contraseña

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Índice único: un usuario de auth → un cliente (un alumno puede tener solo un perfil)
CREATE UNIQUE INDEX IF NOT EXISTS clients_user_id_key
  ON public.clients (user_id)
  WHERE user_id IS NOT NULL;
