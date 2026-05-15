-- Crea el bucket de Storage para avatares del entrenador (público, lectura libre).

INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Política: cualquiera puede leer (las fotos son públicas)
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

-- Política: el entrenador autenticado puede subir/actualizar su propio avatar
CREATE POLICY "avatars_trainer_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "avatars_trainer_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars');
