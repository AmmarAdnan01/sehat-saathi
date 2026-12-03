import React from "react";
import { View } from "react-native";
import { router, Redirect } from "expo-router";
import { accountStage } from "../src/api";
import { Text, Icon, useTheme } from "react-native-paper";
import { Screen, Title, Action } from "../src/ui";
import { t } from "../src/strings";
import { useSession } from "../src/session";
export default function Welcome() {
  const theme = useTheme(),
    s = useSession();
  const stage = accountStage(s.user);
  if (stage !== "guest")
    return (
      <Redirect
        href={
          stage === "verify"
            ? "/verify"
            : stage === "onboarding"
              ? "/onboarding"
              : "/(main)/home"
        }
      />
    );
  return (
    <Screen top>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          gap: 28,
          paddingVertical: 48,
        }}
      >
        <Icon source="leaf" size={56} color={theme.colors.primary} />
        <Text variant="titleLarge">{t.appName}</Text>
        <Title title={t.welcomeTitle} body={t.welcomeBody} />
        {!!s.notice && <Text accessibilityLiveRegion="polite">{s.notice}</Text>}
      </View>
      <Action mode="outlined" onPress={() => router.push("/language")}>
        {t.language}
      </Action>
      <Action onPress={() => router.push("/register")}>
        {t.createAccount}
      </Action>
      <Action mode="outlined" onPress={() => router.push("/login")}>
        {t.login}
      </Action>
      <Action mode="text" onPress={() => router.push("/privacy")}>
        {t.privacy}
      </Action>
    </Screen>
  );
}
