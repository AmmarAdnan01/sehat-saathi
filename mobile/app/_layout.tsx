import React, { useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { Stack } from "expo-router";
import { ThemeProvider, DefaultTheme, DarkTheme } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PaperProvider, ActivityIndicator, Text } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider, useSession } from "../src/session";
import { accountStage } from "../src/api";
import { Action, Screen, Title, lightTheme, darkTheme } from "../src/ui";
import { useFonts } from "expo-font";
import { clearReports } from "../src/pdf";
import { HealthProvider } from "../src/health";
import { loadLocale, useLocale } from "../src/locale";
import { t } from "../src/strings";
export const unstable_settings = { anchor: "index" };
const client = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
function Routes() {
  const s = useSession();
  const locale = useLocale();
  const stage = accountStage(s.user);
  if (s.loading)
    return (
      <Screen top>
        <ActivityIndicator />
        <Text>{t.checking}</Text>
      </Screen>
    );
  if (s.startupError)
    return (
      <Screen top>
        <Title title={t.offlineTitle} body={t.networkError} />
        <Action onPress={() => s.reload().catch(() => {})}>{t.retry}</Action>
        <Action mode="text" onPress={() => s.signOut().catch(() => {})}>
          {t.logout}
        </Action>
      </Screen>
    );
  return (
    <Stack key={locale} screenOptions={{ headerBackTitle: t.back }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Protected guard={stage === "guest"}>
        <Stack.Screen name="login" options={{ title: t.login }} />
        <Stack.Screen name="register" options={{ title: t.createAccount }} />
        <Stack.Screen name="forgot-password" options={{ title: t.forgot }} />
      </Stack.Protected>
      <Stack.Protected guard={stage === "verify"}>
        <Stack.Screen
          name="verify"
          options={{ title: t.appName, headerBackVisible: false }}
        />
      </Stack.Protected>
      <Stack.Protected guard={stage === "onboarding"}>
        <Stack.Screen
          name="onboarding"
          options={{ title: t.appName, headerBackVisible: false }}
        />
      </Stack.Protected>
      <Stack.Protected guard={stage === "ready"}>
        <Stack.Screen name="(main)" options={{ headerShown: false }} />
        <Stack.Screen name="readings" options={{ title: t.readings }} />
        <Stack.Screen name="reading" options={{ title: t.addReading }} />
        <Stack.Screen name="reminders" options={{ title: t.reminders }} />
        <Stack.Screen name="reminder" options={{ title: t.reminders }} />
        <Stack.Screen name="learn" options={{ title: t.learn }} />
        <Stack.Screen name="report" options={{ title: t.preview }} />
        <Stack.Screen name="profile" options={{ title: t.editProfile }} />
        <Stack.Screen name="password" options={{ title: t.changePassword }} />
      </Stack.Protected>
      <Stack.Screen name="language" options={{ title: t.language }} />
      <Stack.Screen name="privacy" options={{ title: t.privacy }} />
      <Stack.Screen name="about" options={{ title: t.about }} />
      <Stack.Protected guard={!!s.user}>
        <Stack.Screen
          name="delete-account"
          options={{ title: t.deleteAccount }}
        />
      </Stack.Protected>
    </Stack>
  );
}
export default function Layout() {
  const dark = useColorScheme() === "dark";
  const [loaded, setLoaded] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    Naskh: require("../assets/fonts/NotoNaskhArabic.ttf"),
  });
  const locale = useLocale();
  useEffect(() => {
    clearReports();
    loadLocale().finally(() => setLoaded(true));
  }, []);
  if (!loaded || (!fontsLoaded && !fontError)) return null;
  const base = dark ? darkTheme : lightTheme;
  const theme = {
    ...base,
    fonts: Object.fromEntries(
      Object.entries(base.fonts).map(([key, font]) => [
        key,
        {
          ...font,
          ...(locale !== "en"
            ? {
                fontFamily: "Naskh",
                lineHeight: Math.max(
                  (font as { lineHeight?: number }).lineHeight || 24,
                  30,
                ),
              }
            : {}),
        },
      ]),
    ),
  } as typeof base;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <PaperProvider theme={theme}>
          <StatusBar style={dark ? "light" : "dark"} />
          <ThemeProvider
            value={{
              ...(dark ? DarkTheme : DefaultTheme),
              colors: {
                ...(dark ? DarkTheme : DefaultTheme).colors,
                primary: (dark ? darkTheme : lightTheme).colors.primary,
                background: (dark ? darkTheme : lightTheme).colors.background,
                card: (dark ? darkTheme : lightTheme).colors.surface,
                text: (dark ? darkTheme : lightTheme).colors.onSurface,
              },
            }}
          >
            <SessionProvider>
              <HealthProvider>
                <Routes />
              </HealthProvider>
            </SessionProvider>
          </ThemeProvider>
        </PaperProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
