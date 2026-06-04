// ============================================================
// 데이터 레이어 (Repository)
// 화면은 이 모듈만 호출. 내부에서 Supabase ↔ 로컬(AsyncStorage) 폴백 흡수.
//   HAS_SUPABASE=true  → 실제 DB + Storage
//   HAS_SUPABASE=false → AsyncStorage (오프라인 데모)
// 반환 형태(레코드 shape)는 두 경우 동일하게 맞춘다.
//
// record shape (앱 내부 공통):
//   { regionCode, title, blocks:[{type,value|uri}], cover, coverTransform, coverEmoji, coverColor }
// ============================================================
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, HAS_SUPABASE } from "../lib/supabase";

const LS_KEY = "tm.local.v2";
const uid = () => "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ──────────────────────────────────────────────
// 로컬(데모) 모드
// ──────────────────────────────────────────────
async function lsRead() {
  const raw = await AsyncStorage.getItem(LS_KEY);
  if (raw) return JSON.parse(raw);
  const seed = {
    maps: [
      { id: "local-map-1", title: "내 여행 지도", visibility: "private", members: ["나"], like_count: 0, records: {} },
      { id: "local-map-2", title: "우리 커플 지도 💕", visibility: "public", members: ["나", "연인"], like_count: 0, records: {} },
    ],
  };
  await AsyncStorage.setItem(LS_KEY, JSON.stringify(seed));
  return seed;
}
async function lsWrite(db) { await AsyncStorage.setItem(LS_KEY, JSON.stringify(db)); }

const localRepo = {
  async listMaps() { return (await lsRead()).maps; },
  async createMap(title) {
    const db = await lsRead();
    const m = { id: uid(), title: title || "새 여행 지도", visibility: "private", members: ["나"], like_count: 0, records: {} };
    db.maps.push(m); await lsWrite(db); return m;
  },
  async updateMap(mapId, patch) {
    const db = await lsRead();
    db.maps = db.maps.map((m) => m.id === mapId ? { ...m, ...patch } : m);
    await lsWrite(db);
  },
  async deleteMap(mapId) {
    const db = await lsRead();
    db.maps = db.maps.filter((m) => m.id !== mapId);
    await lsWrite(db);
  },
  async getRecords(mapId) {
    const db = await lsRead();
    return db.maps.find((m) => m.id === mapId)?.records || {};
  },
  async saveRecord(mapId, regionCode, data) {
    const db = await lsRead();
    db.maps = db.maps.map((m) => m.id === mapId
      ? { ...m, records: { ...m.records, [regionCode]: { regionCode, ...data } } } : m);
    await lsWrite(db);
  },
  async deleteRecord(mapId, regionCode) {
    const db = await lsRead();
    db.maps = db.maps.map((m) => {
      if (m.id !== mapId) return m;
      const r = { ...m.records }; delete r[regionCode]; return { ...m, records: r };
    });
    await lsWrite(db);
  },
  // 사진은 로컬 모드에선 그냥 기기 uri 그대로 사용
  async uploadPhoto(localUri) { return localUri; },
  // 둘러보기: 로컬 모드는 공개 지도들의 기록을 글 단위로
  async searchPublicRecords(term) {
    const db = await lsRead();
    const out = [];
    db.maps.filter((m) => m.visibility === "public").forEach((m) => {
      Object.values(m.records).forEach((rec) => {
        out.push({ id: m.id + ":" + rec.regionCode, regionCode: rec.regionCode, title: rec.title,
          owner: "나", likes: m.like_count, isMine: true, cover: rec.cover, coverEmoji: rec.coverEmoji, coverColor: rec.coverColor, rec });
      });
    });
    return out;
  },
};

// ──────────────────────────────────────────────
// Supabase 모드
// ──────────────────────────────────────────────
async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  return data.user?.id;
}

