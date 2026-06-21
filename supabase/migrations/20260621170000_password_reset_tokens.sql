-- Tabla para OTP de recuperación de contraseña del panel de club.
-- Tokens de 6 dígitos con expiración de 15 minutos, de un solo uso.
-- El hash SHA-256 del token es lo que se almacena (no el token en claro).

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email      text        NOT NULL,
  user_id    uuid        NOT NULL,
  token_hash text        NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
  used_at    timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS password_reset_tokens_email_idx
  ON public.password_reset_tokens (email);

-- RLS habilitado SIN políticas = tabla bloqueada para anon/authenticated.
-- El service_role key (usado en el API route) bypasea RLS por diseño de Supabase.
-- NUNCA agregar políticas SELECT/INSERT/UPDATE/DELETE públicas a esta tabla.
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
