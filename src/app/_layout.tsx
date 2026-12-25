import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Provider } from "react-redux";
import { Failure, Loading, Screen } from "@/components/ui";
import { store, restoreSession, useAppSelector } from "@/store";

function RootNavigator() {
  const { phase, business, message } = useAppSelector((state) => state.session);
  useEffect(() => { void restoreSession(); }, []);
  if (phase === "loading") return <Screen centered><Loading label="Opening PostPilot…" /></Screen>;
  if (phase === "error") return <Screen centered><Failure message={message || "Unable to open your session."} retry={() => void restoreSession()} /></Screen>;

  return <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
    <Stack.Protected guard={phase === "guest"}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
    </Stack.Protected>
    <Stack.Protected guard={phase === "ready" && !business}>
      <Stack.Screen name="(onboarding)" />
    </Stack.Protected>
    <Stack.Protected guard={phase === "ready" && !!business}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(workspace)" />
    </Stack.Protected>
  </Stack>;
}

export default function RootLayout() {
  return <Provider store={store}><StatusBar style="dark" /><RootNavigator /></Provider>;
}
