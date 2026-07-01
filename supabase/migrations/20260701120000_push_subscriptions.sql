-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Suscripciones Web Push
--
-- Cada usuario puede tener varias suscripciones (un device = una suscripción).
-- El endpoint es único: si el mismo device re-suscribe, se actualiza.
--
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint   text        NOT NULL UNIQUE,
  p256dh     text        NOT NULL,
  auth       text        NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id ON public.push_subscriptions(user_id);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- El usuario gestiona solo sus propias suscripciones. El service_role bypasea RLS.
DROP POLICY IF EXISTS "user_manage_own_push" ON public.push_subscriptions;
CREATE POLICY "user_manage_own_push" ON public.push_subscriptions
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

NOTIFY pgrst, 'reload schema';
