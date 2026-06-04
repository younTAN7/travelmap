# 트래블 맵 (Travel Map) · MVP

대한민국 **시군구** 단위로 여행을 기록하는 앱. 지역을 탭해서 사진·글로 추억을 남기고,
대표 사진은 그 지역 모양으로 채워집니다. 커플·친구·가족이 함께 쓰는 다중 지도 지원.

## 기능
- **지도(시군구):** 전 지역 흰색 + 시군구 얇은 검정 / 광역시·도 두꺼운 검정 테두리
- **기록:** 블로그식(제목 + 문단/사진 자유 배치). 대표 썸네일은 **사진(지역 모양 crop) / 이모지 / 색깔** 중 선택
- **다중 지도:** 지도별 공개/비공개, 참여자, 추가·삭제
- **둘러보기:** 지역으로 검색 → 그 지역의 공개 기록을 좋아요순으로
- **추천:** 안 가본 곳/전체 + 시·도 선택 랜덤 추천
- **백엔드:** Supabase (로그인·DB·사진 저장). **키가 없으면 자동으로 데모 모드(로컬 저장)로 동작** → 바로 실행 가능

## 빠른 시작 (데모 모드 — 키 없이)
```bash
npm install
npx expo start
```
폰의 **Expo Go** 앱으로 QR 스캔. (컴퓨터와 폰이 같은 네트워크가 아니면 `npx expo start --tunnel`,
USB 연결이면 `a` 키)

> 데모 모드에선 로그인 없이 바로 지도가 뜨고, 기록은 폰에 저장됩니다.

## 실제 서버 모드 (Supabase 연결)
1. [supabase.com](https://supabase.com)에서 프로젝트 생성
2. **SQL Editor**에 순서대로 실행:
   - `supabase/01_schema.sql` (테이블·RLS·뷰)
   - `supabase/02_seed_regions.sql` (시군구 250개)
   - `supabase/03_storage.sql` (사진 버킷)
3. 프로젝트 루트에 `.env` 만들기 (`.env.example` 참고):
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://....supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ....
   ```
4. `npx expo start` → 이제 로그인·서버 저장·사진 업로드가 켜집니다.

## 폴더 구조
```
App.js                      진입점 (인증 분기 + 4탭)
src/
  lib/
    theme.js                몽글몽글 테마 토큰
    supabase.js             Supabase 클라이언트 (키 없으면 null)
  context/AuthContext.jsx   로그인 상태
  data/
    regions.js              지도 데이터(시군구 780 + 시도외곽선) + 헬퍼
    repository.js           ★ 데이터 레이어 (Supabase ↔ 로컬 자동 전환)
  components/
    KoreaMap.jsx            지도 렌더 (시군구, 사진 crop 클리핑)
    RecordComposer.jsx      블로그 에디터 + 대표(사진/이모지/색깔)
    CoverCropper.jsx        사진을 지역 모양으로 crop
  screens/
    MapScreen.jsx           지도 + 기록 바텀시트
    ExploreScreen.jsx       둘러보기(지역 검색)
    RecoScreen.jsx          여행지 추천
    SettingsScreen.jsx      다중 지도 관리
    AuthScreen.jsx          로그인/회원가입
supabase/                   DB 스키마·시드·스토리지 SQL
```

## 다음 작업(로드맵)
- 동/읍 단위 (시도 확대 시 lazy-load) — 데이터·코드 일부 준비됨
- 카카오/애플 소셜 로그인
- 지도 공유 링크 / 실시간 협업
- 시드 좌표를 780 좌표계로 갱신 (현재 center 좌표 점검 필요)
