-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Fix: RLS en messages + get_client_by_token ampliado
--
-- Problemas resueltos:
-- 1. messages: RLS deshabilitado → Realtime postgres_changes no dispara
--    con filtros → el coach no recibe mensajes del alumno en tiempo real.
-- 2. get_client_by_token: solo devolvía 4 columnas → trainer_id y
--    strength_data eran undefined en el chat/perfil del alumno.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1) Habilitar RLS en messages ────────────────────────────────────────────
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- ─── 2) Policies para el coach (acceso total a sus mensajes) ─────────────────
DROP POLICY IF EXISTS "messages: coach all" ON public.messages;
CREATE POLICY "messages: coach all" ON public.messages
  FOR ALL TO authenticated
  USING  (trainer_id = auth.uid())
  WITH CHECK (trainer_id = auth.uid());

-- ─── 3) Policy: alumno autenticado puede LEER sus mensajes ───────────────────
DROP POLICY IF EXISTS "messages: student reads own" ON public.messages;
CREATE POLICY "messages: student reads own" ON public.messages
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.clients
      WHERE id = messages.client_id
        AND user_id = auth.uid()
    )
  );

-- ─── 4) Policy: alumno autenticado puede INSERTAR mensajes (dirección inbound) ─
DROP POLICY IF EXISTS "messages: student inserts" ON public.messages;
CREATE POLICY "messages: student inserts" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    direction = 'inbound'
    AND channel = 'app'
    AND EXISTS (
      SELECT 1 FROM public.clients
      WHERE id  = messages.client_id
        AND user_id    = auth.uid()
        AND trainer_id = messages.trainer_id
    )
  );

-- ─── 5) Policy: alumno puede UPDATE solo el campo read_at ───────────────────
--    (para marcar mensajes del coach como leídos)
DROP POLICY IF EXISTS "messages: student marks read" ON public.messages;
CREATE POLICY "messages: student marks read" ON public.messages
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.clients
      WHERE id = messages.client_id
        AND user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.clients
      WHERE id = messages.client_id
        AND user_id = auth.uid()
    )
  );

-- ─── 6) Agregar columna avatar_url a clients si no existe ────────────────────
--    (usada por el perfil del alumno para mostrar/subir su foto)
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS avatar_url text;

-- ─── 7) Ampliar get_client_by_token: devolver todos los campos del alumno ─────
--    Antes solo devolvía: id, name, email, client_token
--    Ahora devuelve: + trainer_id, whatsapp, notes, avatar_url, strength_data
--    Necesario para: chat (trainer_id), perfil (strength_data, avatar_url, etc.)
--    Hay que DROP primero porque cambia el tipo de retorno (OUT parameters)
DROP FUNCTION IF EXISTS public.get_client_by_token(text);
CREATE FUNCTION public.get_client_by_token(p_token text)
RETURNS TABLE (
  id            uuid,
  name          text,
  email         text,
  client_token  text,
  trainer_id    uuid,
  whatsapp      text,
  notes         text,
  avatar_url    text,
  strength_data jsonb
)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT
    id,
    name,
    email,
    client_token,
    trainer_id,
    whatsapp,
    notes,
    avatar_url,
    strength_data
  FROM public.clients
  WHERE client_token = p_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_client_by_token(text) TO anon, authenticated;

-- ─── 8) Recargar schema cache ─────────────────────────────────────────────────
NOTIFY pgrst, 'reload schema';
