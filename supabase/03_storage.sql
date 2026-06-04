-- ============================================================
-- Travel Map · Storage 설정 (사진 버킷)
-- 01_schema.sql 이후 실행. Supabase SQL Editor에서 실행하세요.
-- ============================================================

-- photos 버킷 생성 (공개 읽기 — 공개 지도 썸네일이 보여야 하므로)
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

-- 업로드: 로그인 사용자가 자기 폴더(user_id/...)에만 업로드
-- 경로 규칙: {user_id}/{map_id}/{timestamp}.jpg
drop policy if exists "photos upload own" on storage.objects;
create policy "photos upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 수정/삭제: 본인 파일만
drop policy if exists "photos modify own" on storage.objects;
create policy "photos modify own" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "photos delete own" on storage.objects;
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 읽기: 공개 버킷이므로 getPublicUrl 로 접근 가능 (별도 select 정책 불필요).
-- 비공개 운영을 원하면 버킷을 private 로 바꾸고 signed URL 을 쓰세요.
