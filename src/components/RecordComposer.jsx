// 블로그식 기록 에디터 — 제목 + 문단/사진 블록 + 대표(사진crop/이모지/색깔)
import React, { useState, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, Image, ScrollView, StyleSheet } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { T, isPhotoUri } from "../lib/theme";
import { repo } from "../data/repository";
import CoverCropper from "./CoverCropper";

const bid = () => "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export default function RecordComposer({ regionCode, regionName, initial, onCancel, onSave }) {
  const [title, setTitle] = useState(initial?.title || "");
  const [blocks, setBlocks] = useState(() => {
    const src = initial?.blocks?.length ? initial.blocks : [{ type: "text", value: "" }];
    return src.map((b) => (b.id ? b : { ...b, id: bid() }));
  });
  const [coverUri, setCoverUri] = useState(initial?.cover || null);
  const [coverEmoji, setCoverEmoji] = useState(initial?.coverEmoji || null);
  const [coverColor, setCoverColor] = useState(initial?.coverColor || null);
  const [coverTransform, setCoverTransform] = useState(initial?.coverTransform || { scale: 1, x: 0, y: 0 });
  const [cropping, setCropping] = useState(false);
  const [busy, setBusy] = useState(false);

  const addText = () => setBlocks((bs) => [...bs, { type: "text", value: "", id: bid() }]);
  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (res.canceled) return;
    const uri = res.assets[0].uri;
    setBlocks((bs) => [...bs, { type: "image", uri, id: bid() }]);
    setCoverUri((c) => { if (!c) { setCoverTransform({ scale: 1, x: 0, y: 0 }); setCoverEmoji(null); setCoverColor(null); return uri; } return c; });
  };
  const updateText = (id, v) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, value: v } : b)));
  const removeBlock = (id) => setBlocks((bs) => {
    const tg = bs.find((b) => b.id === id);
    if (tg?.type === "image" && tg.uri === coverUri) setCoverUri(null);
    return bs.filter((b) => b.id !== id);
  });
  const setCover = (uri) => {
    if (uri !== coverUri) { setCoverUri(uri); setCoverEmoji(null); setCoverColor(null); setCoverTransform({ scale: 1, x: 0, y: 0 }); }
    setCropping(true);
  };
  const pickEmoji = (e) => { setCoverEmoji(e); setCoverColor(null); setCoverUri(null); };
  const pickColor = (c) => { setCoverColor(c); setCoverEmoji(null); setCoverUri(null); };

  const handleSave = async () => {
    setBusy(true);
    try {
      // 사진 블록 업로드 → uri를 영구 url로 치환 (로컬 모드면 그대로)
      const uploadedBlocks = [];
      for (const b of blocks) {
        if (b.type === "image") {
          const url = await repo.uploadPhoto(b.uri);
          uploadedBlocks.push({ type: "image", uri: url, id: b.id });
        } else {
          uploadedBlocks.push(b);
        }
      }
      let cover = null, ce = null, cc = null, ct = null;
      if (coverUri) {
        // coverUri가 블록 중 하나면 업로드된 url로 매칭
        const idx = blocks.findIndex((b) => b.type === "image" && b.uri === coverUri);
        cover = idx >= 0 ? uploadedBlocks[idx].uri : await repo.uploadPhoto(coverUri);
        ct = coverTransform;
      } else if (coverEmoji) { ce = coverEmoji; }
      else if (coverColor) { cc = coverColor; }
      else {
        const firstImg = uploadedBlocks.find((b) => b.type === "image");
        if (firstImg) { cover = firstImg.uri; ct = { scale: 1, x: 0, y: 0 }; }
        else { ce = T.emojis[0]; }
      }
      onSave({ title, blocks: uploadedBlocks, cover, coverTransform: ct, coverEmoji: ce, coverColor: cc });
    } finally {
      setBusy(false);
    }
  };

  if (cropping && isPhotoUri(coverUri)) {
    return (
      <CoverCropper regionCode={regionCode} uri={coverUri} initial={coverTransform}
        onCancel={() => setCropping(false)} onDone={(t) => { setCoverTransform(t); setCropping(false); }} />
    );
  }

  return (
    <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled">
      <View style={styles.head}>
        <View>
          <Text style={styles.title}>{regionName}</Text>
          <Text style={styles.sub}>{initial ? "기록 수정" : "새 기록 작성"}</Text>
        </View>
        <TouchableOpacity style={styles.close} onPress={onCancel}><Text style={{ color: T.accent, fontWeight: "700" }}>✕</Text></TouchableOpacity>
      </View>

      <TextInput style={styles.titleInput} value={title} onChangeText={setTitle} placeholder="제목을 입력하세요" placeholderTextColor={T.sub} maxLength={50} />

      {blocks.map((b) => (
        <View key={b.id} style={{ marginBottom: 10 }}>
          {b.type === "text" ? (
            <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
              <TextInput style={styles.para} value={b.value} onChangeText={(v) => updateText(b.id, v)} placeholder="이곳에서의 이야기를 들려주세요…" placeholderTextColor={T.sub} multiline />
              {blocks.length > 1 && <TouchableOpacity onPress={() => removeBlock(b.id)} style={styles.blockDel}><Text style={{ color: T.accent, fontSize: 11 }}>✕</Text></TouchableOpacity>}
            </View>
          ) : (
            <View style={styles.imgBlock}>
              <Image source={{ uri: b.uri }} style={styles.imgBlockImg} />
              <View style={styles.imgActions}>
                <TouchableOpacity style={[styles.imgActBtn, b.uri === coverUri && styles.imgActBtnOn]} onPress={() => setCover(b.uri)}>
                  <Text style={[styles.imgActTxt, b.uri === coverUri && { color: T.accent }]}>{b.uri === coverUri ? "★ 대표 · 위치조정" : "☆ 대표로"}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.imgDelBtn} onPress={() => removeBlock(b.id)}><Text style={{ color: "#D99", fontWeight: "700", fontSize: 13 }}>삭제</Text></TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      ))}

      <View style={styles.addRow}>
        <TouchableOpacity style={styles.addBtn} onPress={addText}><Text style={styles.addTxt}>＋ 문단</Text></TouchableOpacity>
        <TouchableOpacity style={styles.addBtn} onPress={pickPhoto}><Text style={styles.addTxt}>📷 사진</Text></TouchableOpacity>
      </View>

      {!coverUri && (
        <>
          <Text style={styles.label}>대표 표시 · 이모지</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
            {T.emojis.map((e) => (
              <TouchableOpacity key={e} onPress={() => pickEmoji(e)} style={[styles.chip, coverEmoji === e && styles.chipOn]}>
                <Text style={{ fontSize: 24 }}>{e}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.label}>대표 표시 · 색깔</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {T.coverColors.map((c) => (
              <TouchableOpacity key={c} onPress={() => pickColor(c)} style={[styles.colorChip, { backgroundColor: c }, coverColor === c && styles.colorChipOn]} />
            ))}
          </ScrollView>
        </>
      )}

      <View style={styles.btnRow}>
        <TouchableOpacity style={[styles.btn, styles.ghost]} onPress={onCancel}><Text style={styles.ghostTxt}>취소</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.primary]} onPress={handleSave} disabled={busy}>
          <Text style={styles.primaryTxt}>{busy ? "저장 중…" : "저장"}</Text>
        </TouchableOpacity>
      </View>
      <View style={{ height: 16 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  title: { fontSize: 21, fontWeight: "700", color: T.ink },
  sub: { fontSize: 12.5, color: T.sub, marginTop: 3 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: T.soft, alignItems: "center", justifyContent: "center" },
  titleInput: { borderBottomWidth: 2.5, borderBottomColor: T.line, paddingVertical: 8, fontSize: 21, fontWeight: "700", color: T.ink, marginBottom: 8 },
  para: { flex: 1, fontSize: 15.5, lineHeight: 24, color: "#5e544b", paddingVertical: 8, paddingRight: 8 },
  blockDel: { width: 24, height: 24, borderRadius: 12, backgroundColor: T.soft, alignItems: "center", justifyContent: "center", marginTop: 8 },
  imgBlock: { borderRadius: 18, overflow: "hidden", backgroundColor: T.soft },
  imgBlockImg: { width: "100%", height: 220 },
  imgActions: { flexDirection: "row", gap: 8, padding: 8 },
  imgActBtn: { flex: 1, borderWidth: 2, borderColor: T.line, borderRadius: 14, paddingVertical: 9, alignItems: "center", backgroundColor: "#fff" },
  imgActBtnOn: { borderColor: T.accent },
  imgActTxt: { fontSize: 13, fontWeight: "700", color: T.sub },
  imgDelBtn: { borderRadius: 14, paddingVertical: 9, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  addRow: { flexDirection: "row", gap: 8, marginTop: 10, paddingTop: 14, borderTopWidth: 2, borderTopColor: T.line, borderStyle: "dashed" },
  addBtn: { flex: 1, borderWidth: 2, borderColor: "#F0CFC4", borderStyle: "dashed", borderRadius: 16, paddingVertical: 13, alignItems: "center", backgroundColor: "#FFFCFA" },
  addTxt: { fontSize: 14, fontWeight: "700", color: "#D98E86" },
  label: { fontSize: 12, fontWeight: "700", color: T.sub, marginTop: 14, marginBottom: 6 },
  chip: { width: 48, height: 48, borderRadius: 16, backgroundColor: T.soft, alignItems: "center", justifyContent: "center", marginRight: 8, borderWidth: 2.5, borderColor: "transparent" },
  chipOn: { borderColor: T.accent },
  colorChip: { width: 46, height: 46, borderRadius: 14, marginRight: 8, borderWidth: 3, borderColor: "transparent" },
  colorChipOn: { borderColor: T.accent },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 18 },
  btn: { flex: 1, borderRadius: 18, paddingVertical: 15, alignItems: "center" },
  ghost: { backgroundColor: T.soft },
  ghostTxt: { color: "#C9707F", fontSize: 15, fontWeight: "700" },
  primary: { backgroundColor: T.accent },
  primaryTxt: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
