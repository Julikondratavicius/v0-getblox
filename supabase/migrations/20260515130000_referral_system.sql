-- Referral system: add referral_code to trainers and referred_by to waitlist_signups

-- 1. Columna referral_code en trainers (código único por coach)
alter table public.trainers
  add column if not exists referral_code text unique;

-- 2. Columna referred_by en waitlist_signups (almacena el referral_code del coach que refirió)
alter table public.waitlist_signups
  add column if not exists referred_by text;

-- 3. Índice para consultas rápidas de "¿cuántos referidos tiene este código?"
create index if not exists waitlist_signups_referred_by_idx
  on public.waitlist_signups (referred_by)
  where referred_by is not null;
