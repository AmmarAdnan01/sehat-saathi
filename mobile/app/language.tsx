import React, { useState } from "react";
import { List, Text } from "react-native-paper";
import { Screen, Title } from "../src/ui";
import { selectLocale, useLocale } from "../src/locale";
import { t, Locale } from "../src/strings";
export default function Language() {
  const locale = useLocale();
  const [error, setError] = useState("");
  return (
    <Screen>
      <Title title={t.language} body={t.languageBody} />
      {(
        [
          ["en", "English"],
          ["ur", "اردو"],
          ["sd", "سنڌي"],
        ] as [Locale, string][]
      ).map(([id, label]) => (
        <List.Item
          key={id}
          title={label}
          accessibilityRole="radio"
          accessibilityState={{ checked: locale === id }}
          onPress={() => selectLocale(id).catch(() => setError(t.genericError))}
          right={(props) => (
            <List.Icon
              {...props}
              icon={locale === id ? "radiobox-marked" : "radiobox-blank"}
            />
          )}
        />
      ))}
      {!!error && <Text>{error}</Text>}
    </Screen>
  );
}
