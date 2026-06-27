-- ═══════════════════════════════════════════════════════════════════════════
-- Player status expandido + availability_declared expandido
--
-- Cambios:
--   player_status: elimina 'licencia', agrega 'disponible_restriccion',
--                  'ausente', 'no_seleccionado'
--   availability_declared: agrega 'disponible_restriccion', 'lesionado',
--                          'recuperacion', 'suspendido', 'ausente'
--                          (mantiene 'no_disponible' y 'duda' para datos legacy)
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Migrar datos: 'licencia' → 'ausente' antes de cambiar el check
UPDATE public.players
   SET player_status = 'ausente'
 WHERE player_status = 'licencia';

-- 2. Actualizar CHECK de player_status
ALTER TABLE public.players
  DROP CONSTRAINT IF EXISTS players_player_status_check;

ALTER TABLE public.players
  ADD CONSTRAINT players_player_status_check
  CHECK (player_status IN (
    'disponible',
    'disponible_restriccion',
    'lesionado',
    'recuperacion',
    'suspendido',
    'ausente',
    'no_seleccionado'
  ));

-- 3. Actualizar CHECK de event_call_ups.availability_declared
ALTER TABLE public.event_call_ups
  DROP CONSTRAINT IF EXISTS event_call_ups_availability_declared_check;

ALTER TABLE public.event_call_ups
  ADD CONSTRAINT event_call_ups_availability_declared_check
  CHECK (availability_declared IN (
    'disponible',
    'disponible_restriccion',
    'lesionado',
    'recuperacion',
    'suspendido',
    'ausente',
    -- legacy values (datos existentes)
    'no_disponible',
    'duda'
  ));

NOTIFY pgrst, 'reload schema';
