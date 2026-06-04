// 여행지 추천 — 안가본 곳만/전체 + 시도 선택 + 랜덤 추천
import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { MAP, SGG_BY_CODE, BBOX_BY_CODE, SIDO_COLORS, SIDO_NAMES } from "../data/regions";
import { T } from "../lib/theme";
import { repo } from "../data/repository";

export default function RecoScreen() {
  const insets = useSafeAreaInsets();
  const [includeVisited, setIncludeVisited] = useState(false);
  const [sidoFilter, setSidoFilter] = useState("전체");
  const [result, setResult] = useState(null);
  const [visited, setVisited] = useState(new Set());

  const loadVisited = useCallback(async () => {
    const maps = await repo.listMaps();
    const codes = new Set();
    for (const m of maps) {
      const recs = await repo.getRecords(m.id);
      Object.keys(recs).forEach((c) => codes.add(c));
    }
    setVisited(codes);
  }, []);
  useEffect(() => { loadVisited(); }, []);

  const roll = () => {
    let pool = MAP.r;
    if (sidoFilter !== "전체") pool = pool.filter((r) => r[2] === sidoFilter);
    if (!includeVisited) pool = pool.filter((r) => !visited.has(r[0]));
    if (!pool.length) { setResult({ empty: true }); return; }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setResult({ code: pick[0], name: pick[1], sido: pick[2], visited: visited.has(pick[0]) });
  };

  const recoVB = (code) => {
    const bb = BBOX_BY_CODE[code]; const s = Math.max(bb.w, bb.h) * 1.3;
    return `${bb.x + bb.w / 2 - s / 2} ${bb.y + bb.h / 2 - s / 2} ${s} ${s}`;
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.brand}>여행지 추천</Text>
        <Text style={styles.sub}>다음 여행지를 랜덤으로 💕</Text>
      </View>
      <ScrollView style={{ flex: 1, paddingHorizontal: 16 }}>
        {/* 범위 */}
        <View style={styles.section}>
          <Text style={styles.label}>추천 범위</Text>
          <View style={styles.seg}>
            <TouchableOpacity style={[styles.segBtn, !includeVisited && styles.segOn]} onPress={() => setIncludeVisited(false)}>
              <Text style={[styles.segTxt, !includeVisited && styles.segTxtOn]}>안 가본 곳만</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.segBtn, includeVisited && styles.segOn]} onPress={() => setIncludeVisited(true)}>
              <Text style={[styles.segTxt, includeVisited && styles.segTxtOn]}>전체에서</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 시도 */}
        <View style={styles.section}>
          <Text style={styles.label}>지역 (시·도)</Text>
          <View style={styles.chips}>
            {["전체", ...SIDO_NAMES].map((s) => (
              <TouchableOpacity key={s} onPress={() => setSidoFilter(s)} style={[styles.chip, sidoFilter === s && styles.chipOn]}>
                <Text style={[styles.chipTxt, sidoFilter === s && styles.chipTxtOn]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 결과 */}
        {result && (result.empty ? (
          <View style={styles.empty}><Text style={{ fontSize: 30 }}>🎉</Text><Text style={styles.emptyTxt}>조건에 맞는 곳이 없어요 (다 가보셨나봐요!)</Text></View>
        ) : (
          <View style={styles.recoCard}>
            <Svg width={130} height={130} viewBox={recoVB(result.code)}>
              <Path d={SGG_BY_CODE[result.code].d} fill={SIDO_COLORS[result.sido]} fillOpacity={0.9} stroke="#1a1a1a" strokeWidth={1} />
            </Svg>
            <Text style={styles.recoSido}>{result.sido}</Text>
            <Text style={styles.recoName}>{result.name}</Text>
            {result.visited && <Text style={styles.recoVisited}>✓ 이미 기록한 곳</Text>}
          </View>
        ))}

        <TouchableOpacity style={styles.primary} onPress={roll}>
          <Text style={styles.primaryTxt}>🎲 {result ? "다시 추천받기" : "여행지 추천받기"}</Text>
        </TouchableOpacity>
        <View style={{ height: 16 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.cream },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  brand: { fontSize: 21, fontWeight: "700", color: T.ink },
  sub: { fontSize: 12, color: T.sub, marginTop: 3 },
  section: { backgroundColor: "#fff", borderRadius: 22, marginBottom: 14, paddingHorizontal: 18, paddingVertical: 4, shadowColor: "#d68c8c", shadowOpacity: 0.1, shadowRadius: 12, elevation: 1 },
  label: { fontSize: 12, fontWeight: "700", color: T.sub, marginTop: 14, marginBottom: 4 },
  seg: { flexDirection: "row", backgroundColor: T.soft, borderRadius: 16, padding: 5, marginVertical: 10 },
  segBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: "center" },
  segOn: { backgroundColor: T.accent },
  segTxt: { fontSize: 13.5, fontWeight: "700", color: T.sub },
  segTxtOn: { color: "#fff" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginVertical: 8 },
  chip: { backgroundColor: T.soft, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 14 },
  chipOn: { backgroundColor: T.accent },
  chipTxt: { fontSize: 13, fontWeight: "700", color: T.sub },
  chipTxtOn: { color: "#fff" },
  recoCard: { backgroundColor: "#fff", borderRadius: 26, paddingVertical: 28, paddingHorizontal: 22, alignItems: "center", marginTop: 6, shadowColor: "#d68c8c", shadowOpacity: 0.16, shadowRadius: 20, elevation: 3 },
  recoSido: { fontSize: 13, color: T.sub, fontWeight: "700" },
  recoName: { fontSize: 30, fontWeight: "800", color: T.ink, marginTop: 2 },
  recoVisited: { marginTop: 12, fontSize: 12, color: "#fff", backgroundColor: T.accent2, borderRadius: 16, paddingVertical: 5, paddingHorizontal: 14, fontWeight: "700", overflow: "hidden" },
  empty: { alignItems: "center", paddingVertical: 24 },
  emptyTxt: { fontSize: 14, color: T.sub, marginTop: 8 },
  primary: { backgroundColor: T.accent, borderRadius: 18, paddingVertical: 15, alignItems: "center", marginTop: 16, shadowColor: T.accent, shadowOpacity: 0.4, shadowRadius: 18, elevation: 4 },
  primaryTxt: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
