-- Run once in Supabase > SQL Editor. (Old rooms / create_room / join_room RPCs are no longer used.)

-- Usernames must be searchable so friends can be added.
drop policy if exists "profiles readable" on public.profiles;
create policy "profiles readable" on public.profiles for select to authenticated using (true);

create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references auth.users(id) on delete cascade,  -- requester
  b uuid not null references auth.users(id) on delete cascade,  -- receiver
  status text not null default 'pending',
  unique (a, b)
);
alter table public.friends enable row level security;
create policy "friends read"   on public.friends for select using (auth.uid() in (a, b));
create policy "friends add"    on public.friends for insert with check (auth.uid() = a);
create policy "friends accept" on public.friends for update using (auth.uid() = b);
create policy "friends delete" on public.friends for delete using (auth.uid() in (a, b));

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references auth.users(id) on delete cascade,
  size int not null check (size between 2 and 4),
  teams boolean not null default false,
  players uuid[] not null default '{}',
  names text[] not null default '{}',
  invited uuid[] not null default '{}',
  status text not null default 'lobby',   -- lobby | playing | finished
  state jsonb,
  created_at timestamptz not null default now()
);
alter table public.matches enable row level security;
create policy "matches read"   on public.matches for select using (auth.uid() = host or auth.uid() = any(players) or auth.uid() = any(invited));
create policy "matches create" on public.matches for insert with check (auth.uid() = host);
create policy "matches update" on public.matches for update using (auth.uid() = host or auth.uid() = any(players) or auth.uid() = any(invited));

alter publication supabase_realtime add table public.matches;
