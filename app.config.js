// Expo 앱 설정. 환경변수(.env)를 extra 로 앱에 주입.
// 키가 없으면 앱은 자동으로 '데모 모드(로컬 저장)'로 동작합니다.
export default {
  expo: {
    name: "트래블 맵",
    slug: "travel-map",
    version: "0.1.0",
    orientation: "portrait",
    scheme: "travelmap",
    userInterfaceStyle: "light",
    splash: {
      backgroundColor: "#F5F1E8",
      resizeMode: "contain",
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "app.travelmap.mvp",
    },
    android: {
      package: "app.travelmap.mvp",
      adaptiveIcon: { backgroundColor: "#F5F1E8" },
    },
    web: { bundler: "metro" },
    plugins: [
      [
        "expo-image-picker",
        {
          photosPermission: "여행 기록에 사진을 추가하기 위해 사진 보관함 접근이 필요합니다.",
          cameraPermission: "여행 기록 사진을 촬영하기 위해 카메라 접근이 필요합니다.",
        },
      ],
    ],
    extra: {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? null,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? null,
    },
  },
};
