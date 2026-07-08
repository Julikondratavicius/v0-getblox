-- Deduplicación de jugadores por documento.
--
-- 1) Limpieza puntual: elimina los duplicados de "Juan Cavallero" y "Juan Cruz Vera"
--    conservando el registro más antiguo por club (el último cargado se borra).
-- 2) Índice único defensivo: impide volver a cargar dos veces el mismo documento
--    (tipo + número normalizados) dentro de un mismo club. La regla también se
--    aplica en la API, pero el índice es la red de seguridad a nivel DB.
--
-- Idempotente: se puede correr varias veces sin efectos secundarios.

-- ── 1. Limpieza de los duplicados conocidos ──────────────────────────────────
WITH ranked AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY club_id, lower(btrim(full_name))
      ORDER BY created_at ASC, id ASC
    ) AS rn
  FROM public.players
  WHERE lower(btrim(full_name)) IN ('juan cavallero', 'juan cruz vera')
)
DELETE FROM public.players p
USING ranked r
WHERE p.id = r.id
  AND r.rn > 1;

-- ── 2. Índice único por (club, tipo, número) normalizados ────────────────────
-- Normaliza igual que la app: tipo vacío → 'dni'; número sin espacios/puntos/guiones
-- y en minúscula. Solo aplica a filas con número de documento cargado.
-- Se envuelve en un DO para no frenar el script si todavía quedan documentos
-- duplicados (en ese caso hay que resolverlos a mano y volver a correr).
DO $$
BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS players_club_document_uniq
    ON public.players (
      club_id,
      lower(coalesce(nullif(btrim(document_type), ''), 'dni')),
      lower(regexp_replace(document_number, '[\s.\-]', '', 'g'))
    )
    WHERE document_number IS NOT NULL AND btrim(document_number) <> '';
EXCEPTION WHEN unique_violation THEN
  RAISE NOTICE 'players_club_document_uniq no se creó: aún hay documentos duplicados en players. Resolvelos y volvé a correr esta migración.';
END $$;

NOTIFY pgrst, 'reload schema';
