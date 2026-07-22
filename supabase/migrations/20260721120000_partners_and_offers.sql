-- ============================================================================
-- BLOX Partners — registro de marcas (partners) y sus beneficios (offers).
--
-- Subconjunto SUPERADMIN del modelo del brief. Solo lo necesario para que el
-- superadmin cargue partners y beneficios y los liste. Las tablas atleta-facing
-- del brief (partner_codes, partner_claims, partner_events, etc.) NO se crean acá.
--
-- RLS: on, sin policies públicas. Se escribe/lee solo con service role desde
-- las route handlers de /api/blox-admin/partners (igual que partner_applications).
--
-- Idempotente: el founder corre este SQL a mano en Supabase.
-- ============================================================================

-- ── partners ────────────────────────────────────────────────────────────────
create table if not exists public.partners (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  category      text,
  website       text,
  contact_name  text,
  support_email text,
  initials      text,
  color         text,
  status        text not null default 'active',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'partners_status_check'
  ) then
    alter table public.partners
      add constraint partners_status_check
      check (status in ('active', 'paused'));
  end if;
end $$;

create index if not exists partners_status_created_at_idx
  on public.partners (status, created_at desc);

-- ── partner_offers ──────────────────────────────────────────────────────────
create table if not exists public.partner_offers (
  id               uuid primary key default gen_random_uuid(),
  partner_id       uuid not null references public.partners(id) on delete cascade,
  title            text not null,
  discount_percent int,
  description      text,
  category         text,
  code             text,
  terms            text,
  audience         text not null default 'all_athletes',
  status           text not null default 'draft',
  starts_at        timestamptz,
  ends_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'partner_offers_status_check'
  ) then
    alter table public.partner_offers
      add constraint partner_offers_status_check
      check (status in ('draft', 'active', 'paused', 'scheduled'));
  end if;
end $$;

create index if not exists partner_offers_partner_id_idx
  on public.partner_offers (partner_id, created_at desc);

create index if not exists partner_offers_status_idx
  on public.partner_offers (status, created_at desc);

-- ── RLS (sin policies públicas: solo service role) ──────────────────────────
alter table public.partners       enable row level security;
alter table public.partner_offers enable row level security;

comment on table public.partners is
  'Marcas partner aprobadas (BLOX Partners). Solo superadmin vía service role.';
comment on table public.partner_offers is
  'Beneficios (descuentos) de cada partner. Solo superadmin vía service role.';
