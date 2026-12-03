import React from "react";
import { ActivityIndicator, Text } from "react-native-paper";
import { useHealth } from "./health";
import { Screen, Title, Action } from "./ui";
import { t } from "./strings";
export default function HealthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const h = useHealth();
  if (h.error)
    return (
      <Screen>
        <Title title={t.offlineTitle} body={h.error} />
      </Screen>
    );
  if (!h.ready)
    return (
      <Screen>
        <ActivityIndicator />
        <Text>{t.checking}</Text>
      </Screen>
    );
  if (!h.consent)
    return (
      <Screen>
        <Title title={t.privacy} body={t.consentHealth} />
        <Action
          onPress={() => {
            void h.preference("consent", true);
          }}
        >
          {t.agreeHealth}
        </Action>
      </Screen>
    );
  return <>{children}</>;
}
