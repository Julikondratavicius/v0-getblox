-- ════════════════════════════════════════════════════════════════════════════
-- Fix: foto de perfil del atleta
--
-- Dos cosas:
--   1. Garantizar el bucket de Storage `avatars` + políticas (idempotente).
--      El error "no se pudo subir la imagen" se da cuando el bucket o sus
--      políticas no existen en el proyecto.
--   2. Recrear get_client_for_dashboard() para que devuelva avatar_url, así
--      la foto se muestra también en el ícono de la home (arriba a la derecha).
--
-- Correr una sola vez en el SQL Editor de Supabase.
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1) Bucket de avatares (público para lectura) ────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Políticas idempotentes sobre storage.objects para el bucket avatars
DROP POLICY IF EXISTS "avatars_public_read"     ON storage.objects;
DROP POLICY IF EXISTS "avatars_trainer_upload"  ON storage.objects;
DROP POLICY IF EXISTS "avatars_trainer_update"  ON storage.objects;
DROP POLICY IF EXISTS "avatars_auth_insert"     ON storage.objects;
DROP POLICY IF EXISTS "avatars_auth_update"     ON storage.objects;

-- Lectura pública (las fotos son públicas)
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

-- Cualquier usuario autenticado (coach o atleta) puede subir su foto
CREATE POLICY "avatars_auth_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars');

-- Y actualizarla (upsert sobre el mismo path)
CREATE POLICY "avatars_auth_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars')
  WITH CHECK (bucket_id = 'avatars');

-- ── 2) RPC del dashboard ahora devuelve avatar_url ──────────────────────────
DROP FUNCTION IF EXISTS public.get_client_for_dashboard(text);

CREATE FUNCTION public.get_client_for_dashboard(p_token text)
RETURNS TABLE (
  id            uuid,
  name          text,
  email         text,
  client_token  text,
  trainer_id    uuid,
  training_days text,
  user_id       uuid,
  avatar_url    text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  -- Prioridad 1: el usuario ya tiene este token vinculado (caso normal)
  SELECT id, name, email, client_token, trainer_id, training_days, user_id, avatar_url
  FROM public.clients
  WHERE user_id = auth.uid()
    AND client_token = p_token
    AND auth.uid() IS NOT NULL

  UNION ALL

  -- Prioridad 2: el usuario tiene un token diferente (redirect a su URL)
  SELECT id, name, email, client_token, trainer_id, training_days, user_id, avatar_url
  FROM public.clients
  WHERE user_id = auth.uid()
    AND client_token <> p_token
    AND auth.uid() IS NOT NULL

  UNION ALL

  -- Prioridad 3: token sin reclamar (primer acceso tras la invitación)
  SELECT id, name, email, client_token, trainer_id, training_days, user_id, avatar_url
  FROM public.clients
  WHERE client_token = p_token
    AND user_id IS NULL
    AND auth.uid() IS NOT NULL
    AND trainer_id <> auth.uid()

  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_client_for_dashboard(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
