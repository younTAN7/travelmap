// 둘러보기 — 지역으로 검색하면 그 지역의 공개 기록(글)이 좋아요순으로
import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TextInput, TouchableOpacity, Image, ScrollView, StyleSheet, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SGG_BY_CODE } from "../data/regions";
import { T, isPhotoUri } from "../lib/theme";
import { repo } from "../data/repository";

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [all, setAll] = useState([]);
  const [liked, setLiked] = useState({});
  const [openPost, setOpenPost] = useState(null);

  const load = useCallback(async () => {
    const list = await repo.searchPublicRecords("");
    setAll(list);
  }, []);
  useEffect(() => { load(); }, []);

  const results = (() => {
    let list = all;
    if (q.trim()) {
      const t = q.trim();
      list = all.filter((p) => {
        const info = SGG_BY_CODE[p.regionCode];
        const rn = p.regionName || info?.name || "";
        const sd = p.sido || info?.sido || "";
        return rn.includes(t) || sd.includes(t) || (p.title || "").includes(t);
      });
    }
    return [...list].sort((a, b) => (b.likes || 0) - (a.likes || 0));
  })();

  const regionLabel = (code) => { const i = SGG_BY_CODE[code]; return i ? `${i.sido} ${i.name}` : ""; };
  const toggle = (id) => setLiked((p) => ({ ...p, [id]: !p[id] }));

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.brand}>둘러보기</Text>
        <Text style={styles.sub}>다른 커플·여행자의 기록 💕</Text>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <View style={styles.searchBox}>
          <Text style={{ opacity: 0.4, fontSize: 16 }}>🔍</Text>
          <TextInput style={styles.searchInput} value={q} onChangeText={setQ} placeholder="지역으로 검색 (예: 부산, 제주)" placeholderTextColor={T.sub} />
          {!!q && <TouchableOpacity style={styles.clear} onPress={() => setQ("")}><Text style={{ color: T.accent, fontSize: 11 }}>✕</Text></TouchableOpacity>}
        </View>
      </View>

      <ScrollView style={{ flex: 1, paddingHorizontal: 16 }}>
        <Text style={styles.hint}>{q.trim() ? `'${q.trim()}' 기록 ${results.length}개 · 좋아요순` : "지금 인기 있는 여행 기록 🔥"}</Text>
        {results.map((p) => (
          <TouchableOpacity key={p.id} style={[styles.card, p.isMine && styles.cardMine]} onPress={() => setOpenPost(p)}>
            <View style={styles.thumb}>
              {isPhotoUri(p.cover) ? <Image source={{ uri: p.cover }} style={styles.thumbImg} />
                : p.coverColor ? <View style={[styles.thumbImg, { backgroundColor: p.coverColor }]} />
                : <Text style={{ fontSize: 26 }}>{p.coverEmoji || "📍"}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.region}>📍 {regionLabel(p.regionCode)}{p.isMine ? "  내 기록" : ""}</Text>
              <Text style={styles.cardTitle} numberOfLines={1}>{p.title}</Text>
              <View style={styles.foot}>
                <Text style={{ color: T.sub, fontSize: 12 }}>{p.owner}</Text>
                <TouchableOpacity style={styles.like} onPress={() => toggle(p.id)}>
                  <Text style={{ color: liked[p.id] ? T.accent : "#d8cdc4", fontSize: 15 }}>{liked[p.id] ? "♥" : "♡"}</Text>
                  <Text style={{ color: T.sub, fontSize: 12 }}>{(p.likes || 0) + (liked[p.id] ? 1 : 0)}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        ))}
        {q.trim() && results.length === 0 && (
          <View style={styles.empty}><Text style={{ fontSize: 30 }}>🔍</Text><Text style={styles.emptyTxt}>'{q.trim()}' 지역의 공개 기록이 아직 없어요</Text></View>
        )}
        <View style={{ height: 16 }} />
      </ScrollView>

      {/* 기록 상세 */}
      <Modal visible={!!openPost} transparent animationType="slide" onRequestClose={() => setOpenPost(null)}>
        <TouchableOpacity style={styles.sheetBg} activeOpacity={1} onPress={() => setOpenPost(null)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          {openPost && (
            <ScrollView style={{ maxHeight: 520 }}>
              <Text style={styles.postTitle}>{openPost.title}</Text>
              <Text style={styles.postMeta}>📍 {regionLabel(openPost.regionCode)} · {openPost.owner}</Text>
              {isPhotoUri(openPost.cover) && <Image source={{ uri: openPost.cover }} style={styles.postCover} />}
              {openPost.rec?.blocks?.map((b, i) =>
                b.type === "text" ? (b.value?.trim() ? <Text key={i} style={styles.postPara}>{b.value}</Text> : null)
                  : <Image key={i} source={{ uri: b.uri }} style={styles.postImg} />
              )}
              <View style={{ height: 12 }} />
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.cream },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  brand: { fontSize: 21, fontWeight: "700", color: T.ink },
  sub: { fontSize: 12, color: T.sub, marginTop: 3 },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 11, shadowColor: "#d68c8c", shadowOpacity: 0.14, shadowRadius: 12, elevation: 2 },
  searchInput: { flex: 1, fontSize: 15, color: T.ink },
  clear: { backgroundColor: T.soft, borderRadius: 10, width: 26, height: 26, alignItems: "center", justifyContent: "center" },
  hint: { fontSize: 12.5, color: T.sub, marginVertical: 10, fontWeight: "600", paddingLeft: 4 },
  card: { flexDirection: "row", gap: 12, backgroundColor: "#fff", borderRadius: 22, padding: 13, marginBottom: 11, shadowColor: "#d68c8c", shadowOpacity: 0.12, shadowRadius: 14, elevation: 2 },
  cardMine: { borderWidth: 2.5, borderColor: T.accent },
  thumb: { width: 64, height: 64, borderRadius: 16, backgroundColor: T.soft, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  thumbImg: { width: "100%", height: "100%" },
  region: { fontSize: 11.5, color: "#C9707F", fontWeight: "700" },
  cardTitle: { fontSize: 15, fontWeight: "700", color: T.ink, marginTop: 2 },
  foot: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 7 },
  like: { flexDirection: "row", alignItems: "center", gap: 4 },
  empty: { alignItems: "center", paddingVertical: 30 },
  emptyTxt: { fontSize: 14, color: T.sub, marginTop: 8 },
  sheetBg: { flex: 1, backgroundColor: "rgba(74,64,56,.32)" },
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 22, paddingTop: 12 },
  handle: { width: 44, height: 5, backgroundColor: "#F0DAD2", borderRadius: 3, alignSelf: "center", marginBottom: 16 },
  postTitle: { fontSize: 23, fontWeight: "800", color: T.ink, lineHeight: 31 },
  postMeta: { fontSize: 12.5, color: T.sub, marginTop: 4, marginBottom: 14 },
  postCover: { width: "100%", height: 180, borderRadius: 20, marginBottom: 14 },
  postPara: { fontSize: 15.5, lineHeight: 27, color: "#5e544b", marginBottom: 16 },
  postImg: { width: "100%", height: 200, borderRadius: 18, marginBottom: 14 },
});
