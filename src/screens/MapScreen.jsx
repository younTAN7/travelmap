// 지도 화면 — 시군구 지도 + 지역 선택 바텀시트(기록 보기/작성/수정)
import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TouchableOpacity, ScrollView, Image, StyleSheet, Modal, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SGG_BY_CODE } from "../data/regions";
import { T, isPhotoUri } from "../lib/theme";
import { repo } from "../data/repository";
import KoreaMap from "../components/KoreaMap";
import RecordComposer from "../components/RecordComposer";

const { width: SCREEN_W } = Dimensions.get("window");

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const [maps, setMaps] = useState([]);
  const [activeMapId, setActiveMapId] = useState(null);
  const [records, setRecords] = useState({});
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState(null); // null | 'view' | 'edit'
  const [pickerOpen, setPickerOpen] = useState(false);

  const activeMap = maps.find((m) => m.id === activeMapId);

  const loadMaps = useCallback(async () => {
    const ms = await repo.listMaps();
    setMaps(ms);
    if (ms.length && !activeMapId) setActiveMapId(ms[0].id);
  }, [activeMapId]);

  useEffect(() => { loadMaps(); }, []);
  useEffect(() => {
    if (!activeMapId) return;
    repo.getRecords(activeMapId).then(setRecords);
  }, [activeMapId]);

  const sel = selected ? SGG_BY_CODE[selected] : null;
  const selRec = selected ? records[selected] : null;

  const onSelectRegion = (code) => { setSelected(code); setMode(null); };
  const closeSheet = () => { setSelected(null); setMode(null); };

  const save = async (data) => {
    await repo.saveRecord(activeMapId, selected, data);
    const fresh = await repo.getRecords(activeMapId);
    setRecords(fresh);
    setMode(null);
  };
  const del = async () => {
    await repo.deleteRecord(activeMapId, selected);
    const fresh = await repo.getRecords(activeMapId);
    setRecords(fresh);
    closeSheet();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.switch} onPress={() => setPickerOpen(true)}>
          <Text style={styles.brand} numberOfLines={1}>{activeMap?.title || "내 여행 지도"}</Text>
          <Text style={{ color: T.sub, fontSize: 12 }}> ▾</Text>
        </TouchableOpacity>
        <View style={styles.counter}>
          <Text style={styles.counterNum}>{Object.keys(records).length}</Text>
          <Text style={styles.counterLabel}>기록</Text>
        </View>
      </View>

      {/* 지도 */}
      <View style={styles.mapArea}>
        <KoreaMap records={records} selected={selected} onSelectRegion={onSelectRegion} width="100%" height="100%" />
        {!sel && <Text style={styles.hint}>지역을 탭해서 우리의 추억을 기록해요 💕</Text>}
      </View>

      {/* 지도 선택 모달 */}
      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setPickerOpen(false)}>
          <View style={[styles.picker, { top: insets.top + 50 }]}>
            {maps.map((m) => (
              <TouchableOpacity key={m.id} style={[styles.pickItem, m.id === activeMapId && styles.pickItemOn]}
                onPress={() => { setActiveMapId(m.id); setPickerOpen(false); setSelected(null); }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickTitle}>{m.title}</Text>
                  <Text style={styles.pickMeta}>{m.visibility === "public" ? "공개" : "비공개"} · 참여자 {m.members?.length || 1}명</Text>
                </View>
                {m.id === activeMapId && <Text style={{ color: T.accent }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 바텀시트 */}
      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={closeSheet}>
        <TouchableOpacity style={styles.sheetBg} activeOpacity={1} onPress={closeSheet} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          {mode === "edit" ? (
            <RecordComposer regionCode={selected} regionName={sel?.name} initial={selRec}
              onCancel={() => setMode(null)} onSave={save} />
          ) : mode === "view" && selRec ? (
            <PostView region={sel} rec={selRec} onClose={() => setMode(null)} onEdit={() => setMode("edit")} onDelete={del} />
          ) : (
            <View>
              <View style={styles.sheetHead}>
                <View>
                  <Text style={styles.sheetTitle}>{sel?.name}</Text>
                  <Text style={styles.sheetSido}>{sel?.sido} {sel?.name}</Text>
                </View>
                <TouchableOpacity style={styles.close} onPress={closeSheet}><Text style={{ color: T.accent, fontWeight: "700" }}>✕</Text></TouchableOpacity>
              </View>
              {selRec ? (
                <TouchableOpacity onPress={() => setMode("view")}>
                  {isPhotoUri(selRec.cover)
                    ? <Image source={{ uri: selRec.cover }} style={styles.previewCover} />
                    : selRec.coverColor
                    ? <View style={[styles.previewCover, { backgroundColor: selRec.coverColor }]} />
                    : <View style={[styles.previewCover, styles.previewEmoji]}><Text style={{ fontSize: 56 }}>{selRec.coverEmoji || "📍"}</Text></View>}
                  <Text style={styles.previewTitle}>{selRec.title || "(제목 없음)"}</Text>
                  <Text style={styles.readMore}>전체 읽기 ›</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.empty}>
                  <Text style={{ fontSize: 28 }}>📍</Text>
                  <Text style={styles.emptyTxt}>아직 이 지역의 기록이 없어요</Text>
                </View>
              )}
              <TouchableOpacity style={styles.primary} onPress={() => setMode("edit")}>
                <Text style={styles.primaryTxt}>{selRec ? "기록 수정하기" : "＋ 기록 작성하기"}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

function PostView({ region, rec, onClose, onEdit, onDelete }) {
  return (
    <ScrollView style={{ maxHeight: 540 }}>
      <View style={styles.sheetHead}>
        <View>
          <Text style={styles.sheetTitle}>{region.name}</Text>
          <Text style={styles.sheetSido}>{region.sido} {region.name}</Text>
        </View>
        <TouchableOpacity style={styles.close} onPress={onClose}><Text style={{ color: T.accent, fontWeight: "700" }}>✕</Text></TouchableOpacity>
      </View>
      <Text style={styles.postTitle}>{rec.title || "(제목 없음)"}</Text>
      {rec.blocks?.map((b, i) =>
        b.type === "text"
          ? (b.value?.trim() ? <Text key={i} style={styles.postPara}>{b.value}</Text> : null)
          : <Image key={i} source={{ uri: b.uri }} style={styles.postImg} />
      )}
      <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        <TouchableOpacity style={[styles.btn, styles.ghost]} onPress={onEdit}><Text style={styles.ghostTxt}>✎ 수정</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.delBtn]} onPress={onDelete}><Text style={{ color: "#c0392b", fontWeight: "700" }}>🗑 삭제</Text></TouchableOpacity>
      </View>
      <View style={{ height: 12 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.cream },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 6 },
  switch: { flexDirection: "row", alignItems: "center", maxWidth: 260 },
  brand: { fontSize: 21, fontWeight: "700", color: T.ink },
  counter: { backgroundColor: T.accent, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 15, alignItems: "center" },
  counterNum: { color: "#fff", fontSize: 17, fontWeight: "700" },
  counterLabel: { color: "#fff", opacity: 0.85, fontSize: 10 },
  mapArea: { flex: 1, paddingHorizontal: 8 },
  hint: { position: "absolute", bottom: 16, alignSelf: "center", backgroundColor: "rgba(255,255,255,.96)", paddingVertical: 10, paddingHorizontal: 18, borderRadius: 24, fontSize: 12.5, color: "#9b8c82", fontWeight: "600", overflow: "hidden" },
  modalBg: { flex: 1, backgroundColor: "rgba(74,64,56,.2)" },
  picker: { position: "absolute", left: 20, right: 20, backgroundColor: "#fff", borderRadius: 22, padding: 8, shadowColor: "#d68c8c", shadowOpacity: 0.28, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  pickItem: { flexDirection: "row", alignItems: "center", borderRadius: 16, padding: 13 },
  pickItemOn: { backgroundColor: T.soft },
  pickTitle: { fontSize: 14, fontWeight: "700", color: T.ink },
  pickMeta: { fontSize: 11.5, color: T.sub, marginTop: 2 },
  sheetBg: { flex: 1, backgroundColor: "rgba(74,64,56,.32)" },
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 22, paddingTop: 12 },
  handle: { width: 44, height: 5, backgroundColor: "#F0DAD2", borderRadius: 3, alignSelf: "center", marginBottom: 16 },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  sheetTitle: { fontSize: 21, fontWeight: "700", color: T.ink },
  sheetSido: { fontSize: 12.5, color: T.sub, marginTop: 3 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: T.soft, alignItems: "center", justifyContent: "center" },
  previewCover: { width: "100%", height: 170, borderRadius: 20, marginBottom: 4 },
  previewEmoji: { backgroundColor: T.soft, alignItems: "center", justifyContent: "center" },
  previewTitle: { fontSize: 19, fontWeight: "700", color: T.ink, marginTop: 12 },
  readMore: { color: T.accent, fontWeight: "700", fontSize: 13, marginTop: 8, marginBottom: 4 },
  empty: { alignItems: "center", paddingVertical: 24 },
  emptyTxt: { fontSize: 14, color: T.sub, marginTop: 8 },
  primary: { backgroundColor: T.accent, borderRadius: 18, paddingVertical: 15, alignItems: "center", marginTop: 14 },
  primaryTxt: { color: "#fff", fontSize: 15, fontWeight: "700" },
  postTitle: { fontSize: 25, fontWeight: "800", color: T.ink, marginVertical: 14, lineHeight: 34 },
  postPara: { fontSize: 15.5, lineHeight: 27, color: "#5e544b", marginBottom: 16 },
  postImg: { width: "100%", height: 220, borderRadius: 18, marginBottom: 16 },
  btn: { flex: 1, borderRadius: 18, paddingVertical: 15, alignItems: "center" },
  ghost: { backgroundColor: T.soft },
  ghostTxt: { color: "#C9707F", fontSize: 15, fontWeight: "700" },
  delBtn: { backgroundColor: "#fff", borderWidth: 1.5, borderColor: "#F3D2D2" },
});
