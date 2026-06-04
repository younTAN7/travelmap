// 대표사진 Crop — 그 시군구 모양 틀 안에서 사진 위치/크기 조정
// 드래그(PanResponder)로 위치, +/- 버튼으로 크기. 결과 {scale,x,y} 반환.
import React, { useRef, useState } from "react";
import { View, Text, TouchableOpacity, PanResponder, StyleSheet } from "react-native";
import Svg, { Path, G, Image as SvgImage, ClipPath, Defs } from "react-native-svg";
import { SGG_BY_CODE, BBOX_BY_CODE } from "../data/regions";
import { T } from "../lib/theme";

const VB = 280; // 미리보기 정사각형 크기

export default function CoverCropper({ regionCode, uri, initial, onCancel, onDone }) {
  const [t, setT] = useState(initial || { scale: 1, x: 0, y: 0 });
  const tRef = useRef(t);
  tRef.current = t;
  const start = useRef({ x: 0, y: 0 });

  const r = SGG_BY_CODE[regionCode];
  const bb = BBOX_BY_CODE[regionCode];

  const fit = Math.min(VB / bb.w, VB / bb.h) * 0.9;
  const shapeW = bb.w * fit, shapeH = bb.h * fit;
  const offX = (VB - shapeW) / 2, offY = (VB - shapeH) / 2;
  const pathTransform = `translate(${offX - bb.x * fit}, ${offY - bb.y * fit}) scale(${fit})`;

  const imgW = shapeW * t.scale, imgH = shapeH * t.scale;
  const imgX = offX - (imgW - shapeW) / 2 + t.x * shapeW;
  const imgY = offY - (imgH - shapeH) / 2 + t.y * shapeH;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => { start.current = { x: tRef.current.x, y: tRef.current.y }; },
      onPanResponderMove: (_e, g) => {
        setT((p) => ({ ...p, x: start.current.x + g.dx / shapeW, y: start.current.y + g.dy / shapeH }));
      },
    })
  ).current;

  const zoom = (delta) => setT((p) => ({ ...p, scale: Math.min(3, Math.max(1, +(p.scale + delta).toFixed(2))) }));

  return (
    <View>
      <Text style={styles.title}>사진 맞추기</Text>
      <Text style={styles.sub}>{r?.name} 모양에 맞춰 움직여보세요</Text>

      <View style={styles.previewWrap} {...pan.panHandlers}>
        <Svg width={VB} height={VB} viewBox={`0 0 ${VB} ${VB}`}>
          <Defs>
            <ClipPath id="cropclip"><Path d={r.d} transform={pathTransform} /></ClipPath>
          </Defs>
          {/* 틀 밖 흐린 사진 */}
          <SvgImage href={{ uri }} x={imgX} y={imgY} width={imgW} height={imgH} preserveAspectRatio="xMidYMid slice" opacity={0.28} />
          {/* 틀 안 선명 사진 */}
          <G clipPath="url(#cropclip)">
            <SvgImage href={{ uri }} x={imgX} y={imgY} width={imgW} height={imgH} preserveAspectRatio="xMidYMid slice" />
          </G>
          {/* 모양 테두리 */}
          <Path d={r.d} transform={pathTransform} fill="none" stroke="#fff" strokeWidth={2.5} />
          <Path d={r.d} transform={pathTransform} fill="none" stroke={T.accent} strokeWidth={1.2} />
        </Svg>
      </View>

      {/* 확대/축소 */}
      <View style={styles.zoomRow}>
        <TouchableOpacity style={styles.zoomBtn} onPress={() => zoom(-0.2)}><Text style={styles.zoomTxt}>🔍−</Text></TouchableOpacity>
        <Text style={styles.scaleLabel}>{Math.round(t.scale * 100)}%</Text>
        <TouchableOpacity style={styles.zoomBtn} onPress={() => zoom(0.2)}><Text style={styles.zoomTxt}>🔍+</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => setT({ scale: 1, x: 0, y: 0 })}>
        <Text style={styles.reset}>↺ 처음으로</Text>
      </TouchableOpacity>

      <View style={styles.btnRow}>
        <TouchableOpacity style={[styles.btn, styles.ghost]} onPress={onCancel}><Text style={styles.ghostTxt}>취소</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.primary]} onPress={() => onDone(t)}><Text style={styles.primaryTxt}>이대로 할게요</Text></TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 21, fontWeight: "700", color: T.ink },
  sub: { fontSize: 12.5, color: T.sub, marginTop: 3, marginBottom: 12 },
  previewWrap: { width: VB, height: VB, alignSelf: "center", marginBottom: 16 },
  zoomRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16 },
  zoomBtn: { backgroundColor: T.soft, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 18 },
  zoomTxt: { fontSize: 16 },
  scaleLabel: { fontSize: 14, color: T.sub, fontWeight: "700", minWidth: 54, textAlign: "center" },
  reset: { textAlign: "center", color: T.sub, fontSize: 13, marginTop: 12 },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 18 },
  btn: { flex: 1, borderRadius: 18, paddingVertical: 15, alignItems: "center" },
  ghost: { backgroundColor: T.soft },
  ghostTxt: { color: "#C9707F", fontSize: 15, fontWeight: "700" },
  primary: { backgroundColor: T.accent },
  primaryTxt: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
