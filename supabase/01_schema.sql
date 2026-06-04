-- ============================================================
-- Travel Map · Supabase Schema (MVP)
-- 시군구 단위 / 좋아요는 지도(map) 단위 / RLS 기반 공개·비공개
-- ============================================================
-- 실행 순서: 01_schema.sql -> 02_seed_regions.sql
-- Supabase Dashboard > SQL Editor 에 붙여넣고 실행하면 됩니다.

-- 확장
create extension if not exists "pgcrypto";   -- gen_random_uuid()

-- ────────────────────────────────────────────────
-- profiles : auth.users 와 1:1 (앱에서 쓰는 사용자 프로필)
-- ────────────────────────────────────────────────
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  display_name    text not null default '여행자',
  avatar_url      text,
  pref_unit_level text not null default 'sigungu',  -- 'sigungu' | 'dong' (추후 확장)
  created_at      timestamptz not null default now()
);

-- 신규 가입 시 프로필 자동 생성
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', '여행자'))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ────────────────────────────────────────────────
-- regions : 행정구역 (시군구). code = 5자리, 앞 2자리 = 시도
--   시드는 02_seed_regions.sql 에서 채움. geometry 는 클라이언트(번들)에 두므로 여기 없음.
-- ────────────────────────────────────────────────
create table if not exists public.regions (
  code        text primary key,          -- '21090' 등 (시군구 코드)
  name        text not null,             -- '해운대구'
  sido        text not null,             -- '부산'
  sido_code   text generated always as (substring(code from 1 for 2)) stored,
  center_x    real,                      -- 번들 지도 기준 픽셀 좌표 (썸네일 배치용)
  center_y    real
);
create index if not exists idx_regions_sido on public.regions(sido_code);

