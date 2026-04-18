-- 커플 일정 앱용 테이블 (Supabase SQL Editor에서 한 번에 실행하거나, CLI로 마이그레이션)

-- 1) 메모
create table if not exists public.memos (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  color text not null,
  author text not null check (author in ('husband', 'wife')),
  created_at timestamptz not null default now()
);

alter table public.memos enable row level security;

drop policy if exists "memos_allow_all" on public.memos;
create policy "memos_allow_all"
  on public.memos
  for all
  using (true)
  with check (true);

-- 2) 주간 할 일 (날짜 키: YYYY-MM-DD, 서울 기준)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  date_key text not null,
  text text not null,
  completed boolean not null default false,
  author text not null check (author in ('husband', 'wife')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_date_key_idx on public.tasks (date_key);

alter table public.tasks enable row level security;

drop policy if exists "tasks_allow_all" on public.tasks;
create policy "tasks_allow_all"
  on public.tasks
  for all
  using (true)
  with check (true);

-- 3) 월별 일정 (month는 JS와 동일 0~11)
create table if not exists public.monthly_events (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  month int not null check (month >= 0 and month <= 11),
  day int not null check (day >= 1 and day <= 31),
  text text not null,
  author text not null check (author in ('husband', 'wife')),
  created_at timestamptz not null default now()
);

create index if not exists monthly_events_ym_idx on public.monthly_events (year, month);

alter table public.monthly_events enable row level security;

drop policy if exists "monthly_events_allow_all" on public.monthly_events;
create policy "monthly_events_allow_all"
  on public.monthly_events
  for all
  using (true)
  with check (true);

-- 4) Realtime (다른 기기에서도 곧바로 반영되도록)
alter publication supabase_realtime add table public.memos;
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.monthly_events;
