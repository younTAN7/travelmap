// 로그인 상태 관리. Supabase 세션을 추적하고, 키가 없으면 데모 모드(로그인 생략).
import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase, HAS_SUPABASE } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!HAS_SUPABASE) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const signInWithEmail = async (email, password) => {
    if (!HAS_SUPABASE) return { error: null };
    return supabase.auth.signInWithPassword({ email, password });
  };
  const signUpWithEmail = async (email, password, displayName) => {
    if (!HAS_SUPABASE) return { error: null };
    return supabase.auth.signUp({
      email, password,
      options: { data: { display_name: displayName || "여행자" } },
    });
  };
  const signOut = async () => {
    if (!HAS_SUPABASE) return;
    await supabase.auth.signOut();
  };

  // 데모 모드면 항상 로그인된 것처럼 취급
  const isAuthed = HAS_SUPABASE ? !!session : true;

  return (
    <AuthContext.Provider value={{ session, loading, isAuthed, hasSupabase: HAS_SUPABASE, signInWithEmail, signUpWithEmail, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