const remoteRepo = {
  async listMaps() {
    const { data, error } = await supabase.from("maps").select("*").order("created_at", { ascending: true });
    if (error) throw error;
    // 멤버 수는 별도 조회 생략(표시용). records는 화면 진입 시 getRecords로.
    return (data || []).map((m) => ({ ...m, members: ["나"], records: {} }));
  },
  async createMap(title) {
    const owner = await currentUserId();
    const { data, error } = await supabase.from("maps").insert({ title: title || "새 여행 지도", owner_id: owner }).select().single();
    if (error) throw error;
    return { ...data, members: ["나"], records: {} };
  },
  async updateMap(mapId, patch) {
    const allowed = {};
    if ("title" in patch) allowed.title = patch.title;
    if ("visibility" in patch) allowed.visibility = patch.visibility;
    const { error } = await supabase.from("maps").update(allowed).eq("id", mapId);
    if (error) throw error;
  },
  async deleteMap(mapId) {
    const { error } = await supabase.from("maps").delete().eq("id", mapId);
    if (error) throw error;
  },
  async getRecords(mapId) {
    const { data, error } = await supabase.from("records").select("*, photos(*)").eq("map_id", mapId);
    if (error) throw error;
    const map = {};
    for (const r of data || []) {
      map[r.region_code] = recordFromRow(r);
    }
    return map;
  },
  async saveRecord(mapId, regionCode, data) {
    const author = await currentUserId();
    // blocks 안의 image는 storage_path로 변환됨(이미 업로드된 상태 가정: data.blocks의 image uri가 public url)
    const row = {
      map_id: mapId, region_code: regionCode, author_id: author,
      title: data.title || null,
      blocks: data.blocks || [],
      cover_transform: data.coverTransform || null,
      cover_emoji: data.coverEmoji || null,
      cover_color: data.coverColor || null,
    };
    // upsert (map_id+region_code 유니크)
    const { error } = await supabase.from("records").upsert(row, { onConflict: "map_id,region_code" });
    if (error) throw error;
  },
  async deleteRecord(mapId, regionCode) {
    const { error } = await supabase.from("records").delete().eq("map_id", mapId).eq("region_code", regionCode);
    if (error) throw error;
  },
  async uploadPhoto(localUri) {
    const owner = await currentUserId();
    const resp = await fetch(localUri);
    const blob = await resp.arrayBuffer();
    const path = `${owner}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;
    const { error } = await supabase.storage.from("photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from("photos").getPublicUrl(path);
    return data.publicUrl;
  },
  async searchPublicRecords(term) {
    let q = supabase.from("public_records").select("*").limit(50);
    const { data, error } = await q;
    if (error) throw error;
    let list = (data || []).map((r) => ({
      id: r.id, regionCode: r.region_code, regionName: r.region_name, sido: r.sido,
      title: r.title, owner: r.author_name, likes: r.map_like_count,
      coverEmoji: r.cover_emoji, coverColor: r.cover_color,
      cover: null, // 사진 cover는 photos 조인 필요(추후), 우선 이모지/색 표시
      rec: { regionCode: r.region_code, title: r.title, blocks: r.blocks, coverEmoji: r.cover_emoji, coverColor: r.cover_color },
    }));
    if (term?.trim()) {
      const t = term.trim();
      list = list.filter((p) => (p.regionName || "").includes(t) || (p.sido || "").includes(t) || (p.title || "").includes(t));
    }
    return list;
  },
};

// DB row → 앱 내부 record shape
function recordFromRow(r) {
  // blocks의 image는 이미 public url 저장 가정
  let cover = null;
  if (r.cover_photo_id && r.photos) {
    const cp = r.photos.find((p) => p.id === r.cover_photo_id) || r.photos[0];
    if (cp) cover = publicUrl(cp.storage_path);
  } else if (r.photos && r.photos.length) {
    // 대표 미지정 시 첫 사진
    const firstImg = (r.blocks || []).find((b) => b.type === "image");
    if (firstImg) cover = firstImg.uri || firstImg.path || null;
  }
  return {
    regionCode: r.region_code,
    title: r.title || "",
    blocks: r.blocks || [],
    cover,
    coverTransform: r.cover_transform || null,
    coverEmoji: r.cover_emoji || null,
    coverColor: r.cover_color || null,
  };
}
function publicUrl(path) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  const { data } = supabase.storage.from("photos").getPublicUrl(path);
  return data.publicUrl;
}

export const repo = HAS_SUPABASE ? remoteRepo : localRepo;
