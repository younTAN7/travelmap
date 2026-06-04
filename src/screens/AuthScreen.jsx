// 로그인 / 회원가입 화면 (이메일). Supabase 모드에서만 노출됨.
import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { T } from "../lib/theme";
import { useAuth } from "../context/AuthContext";

export default function AuthScreen() {
  const { signInWithEmail, signUpWithEmail } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !pw) { Alert.alert("입력 필요", "이메일과 비밀번호를 입력해주세요."); return; }
    setBusy(true);
    try {
      const { error } = isSignUp
        ? await signUpWithEmail(email.trim(), pw, name.trim())
        : await signInWithEmail(email.trim(), pw);
      if (error) Alert.alert("오류", error.message);
      else if (isSignUp) Alert.alert("확인 메일 발송", "이메일을 확인하고 인증을 완료해주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.inner}>
        <Text style={styles.logo}>🗺️</Text>
        <Text style={styles.title}>트래블 맵</Text>
        <Text style={styles.sub}>우리의 발자취를 지도에 담아요 💕</Text>

        {isSignUp && (
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="닉네임" placeholderTextColor={T.sub} />
        )}
        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="이메일" placeholderTextColor={T.sub} autoCapitalize="none" keyboardType="email-address" />
        <TextInput style={styles.input} value={pw} onChangeText={setPw} placeholder="비밀번호" placeholderTextColor={T.sub} secureTextEntry />

        <TouchableOpacity style={styles.primary} onPress={submit} disabled={busy}>
          <Text style={styles.primaryTxt}>{busy ? "처리 중…" : isSignUp ? "가입하기" : "로그인"}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsSignUp((v) => !v)}>
          <Text style={styles.switch}>{isSignUp ? "이미 계정이 있어요 · 로그인" : "처음이신가요? · 회원가입"}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.cream },
  inner: { flex: 1, justifyContent: "center", paddingHorizontal: 28 },
  logo: { fontSize: 52, textAlign: "center" },
  title: { fontSize: 28, fontWeight: "800", color: T.ink, textAlign: "center", marginTop: 8 },
  sub: { fontSize: 14, color: T.sub, textAlign: "center", marginTop: 6, marginBottom: 28 },
  input: { backgroundColor: "#fff", borderRadius: 16, paddingHorizontal: 16, paddingVertical: 15, fontSize: 15, color: T.ink, marginBottom: 12, borderWidth: 2, borderColor: T.line },
  primary: { backgroundColor: T.accent, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 6, shadowColor: T.accent, shadowOpacity: 0.4, shadowRadius: 18, elevation: 4 },
  primaryTxt: { color: "#fff", fontSize: 16, fontWeight: "700" },
  switch: { textAlign: "center", color: "#C9707F", fontSize: 14, fontWeight: "700", marginTop: 18 },
});
