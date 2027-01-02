import "@/global.css";
import { WixMadeforDisplay_700Bold } from "@expo-google-fonts/wix-madefor-display/700Bold";
import { WixMadeforText_400Regular } from "@expo-google-fonts/wix-madefor-text/400Regular";
import { WixMadeforText_600SemiBold } from "@expo-google-fonts/wix-madefor-text/600SemiBold";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaListener } from "react-native-safe-area-context";
import { Uniwind } from "uniwind";
import { AuthProvider } from "@/auth/auth-provider";
import { Messages } from "@/components/messages";
import { queryClient } from "@/query-client";
import { SearchProvider } from "@/search/search-provider";

export const unstable_settings = { anchor: "(tabs)" };

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, failed] = useFonts({
    WixMadeforDisplay_700Bold,
    WixMadeforText_400Regular,
    WixMadeforText_600SemiBold,
  });
  const ready = loaded || failed !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SearchProvider>
            <StatusBar style="dark" />
            <Screens />
            <Messages />
          </SearchProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaListener>
  );
}

function Screens() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="places" options={{ presentation: "modal" }} />
      <Stack.Screen
        name="filters"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: "fitToContents",
          sheetCornerRadius: 28,
        }}
      />
      <Stack.Screen
        name="homes/[id]/photos"
        options={{ presentation: "modal" }}
      />
    </Stack>
  );
}
