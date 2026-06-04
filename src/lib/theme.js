// 몽글몽글 커플 테마 토큰
export const T = {
  ink: "#4a4038",      // 부드러운 잉크
  cream: "#FFF9F3",    // 따뜻한 배경
  card: "#ffffff",
  accent: "#FF8BA0",   // 코랄 핑크 (포인트)
  accent2: "#FFB5A7",  // 살구
  soft: "#FCEEE8",     // 연한 살구 배경
  sub: "#A89B91",      // 보조 텍스트
  line: "#F3E0D8",     // 연한 경계선
  // 색깔 썸네일 팔레트
  coverColors: ["#FF8BA0","#FFB5A7","#FFD3A5","#FCD5CE","#C9E4DE","#A5D8E6","#B5A7E6","#F4A6C0","#FAE588","#B8E0A0"],
  emojis: ["🏖️","⛰️","🍜","🏯","🌸","🌊","🦌","🏮","☕","🌃","🛶","🏝️","🌭","🎑","🚞","🍶"],
};

// 색을 흰색과 섞어 연하게 (지도 채움 톤)
export function mixWhite(hex, t) {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  const mr = Math.round(r + (255-r)*t), mg = Math.round(g + (255-g)*t), mb = Math.round(b + (255-b)*t);
  return `rgb(${mr},${mg},${mb})`;
}

export const isPhotoUri = (p) =>
  typeof p === "string" && (p.startsWith("file:") || p.startsWith("http") || p.startsWith("data:") || p.startsWith("content:"));
