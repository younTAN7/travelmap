// 앱 진입점 — 인증 분기 + 하단 4탭 [지도 / 둘러보기 / 추천 / 설정]
import "react-native-gesture-handler";
import React from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import MapScreen from "./src/screens/MapScreen";
import ExploreScreen from "./src/screens/ExploreScreen";
import RecoScreen from "./src/screens/RecoScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import AuthScreen from "./src/screens/AuthScreen";
import { T } from "./src/lib/theme";

const Tab = createBottomTabNavigator();

function TabIcon({ label, focused }) {
  return <Text style={{ fontSize: 19, opacity: focused ? 1 : 0.4 }}>{label}</Text>;
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: T.ink,
        tabBarInactiveTintColor: T.sub,
        tabBarStyle: { backgroundColor: "#fff", borderTopColor: "#F3E6DD", height: 86, paddingTop: 6, paddingBottom: 10 },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: "700" },
      }}
    >
      <Tab.Screen name="Map" component={MapScreen} options={{ title: "지도", tabBarIcon: ({ focused }) => <TabIcon label="🗺️" focused={focused} /> }} />
      <Tab.Screen name="Explore" component={ExploreScreen} options={{ title: "둘러보기", tabBarIcon: ({ focused }) => <TabIcon label="🔥" focused={focused} /> }} />
      <Tab.Screen name="Reco" component={RecoScreen} options={{ title: "추천", tabBarIcon: ({ focused }) => <TabIcon label="🎲" focused={focused} /> }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: "설정", tabBarIcon: ({ focused }) => <TabIcon label="⚙️" focused={focused} /> }} />
    </Tab.Navigator>
  );
}

function Gate() {
  const { loading, isAuthed } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: T.cream }}>
        <ActivityIndicator color={T.accent} size="large" />
      </View>
    );
  }
  return isAuthed ? <MainTabs /> : <AuthScreen />;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <AuthProvider>
          <NavigationContainer>
            <Gate />
          </NavigationContainer>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
