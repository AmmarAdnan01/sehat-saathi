import React, { useState } from "react";
import { Linking } from "react-native";
import { Text } from "react-native-paper";
import { Screen, Title, Action } from "../src/ui";
import { siteUrl } from "../src/api";
import { t } from "../src/strings";
export default function Privacy() {
  const [error, setError] = useState("");
  return (
    <Screen>
      <Title title={t.privacy} body={t.privacyBody} />
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
      <Action
        mode="outlined"
        onPress={() =>
          Linking.openURL(`${siteUrl}/privacy`).catch(() =>
            setError(t.openLinkError),
          )
        }
      >
        {t.privacyMore}
      </Action>
    </Screen>
  );
}
