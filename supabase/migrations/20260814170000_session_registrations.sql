-- Inscripciones públicas a Blox Sessions.
-- Sólo el backend con service_role puede leer o escribir; la landing usa su API.

create table if not exists public.session_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,
  first_name text not null check (char_length(first_name) between 2 and 80),
  last_name text not null check (char_length(last_name) between 2 and 80),
  email text not null check (char_length(email) between 5 and 254),
  email_normalized text not null,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists session_registrations_event_email_unique
  on public.session_registrations (event_id, email_normalized);

create index if not exists session_registrations_event_created_idx
  on public.session_registrations (event_id, created_at desc);

alter table public.session_registrations enable row level security;

revoke all on table public.session_registrations from anon, authenticated;

comment on table public.session_registrations is
  'Inscripciones a experiencias presenciales Blox Sessions, deduplicadas por evento y email.';
