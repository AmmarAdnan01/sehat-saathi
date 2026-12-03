import React, { useState } from "react";
import { Linking } from "react-native";
import { Text, Divider } from "react-native-paper";
import { Screen, Title, Action } from "../src/ui";
import { publishedArticles, resources } from "../src/content/catalogue";
import { useLocale } from "../src/locale";
import { t } from "../src/strings";
export default function Learn() {
  const locale = useLocale(),
    [error, setError] = useState("");
  const published = publishedArticles(locale);
  const open = (url: string) => {
    Linking.openURL(url).catch(() => setError(t.openLinkError));
  };
  return (
    <Screen>
      <Title title={t.learn} body={t.guidanceAttribution} />
      {locale !== "en" && <Text>{t.translationNotice}</Text>}
      {(["food", "education"] as const).map((category) => (
        <React.Fragment key={category}>
          <Text variant="headlineSmall">{t[category]}</Text>
          {!published.some((a) => a.category === category) && (
            <Text>{t.contentPending}</Text>
          )}
          {published
            .filter((a) => a.category === category)
            .map((a) => (
              <React.Fragment key={a.id}>
                <Text variant="titleLarge">{a.translations[locale].title}</Text>
                <Text>{a.translations[locale].body}</Text>
                <Text>
                  {a.publisher} · {t.sourceChecked}: {a.checkedAt}
                </Text>
                {a.sources.map((url) => (
                  <Action key={url} mode="text" onPress={() => open(url)}>
                    {t.sources + ": " + a.sourceTitle}
                  </Action>
                ))}
              </React.Fragment>
            ))}
          <Divider />
        </React.Fragment>
      ))}
      <Text variant="headlineSmall">{t.support}</Text>
      <Text>{t.external}</Text>
      {resources.map((r) => (
        <React.Fragment key={r.id}>
          <Text variant="titleLarge">{r.title[locale]}</Text>
          <Text>{r.provider}</Text>
          <Text>{r.description[locale]}</Text>
          <Text>
            {t.checked}: {r.checked}
          </Text>
          <Action mode="outlined" onPress={() => open(r.url)}>
            {r.title[locale]}
          </Action>
          <Divider />
        </React.Fragment>
      ))}
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
    </Screen>
  );
}
