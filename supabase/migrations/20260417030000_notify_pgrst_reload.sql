-- Fuerza a PostgREST a recargar su caché de esquema.
-- Necesario después de agregar columnas (user_id, client_token) para que
-- las queries REST las reconozcan correctamente.

NOTIFY pgrst, 'reload schema';
