-- 생일 로그인 + 커플별 데이터 분리 (SQL Editor에서 001 실행 후 이어서 실행)

-- 1) 커플(생일 쌍) 테이블
create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  partner1_birthday text not null,
  partner2_birthday text not null,
  display_name text,
  constraint couples_mmdd_format check (
    partner1_birthday ~ '^\d{2}-\d{2}$'
    and partner2_birthday ~ '^\d{2}-\d{2}$'
  )
);

-- 같은 생일 쌍은 한 번만 등록 (순서 바꿔도 동일하게 취급)
create unique index if not exists couples_birthday_pair_unique
  on public.couples (
    least(partner1_birthday, partner2_birthday),
    greatest(partner1_birthday, partner2_birthday)
  );

alter table public.couples enable row level security;

drop policy if exists "couples_allow_all" on public.couples;
create policy "couples_allow_all"
  on public.couples
  for all
  using (true)
  with check (true);

-- 2) 기존 일정 테이블에 couple_id 연결
alter table public.memos add column if not exists couple_id uuid references public.couples(id) on delete cascade;
alter table public.tasks add column if not exists couple_id uuid references public.couples(id) on delete cascade;
alter table public.monthly_events add column if not exists couple_id uuid references public.couples(id) on delete cascade;

create index if not exists memos_couple_id_idx on public.memos (couple_id);
create index if not exists tasks_couple_id_idx on public.tasks (couple_id);
create index if not exists monthly_events_couple_id_idx on public.monthly_events (couple_id);

-- 3) 아직 커플이 없으면 예시 1팀 삽입 (기존 데이터 붙이기용). 이미 있으면 건너뜀.
insert into public.couples (partner1_birthday, partner2_birthday, display_name)
select '04-29', '07-06', '우리 커플'
where not exists (select 1 from public.couples limit 1);

-- 4) 기존 행에 couple_id 채우기 (비어 있던 행만)
update public.memos
set couple_id = (select id from public.couples order by created_at limit 1)
where couple_id is null;

update public.tasks
set couple_id = (select id from public.couples order by created_at limit 1)
where couple_id is null;

update public.monthly_events
set couple_id = (select id from public.couples order by created_at limit 1)
where couple_id is null;

-- 5) 이후부터는 반드시 커플이 있어야 저장 가능
alter table public.memos alter column couple_id set not null;
alter table public.tasks alter column couple_id set not null;
alter table public.monthly_events alter column couple_id set not null;
