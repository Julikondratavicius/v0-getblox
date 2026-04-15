-- Agrega client_token a clients: cada alumno tiene un link único permanente.
-- El entrenador copia este link y se lo manda al cliente (ej: getblox.io/c/abc123xyz).
-- Sin login ni registro para el alumno.

alter table public.clients
  add column if not exists client_token text;

-- Generar token para todos los clientes existentes
update public.clients
  set client_token = replace(gen_random_uuid()::text, '-', '')
  where client_token is null;

-- Index único para lookup por token
create unique index if not exists clients_client_token_idx
  on public.clients (client_token)
  where client_token is not null;

comment on column public.clients.client_token is
  'Token único del alumno. Genera la URL pública /c/{token} que el PF le manda al cliente.';
