import React, { useState } from "react";
import { router } from "expo-router";
import { Text, Divider } from "react-native-paper";
import { Screen, Title, Action } from "../../src/ui";
import { useSession } from "../../src/session";
import { useHealth } from "../../src/health";
import { t } from "../../src/strings";
export default function Home() {
  const s = useSession(),
    h = useHealth();
  const [error, setError] = useState("");
  const care = s.user?.goal === "management" || h.tools;
  return (
    <Screen>
      <Text variant="titleMedium">{t.hello}</Text>
      <Title title={s.user?.name || t.appName} body={t.homeBody} />
      {!h.online && <Text>{t.offline}</Text>}
      {!!h.error && <Text>{h.error}</Text>}
      {care ? (
        <>
          <Action onPress={() => router.push("/reading")}>
            {t.addReading}
          </Action>
          <Action mode="outlined" onPress={() => router.push("/readings")}>
            {t.readings}
          </Action>
          <Action mode="outlined" onPress={() => router.push("/reminders")}>
            {t.reminders}
          </Action>
          <Text>{t.homeNote}</Text>
        </>
      ) : (
        <>
          <Text>{t.careToolsBody}</Text>
          <Action
            mode="outlined"
            disabled={!h.ready}
            onPress={() => {
              void h
                .preference("tools", true)
                .catch(() => setError(t.genericError));
            }}
          >
            {t.careTools}
          </Action>
        </>
      )}
      <Divider />
      <Action mode="outlined" onPress={() => router.push("/learn")}>
        {t.learn}
      </Action>
      {!!error && <Text>{error}</Text>}
    </Screen>
  );
}
