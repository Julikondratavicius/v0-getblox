-- Athletes table — completely separate from trainers/coaches
create table athletes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  email text not null,
  discipline text check (discipline in ('crossfit', 'hyrox', 'both')),
  location text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS
alter table athletes enable row level security;

create policy "Athletes can view their own record"
  on athletes for select
  using (auth.uid() = user_id);

create policy "Athletes can update their own record"
  on athletes for update
  using (auth.uid() = user_id);

create policy "Athletes can insert their own record"
  on athletes for insert
  with check (auth.uid() = user_id);

create policy "Public profiles are viewable by everyone"
  on athletes for select
  using (username is not null);
