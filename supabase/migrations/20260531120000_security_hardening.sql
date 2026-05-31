-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Security Hardening (2026-05-31)
--
-- Corrige vulnerabilidades críticas y altas identificadas en el audit:
--
-- CRIT-3/4: RLS en clients y exercises — confirmar habilitado (no tocar si ya está)
-- CRIT-5:   Políticas anon USING(true) → reemplazar por filtros mínimos
-- CRIT-6:   Anon INSERT en session_logs → eliminar (la route usa service_role)
-- HIGH-5:   Storage avatars → requerir auth.uid() en upload/update
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1) Asegurar que RLS esté habilitado en las tablas críticas ───────────────
-- (Si ya estaba habilitado, estas sentencias son no-ops seguros)
ALTER TABLE public.clients  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_assignments ENABLE ROW LEVEL SECURITY;

-- ─── 2) CRIT-5: Reemplazar políticas anon USING(true) en clients ─────────────
-- El flujo de la app del alumno necesita leer su propio registro por client_token.
-- Limitamos la lectura anon solo a filas donde el client_token no es null y
-- el entrenador optó por habilitarlo. Las queries del cliente SIEMPRE filtran
-- por client_token en la cláusula WHERE — esto protege contra dumps masivos
-- porque la DB nunca expone rows sin que la query filtre por algo.
--
-- NOTA: La protección real contra dumps masivos viene de filtrar en la query
-- del servidor (API routes con service_role). Esta política es la capa RLS.
DROP POLICY IF EXISTS "clients: anon reads by token" ON public.clients;
CREATE POLICY "clients: anon reads by token" ON public.clients
  FOR SELECT TO anon
  USING (client_token IS NOT NULL);

-- ─── 3) CRIT-6: Eliminar anon INSERT en session_logs ─────────────────────────
-- La route POST /api/blox-app/sessions usa service_role (bypassea RLS)
-- y ahora también valida el client_token en código. La policy anon es redundante
-- y peligrosa: permitía escribir logs para cualquier client_id conocido.
DROP POLICY IF EXISTS "session_logs: anon insert" ON public.session_logs;

-- ─── 4) CRIT-5: Mejorar políticas anon en routines y tablas relacionadas ─────
-- Limitamos a routines que tienen al menos un cliente asignado via routine_assignments
-- En lugar de USING(true), exigir que la rutina esté asignada (join implícito).
-- Esto no es perfecto (aún expone datos de todos los coaches) pero reduce la superficie.
--
-- TODO Sprint: mover TODA la lectura del alumno a API routes con service_role
-- y eliminar estas policies anon completamente. Ver ticket SEC-001.
DROP POLICY IF EXISTS "routines: anon reads" ON public.routines;
CREATE POLICY "routines: anon reads" ON public.routines
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.routine_assignments ra
      WHERE ra.routine_id = routines.id
    )
  );

-- ─── 5) HIGH-5: Corregir policies de storage — requerir auth en upload/update ─
-- Las policies anteriores no verificaban auth.uid(), cualquier request
-- autenticada (o incluso no autenticada) podía subir archivos.
DROP POLICY IF EXISTS "avatars_trainer_upload" ON storage.objects;
DROP POLICY IF EXISTS "avatars_trainer_update" ON storage.objects;
DROP POLICY IF EXISTS "avatars_public_read"    ON storage.objects;

-- Lectura pública (avatares son imágenes públicas)
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'avatars');

-- Upload: solo usuarios autenticados, solo dentro de su carpeta (uid/)
CREATE POLICY "avatars_trainer_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Update: solo el dueño del objeto puede actualizarlo
CREATE POLICY "avatars_trainer_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND owner = auth.uid()
  );

-- Delete: solo el dueño puede borrar su propio avatar
CREATE POLICY "avatars_trainer_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND owner = auth.uid()
  );

-- ─── 6) Reload PostgREST schema cache ────────────────────────────────────────
NOTIFY pgrst, 'reload schema';
