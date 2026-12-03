import React, { useState } from "react";
import { router } from "expo-router";
import { List, Text, Divider } from "react-native-paper";
import { useMutation } from "@tanstack/react-query";
import { Screen, Title, Action } from "../../src/ui";
import { useSession } from "../../src/session";
import { t } from "../../src/strings";
export default function Settings() {
  const s = useSession(),
    [error, setError] = useState("");
  const logout = useMutation({
    mutationFn: async () => {
      await s.signOut();
    },
    onError: () => setError(t.networkError),
  });
  return (
    <Screen>
      <Title title={s.user?.name || t.appName} body={s.user?.email} />
      {!!s.notice && <Text accessibilityLiveRegion="polite">{s.notice}</Text>}
      {(
        [
          { title: t.language, path: "/language", icon: "translate" },
          { title: t.editProfile, path: "/profile", icon: "account-outline" },
          { title: t.changePassword, path: "/password", icon: "lock-outline" },
          { title: t.privacy, path: "/privacy", icon: "shield-outline" },
          { title: t.about, path: "/about", icon: "information-outline" },
        ] as const
      ).map((item) => (
        <List.Item
          key={item.path}
          title={item.title}
          titleNumberOfLines={3}
          style={{ minHeight: 56 }}
          onPress={() => router.push(item.path)}
          left={(props) => <List.Icon {...props} icon={item.icon} />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      ))}
      <Divider />
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
      <Action
        mode="outlined"
        loading={logout.isPending}
        onPress={() => logout.mutate()}
      >
        {t.logout}
      </Action>
      <Action mode="text" onPress={() => router.push("/delete-account")}>
        {t.deleteAccount}
      </Action>
    </Screen>
  );
}
