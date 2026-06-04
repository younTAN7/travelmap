// 설정 — 다중 지도 관리(추가/삭제/공개범위/참여자) + 로그아웃
import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T } from "../lib/theme";
import { repo } from "../data/repository";
import { useAuth } from "../context/AuthContext";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { signOut, hasSupabase } = useAuth();
  const [maps, setMaps] = useState([]);
  const [counts, setCounts] = useState({});
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const load = useCallback(async () => {
    const ms = await repo.listMaps();
    setMaps(ms);
    const c = {};
    for (const m of ms) { const r = await repo.getRecords(m.id); c[m.id] = Object.keys(r).length; }
    setCounts(c);
  }, []);
  useEffect(() => { load(); }, []);

  const addMap = async () => {
    await repo.createMap(newTitle.trim() || "새 여행 지도");
    setNewTitle(""); setAdding(false); load();
  };
  const removeMap = (m) => {
    if (maps.length <= 1) { Alert.alert("삭제 불가", "지도가 최소 1개는 있어야 해요."); return; }
    Alert.alert("지도 삭제", `'${m.title}'을(를) 삭제할까요? 기록도 함께 사라져요.`, [
      { text: "취소", style: "cancel" },
      { text: "삭제", style: "destructive", onPress: async () => { await repo.deleteMap(m.id); load(); } },
    ]);
  };
  const setVis = async (m, v) => { await repo.updateMap(m.id, { visibility: v }); load(); };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}><Text style={styles.brand}>설정</Text></View>
      <ScrollView style={{ flex: 1, paddingHorizontal: 16 }}>
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.label}>내 지도 ({maps.length})</Text>
            <TouchableOpacity style={styles.addMapBtn} onPress={() => setAdding((v) => !v)}><Text style={styles.addMapTxt}>＋ 새 지도</Text></TouchableOpacity>
          </View>

          {adding && (
            <View style={styles.addRow}>
              <TextInput style={styles.input} value={newTitle} onChangeText={setNewTitle} placeholder="지도 이름 (예: 가족 여행)" placeholderTextColor={T.sub} maxLength={30} autoFocus />
              <TouchableOpacity style={styles.addConfirm} onPress={addMap}><Text style={{ color: "#fff", fontWeight: "700" }}>추가</Text></TouchableOpacity>
            </View>
          )}

          {maps.map((m) => (
            <View key={m.id} style={styles.mapCard}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mapTitle}>{m.title}</Text>
                  <Text style={styles.mapMeta}>기록 {counts[m.id] ?? 0}개 · 참여자 {m.members?.length || 1}명 · ♥ {m.like_count || 0}</Text>
                </View>
                {maps.length > 1 && <TouchableOpacity onPress={() => removeMap(m)} style={{ padding: 4 }}><Text style={{ fontSize: 18 }}>🗑</Text></TouchableOpacity>}
              </View>
              <View style={styles.visRow}>
                {[["private", "🔒 비공개"], ["public", "🌏 공개"]].map(([v, lb]) => (
                  <TouchableOpacity key={v} onPress={() => setVis(m, v)} style={[styles.visBtn, m.visibility === v && styles.visBtnOn]}>
                    <Text style={[styles.visTxt, m.visibility === v && { color: T.accent }]}>{lb}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.members}>
                {(m.members || ["나"]).map((mem, i) => (<View key={i} style={styles.memberChip}><Text style={styles.memberTxt}>{mem}</Text></View>))}
                <View style={[styles.memberChip, styles.inviteChip]}><Text style={{ color: T.sub, fontSize: 12, fontWeight: "700" }}>＋ 초대</Text></View>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>계정</Text>
          {hasSupabase ? (
            <TouchableOpacity style={styles.logoutBtn} onPress={signOut}><Text style={styles.logoutTxt}>로그아웃</Text></TouchableOpacity>
          ) : (
            <Text style={styles.note}>지금은 데모 모드예요 (로컬 저장). Supabase 키를 넣으면 로그인·서버 저장이 켜집니다.</Text>
          )}
        </View>
        <View style={{ height: 16 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.cream },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  brand: { fontSize: 21, fontWeight: "700", color: T.ink },
  section: { backgroundColor: "#fff", borderRadius: 22, marginBottom: 14, paddingHorizontal: 18, paddingVertical: 6, shadowColor: "#d68c8c", shadowOpacity: 0.1, shadowRadius: 12, elevation: 1 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, marginBottom: 4 },
  label: { fontSize: 12, fontWeight: "700", color: T.sub },
  addMapBtn: { backgroundColor: T.accent, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 14 },
  addMapTxt: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
  addRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  input: { flex: 1, borderWidth: 2, borderColor: T.line, borderRadius: 16, paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, color: T.ink },
  addConfirm: { backgroundColor: T.accent, borderRadius: 14, paddingHorizontal: 18, justifyContent: "center" },
  mapCard: { backgroundColor: T.soft, borderRadius: 20, padding: 16, marginBottom: 11 },
  mapTitle: { fontSize: 15, fontWeight: "700", color: T.ink },
  mapMeta: { fontSize: 12, color: T.sub, marginTop: 3 },
  visRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  visBtn: { flex: 1, backgroundColor: "#fff", borderWidth: 2, borderColor: T.line, borderRadius: 14, paddingVertical: 10, alignItems: "center" },
  visBtnOn: { borderColor: T.accent },
  visTxt: { fontSize: 13, fontWeight: "700", color: T.sub },
  members: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  memberChip: { backgroundColor: "#fff", borderRadius: 16, paddingVertical: 5, paddingHorizontal: 12 },
  memberTxt: { color: "#C9707F", fontSize: 12, fontWeight: "700" },
  inviteChip: { borderWidth: 1, borderColor: "#E8D5CC", borderStyle: "dashed", backgroundColor: "transparent" },
  note: { fontSize: 12, color: T.sub, lineHeight: 19, marginVertical: 12 },
  logoutBtn: { backgroundColor: T.soft, borderRadius: 16, paddingVertical: 14, alignItems: "center", marginVertical: 12 },
  logoutTxt: { color: "#C9707F", fontWeight: "700", fontSize: 15 },
});
