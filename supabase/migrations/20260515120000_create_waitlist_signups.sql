-- Tabla para registros de waitlist con posición en la fila
create table if not exists public.waitlist_signups (
  id         uuid        primary key default gen_random_uuid(),
  email      text        not null unique,
  created_at timestamptz not null default now()
);

-- Solo el service role puede leer/escribir; sin acceso público directo
alter table public.waitlist_signups enable row level security;
