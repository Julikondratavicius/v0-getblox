-- Soft-delete para clientes
-- El PF deja de ver al cliente pero el registro queda en la BD
ALTER TABLE clients ADD COLUMN IF NOT EXISTS archived_at timestamptz DEFAULT NULL;

-- Índice para filtrar rápido (la mayoría de queries serán WHERE archived_at IS NULL)
CREATE INDEX IF NOT EXISTS clients_archived_at_idx ON clients (trainer_id, archived_at)
  WHERE archived_at IS NULL;

-- Recargar schema cache de PostgREST
NOTIFY pgrst, 'reload schema';
