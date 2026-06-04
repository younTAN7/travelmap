// 대한민국 시군구 지도 (react-native-svg)
// 모든 지역 흰색 채움 + 시군구 얇은 검정 / 시도 두꺼운 검정 테두리
// 대표 사진은 그 지역 모양으로 클리핑(crop transform 적용), 이모지/색깔 썸네일 지원
import React, { useMemo } from "react";
import Svg, { Path, G, Image as SvgImage, ClipPath, Defs, Text as SvgText } from "react-native-svg";
import { MAP, SIDO_OUTLINE, SIDO_NAMES, SGG_BY_CODE, BBOX_BY_CODE, FULL_BBOX } from "../data/regions";
import { isPhotoUri } from "../lib/theme";

export default function KoreaMap({ records = {}, selected, onSelectRegion, width, height }) {
  const vb = FULL_BBOX;

  const photoCovers = useMemo(() =>
    Object.entries(records).filter(([, r]) => isPhotoUri(r.cover)).map(([code]) => code), [records]);

  return (
    <Svg width={width} height={height} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="xMidYMid meet">
      <Defs>
        {photoCovers.map((code) => {
          const r = SGG_BY_CODE[code];
          return r ? <ClipPath id={`c-${code}`} key={code}><Path d={r.d} /></ClipPath> : null;
        })}
      </Defs>

      {/* 시군구 폴리곤 */}
      {MAP.r.map(([code, name, sido, cx, cy, d]) => {
        const rec = records[code];
        const hasPhoto = rec && isPhotoUri(rec.cover);
        const isSel = selected === code;
        const fill = rec && rec.coverColor && !hasPhoto ? rec.coverColor : "#ffffff";
        return (
          <Path key={code} d={d} onPress={() => onSelectRegion && onSelectRegion(code)}
            fill={fill} stroke="#3a3a3a" strokeWidth={isSel ? 1.6 : 0.5} strokeOpacity={isSel ? 1 : 0.6} />
        );
      })}

      {/* 시도(광역시/도) 경계 — 두꺼운 검정 */}
      {SIDO_NAMES.map((sido) => (
        <Path key={"s-" + sido} d={SIDO_OUTLINE[sido] || ""} fill="none"
          stroke="#1a1a1a" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" opacity={0.95} />
      ))}

      {/* 대표 사진 (crop transform 적용) */}
      {photoCovers.map((code) => {
        const rec = records[code]; const bb = BBOX_BY_CODE[code]; if (!bb) return null;
        const t = rec.coverTransform || { scale: 1, x: 0, y: 0 };
        const w = bb.w * t.scale, h = bb.h * t.scale;
        const x = bb.x - (w - bb.w) / 2 + t.x * bb.w;
        const y = bb.y - (h - bb.h) / 2 + t.y * bb.h;
        return (
          <G key={"ph-" + code} clipPath={`url(#c-${code})`}>
            <SvgImage href={{ uri: rec.cover }} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
          </G>
        );
      })}

      {/* 사진 지역 외곽선 */}
      {photoCovers.map((code) => {
        const r = SGG_BY_CODE[code]; if (!r) return null;
        return <Path key={"ol-" + code} d={r.d} fill="none"
          stroke={selected === code ? "#1a1a1a" : "#fff"} strokeWidth={selected === code ? 2.4 : 1.3} />;
      })}

      {/* 이모지 배지 */}
      {Object.entries(records).map(([code, rec]) => {
        if (isPhotoUri(rec.cover) || !rec.coverEmoji) return null;
        const r = SGG_BY_CODE[code]; if (!r) return null;
        return <SvgText key={"em-" + code} x={r.cx} y={r.cy} fontSize={13} textAnchor="middle" alignmentBaseline="central">{rec.coverEmoji}</SvgText>;
      })}

      {/* 선택 강조 */}
      {selected && SGG_BY_CODE[selected] && (
        <Path d={SGG_BY_CODE[selected].d} fill="none" stroke="#1a1a1a" strokeWidth={2.2} strokeLinejoin="round" />
      )}
    </Svg>
  );
}
