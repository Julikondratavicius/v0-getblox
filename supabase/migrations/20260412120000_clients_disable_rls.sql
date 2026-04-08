-- Modo demo / inserción desde panel sin Auth: desactivar RLS en clients.
-- Ejecutá solo si aceptás que las políticas dejen de aplicarse a esta tabla.

alter table public.clients disable row level security;
