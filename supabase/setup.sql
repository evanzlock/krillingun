-- KrilLiNgun leaderboard table.
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query -> paste -> Run.

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  name        text        not null check (char_length(name) between 1 and 20),
  points      integer     not null check (points between 0 and 800),  -- 7 categories + bonus, 100 max each
  floors      integer     not null check (floors between 0 and 80),
  created_at  timestamptz not null default now()
);

create index if not exists scores_rank_idx on public.scores (points desc, created_at asc);

-- Row Level Security: anyone with the public (anon) key can read the board
-- and add a score, but nobody can edit or delete scores from the website.
alter table public.scores enable row level security;

drop policy if exists "Anyone can read scores" on public.scores;
create policy "Anyone can read scores"
  on public.scores for select
  using (true);

drop policy if exists "Anyone can add a score" on public.scores;
create policy "Anyone can add a score"
  on public.scores for insert
  with check (true);

-- To remove a bad entry, use the Table Editor in the Supabase dashboard.
