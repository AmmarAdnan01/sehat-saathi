import { router } from "expo-router";
import React, { useState } from "react";
import { Text } from "react-native-paper";
import { useMutation } from "@tanstack/react-query";
import { Screen, Title, Action } from "../src/ui";
import { useSession } from "../src/session";
import { t } from "../src/strings";
export default function Verify() {
  const s = useSession(),
    [message, setMessage] = useState("");
  const check = useMutation({
    mutationFn: async () => {
      const user = await s.reload();
      if (user && !user.email_verified_at) setMessage(t.notVerified);
    },
    onError: () => setMessage(t.networkError),
  });
  const resend = useMutation({
    mutationFn: async () => {
      await s.call("email/verification-notification", "POST");
      setMessage(t.verificationSent);
    },
    onError: () => setMessage(t.genericError),
  });
  const logout = useMutation({
    mutationFn: async () => {
      await s.signOut();
    },
    onError: () => setMessage(t.networkError),
  });
  return (
    <Screen>
      <Title title={t.verifyTitle} body={t.verifyBody} />
      <Text variant="titleMedium">{s.user?.email}</Text>
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      <Action loading={check.isPending} onPress={() => check.mutate()}>
        {t.verified}
      </Action>
      <Action
        mode="outlined"
        loading={resend.isPending}
        onPress={() => resend.mutate()}
      >
        {t.resend}
      </Action>
      <Action
        mode="text"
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