-- ────────────────────────────────────────────────
-- maps : 여행 지도(컬렉션). 좋아요 대상 단위.
-- ────────────────────────────────────────────────
create table if not exists public.maps (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  title       text not null default '내 여행 지도',
  description text,
  visibility  text not null default 'private',         -- 'private' | 'public'
  share_token text unique default encode(gen_random_bytes(9), 'base64'),  -- 비공개 공유 링크용
  like_count  int  not null default 0,                 -- 랭킹용 비정규화 카운터(트리거 유지)
  record_count int not null default 0,                 -- 표시용 비정규화 카운터
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_maps_owner on public.maps(owner_id);
create index if not exists idx_maps_public_ranking
  on public.maps(like_count desc, created_at desc) where visibility = 'public';

-- ────────────────────────────────────────────────
-- map_members : 협업 참여자 (Phase 3 공유에서 사용, MVP는 owner만)
-- ────────────────────────────────────────────────
create table if not exists public.map_members (
  map_id  uuid not null references public.maps(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role    text not null default 'editor',   -- 'owner' | 'editor' | 'viewer'
  added_at timestamptz not null default now(),
  primary key (map_id, user_id)
);
create index if not exists idx_members_user on public.map_members(user_id);

-- ────────────────────────────────────────────────
-- records : 한 지도 안에서 특정 지역(region)에 대한 기록
-- ────────────────────────────────────────────────
create table if not exists public.records (
  id          uuid primary key default gen_random_uuid(),
  map_id      uuid not null references public.maps(id) on delete cascade,
  region_code text not null references public.regions(code),
  author_id   uuid not null references public.profiles(id) on delete set null,
  title       text,
  body        text,                          -- (구버전 호환) 단순 텍스트. 신규는 blocks 사용
  blocks      jsonb not null default '[]',   -- 블로그식 본문: [{type:'text',value}|{type:'image',path}]
  visited_on  date,
  -- 대표 썸네일: 사진 / 이모지 / 색깔 중 하나 (셋 다 비면 미설정)
  cover_photo_id   uuid,                      -- photos.id 중 대표 (FK는 순환이라 앱에서 보장)
  cover_transform  jsonb,                     -- 사진 crop: {scale, x, y}
  cover_emoji      text,                      -- 이모지 썸네일 (예: '🏖️')
  cover_color      text,                      -- 색깔 썸네일 (예: '#FF8BA0')
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (map_id, region_code)               -- 한 지도에서 한 지역당 기록 1개 (MVP 규칙)
);
create index if not exists idx_records_map on public.records(map_id);
create index if not exists idx_records_region on public.records(region_code);

-- ────────────────────────────────────────────────
-- photos : record 에 1:N. url=원본, thumb_url=지도 마커용 썸네일
-- ────────────────────────────────────────────────
create table if not exists public.photos (
  id         uuid primary key default gen_random_uuid(),
  record_id  uuid not null references public.records(id) on delete cascade,
  storage_path text not null,                -- Supabase Storage 경로
  thumb_path text,                           -- 썸네일 경로
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_photos_record on public.photos(record_id);

-- ────────────────────────────────────────────────
-- likes : (user, map) 복합 PK 로 중복 방지
-- ────────────────────────────────────────────────
create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  map_id  uuid not null references public.maps(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, map_id)
);
create index if not exists idx_likes_map on public.likes(map_id);

-- ============================================================
-- 카운터 유지 트리거
-- ============================================================
-- 좋아요 카운터
create or replace function public.bump_like_count()
returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT') then
    update public.maps set like_count = like_count + 1 where id = new.map_id;
  elsif (tg_op = 'DELETE') then
    update public.maps set like_count = greatest(like_count - 1, 0) where id = old.map_id;
  end if;
  return null;
end; $$;
drop trigger if exists trg_like_count on public.likes;
create trigger trg_like_count
  after insert or delete on public.likes
  for each row execute function public.bump_like_count();

-- 기록 카운터 + updated_at
create or replace function public.bump_record_count()
returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT') then
    update public.maps set record_count = record_count + 1, updated_at = now() where id = new.map_id;
  elsif (tg_op = 'DELETE') then
    update public.maps set record_count = greatest(record_count - 1, 0), updated_at = now() where id = old.map_id;
  end if;
  return null;
end; $$;
drop trigger if exists trg_record_count on public.records;
create trigger trg_record_count
  after insert or delete on public.records
  for each row execute function public.bump_record_count();

-- updated_at 자동 갱신 (records / maps)
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists trg_touch_records on public.records;
create trigger trg_touch_records before update on public.records
  for each row execute function public.touch_updated_at();

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
alter table public.profiles    enable row level security;
alter table public.regions     enable row level security;
alter table public.maps        enable row level security;
alter table public.map_members enable row level security;
alter table public.records     enable row level security;
alter table public.photos      enable row level security;
alter table public.likes       enable row level security;

-- helper: 현재 유저가 해당 map 의 편집 권한이 있는가 (owner 또는 editor 멤버)
create or replace function public.can_edit_map(m uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.maps where id = m and owner_id = auth.uid())
      or exists (select 1 from public.map_members
                 where map_id = m and user_id = auth.uid() and role in ('owner','editor'));
$$;

-- helper: 현재 유저가 해당 map 을 볼 수 있는가 (공개 | 소유 | 멤버)
create or replace function public.can_view_map(m uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.maps where id = m and (visibility = 'public' or owner_id = auth.uid()))
      or exists (select 1 from public.map_members where map_id = m and user_id = auth.uid());
$$;

-- regions : 누구나 읽기 (지도 데이터)
drop policy if exists regions_read on public.regions;
create policy regions_read on public.regions for select using (true);

-- profiles : 본인 읽기/수정 + 공개적으로 표시명 정도는 누구나 읽기(피드 작성자 표시용)
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update using (id = auth.uid());

-- maps : 보기(공개/소유/멤버), 생성(본인 소유), 수정·삭제(소유자)
drop policy if exists maps_select on public.maps;
create policy maps_select on public.maps for select using (can_view_map(id));
drop policy if exists maps_insert on public.maps;
create policy maps_insert on public.maps for insert with check (owner_id = auth.uid());
drop policy if exists maps_update on public.maps;
create policy maps_update on public.maps for update using (owner_id = auth.uid());
drop policy if exists maps_delete on public.maps;
create policy maps_delete on public.maps for delete using (owner_id = auth.uid());

-- map_members : 해당 지도 볼 수 있으면 멤버 목록 조회, 소유자만 추가/삭제
drop policy if exists members_select on public.map_members;
create policy members_select on public.map_members for select using (can_view_map(map_id));
drop policy if exists members_write on public.map_members;
create policy members_write on public.map_members for all
  using (exists (select 1 from public.maps where id = map_id and owner_id = auth.uid()))
  with check (exists (select 1 from public.maps where id = map_id and owner_id = auth.uid()));

-- records : 볼 수 있는 지도의 기록은 조회, 편집권 있으면 작성/수정/삭제
drop policy if exists records_select on public.records;
create policy records_select on public.records for select using (can_view_map(map_id));
drop policy if exists records_insert on public.records;
create policy records_insert on public.records for insert with check (can_edit_map(map_id) and author_id = auth.uid());
drop policy if exists records_update on public.records;
create policy records_update on public.records for update using (can_edit_map(map_id));
drop policy if exists records_delete on public.records;
create policy records_delete on public.records for delete using (can_edit_map(map_id));

-- photos : record 가 속한 지도 기준으로 권한 위임
drop policy if exists photos_select on public.photos;
create policy photos_select on public.photos for select
  using (exists (select 1 from public.records r where r.id = record_id and can_view_map(r.map_id)));
drop policy if exists photos_write on public.photos;
create policy photos_write on public.photos for all
  using (exists (select 1 from public.records r where r.id = record_id and can_edit_map(r.map_id)))
  with check (exists (select 1 from public.records r where r.id = record_id and can_edit_map(r.map_id)));

-- likes : 공개 지도에만 좋아요 가능, 본인 것만 추가/삭제, 조회는 누구나(카운트 표시)
drop policy if exists likes_select on public.likes;
create policy likes_select on public.likes for select using (true);
drop policy if exists likes_insert on public.likes;
create policy likes_insert on public.likes for insert
  with check (user_id = auth.uid()
              and exists (select 1 from public.maps where id = map_id and visibility = 'public'));
drop policy if exists likes_delete on public.likes;
create policy likes_delete on public.likes for delete using (user_id = auth.uid());

-- ============================================================
-- 공개 피드 뷰 (랭킹) — 작성자 표시명 조인
-- ============================================================
-- 지도 단위 피드 (좋아요 랭킹)
create or replace view public.public_feed
with (security_invoker = true) as
  select m.id, m.title, m.description, m.like_count, m.record_count, m.created_at,
         p.display_name as owner_name, p.avatar_url as owner_avatar
  from public.maps m
  join public.profiles p on p.id = m.owner_id
  where m.visibility = 'public'
  order by m.like_count desc, m.created_at desc;

-- 기록(글) 단위 피드 — 둘러보기 지역검색용. 공개 지도의 기록만 노출.
create or replace view public.public_records
with (security_invoker = true) as
  select r.id, r.map_id, r.region_code, reg.name as region_name, reg.sido,
         r.title, r.blocks, r.cover_photo_id, r.cover_emoji, r.cover_color,
         m.like_count as map_like_count, r.created_at,
         p.display_name as author_name, p.avatar_url as author_avatar
  from public.records r
  join public.maps m on m.id = r.map_id and m.visibility = 'public'
  join public.regions reg on reg.code = r.region_code
  join public.profiles p on p.id = r.author_id
  order by m.like_count desc, r.created_at desc;

-- 끝.
