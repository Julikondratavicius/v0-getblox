-- ============================================================================
-- BLOX Beneficios — capa atleta-facing.
--
-- Agrega sobre lo que creó 20260721120000_partners_and_offers.sql:
--   1. partners.logo_url  → el logo real de la marca (fallback: iniciales).
--   2. partner_claims     → qué atleta reveló qué código y cuándo.
--
-- Sobre partner_claims: NO es un registro de compra. Blox no vende ni cobra —
-- lo único que sabemos de nuestro lado es que el atleta pidió ver el código.
-- Sirve para tres cosas, en este orden:
--   a) mostrarle "ya lo obtuviste" y no volver a pedirle la acción,
--   b) reportarle a la marca cuántos atletas lo revelaron (el número que
--      justifica renovar el acuerdo),
--   c) habilitar "una vez por atleta" cuando los términos lo pidan.
--
-- RLS: on, sin policies públicas. Se lee/escribe solo con service role desde
-- las route handlers, igual que partners y partner_offers.
--
-- Idempotente: el founder corre este SQL a mano en Supabase.
-- ============================================================================

-- ── 1. Logo de la marca ─────────────────────────────────────────────────────
alter table public.partners
  add column if not exists logo_url text;

comment on column public.partners.logo_url is
  'URL pública del logo (bucket `partners`). Null → se usa el mark de iniciales.';

-- ── 2. Claims ───────────────────────────────────────────────────────────────
create table if not exists public.partner_claims (
  id          uuid primary key default gen_random_uuid(),
  offer_id    uuid not null references public.partner_offers(id) on delete cascade,
  client_id   uuid not null references public.clients(id)        on delete cascade,
  revealed_at timestamptz not null default now()
);

-- Un atleta, un claim por beneficio. Esto es lo que hace que revelar sea
-- idempotente por diseño: reintentar cinco veces sin señal registra UN claim,
-- no cinco. También es el candado natural del "una vez por atleta".
create unique index if not exists partner_claims_offer_client_key
  on public.partner_claims (offer_id, client_id);

-- Para el conteo por beneficio que se le reporta a la marca.
create index if not exists partner_claims_offer_idx
  on public.partner_claims (offer_id, revealed_at desc);

-- Para "mis beneficios ya obtenidos" en la app del atleta.
create index if not exists partner_claims_client_idx
  on public.partner_claims (client_id, revealed_at desc);

alter table public.partner_claims enable row level security;

comment on table public.partner_claims is
  'Qué atleta reveló el código de qué beneficio. No es una compra: Blox no vende.';

-- ── 3. Bucket de logos ──────────────────────────────────────────────────────
-- Público en lectura (son logos de marca, no hay nada sensible) y escritura
-- solo por service role desde el admin.
insert into storage.buckets (id, name, public)
values ('partners', 'partners', true)
on conflict (id) do nothing;
