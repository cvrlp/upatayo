import { WixMadeforDisplay_700Bold } from "@expo-google-fonts/wix-madefor-display/700Bold";
import { WixMadeforText_400Regular } from "@expo-google-fonts/wix-madefor-text/400Regular";
import { WixMadeforText_600SemiBold } from "@expo-google-fonts/wix-madefor-text/600SemiBold";
import { useFonts } from "expo-font";
import { Slot, SplashScreen } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AuthProvider } from "@/auth/auth-provider";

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
    <AuthProvider>
      <StatusBar style="dark" />
      <Slot />
    </AuthProvider>
  );
}
