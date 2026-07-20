create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  contact_email text not null,
  website text,
  category text not null check (
    category in (
      'nutrition',
      'hydration',
      'recovery',
      'wellness',
      'health',
      'equipment',
      'apparel',
      'sports_technology',
      'other'
    )
  ),
  description text not null check (char_length(description) between 10 and 140),
  contribution_type text not null check (
    contribution_type in (
      'exclusive_benefit',
      'sampling',
      'athlete_pack',
      'activation',
      'education',
      'rewards',
      'club_deal',
      'conversation'
    )
  ),
  status text not null default 'new' check (
    status in ('new', 'contacted', 'qualified', 'active', 'closed')
  ),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

create index if not exists partner_applications_status_created_at_idx
  on public.partner_applications (status, created_at desc);

alter table public.partner_applications enable row level security;

comment on table public.partner_applications is
  'Propuestas recibidas desde la landing y el deck público de Blox Partners.';

comment on column public.partner_applications.status is
  'Estado interno del lead; la tabla no tiene políticas públicas y se escribe solo con service role.';
