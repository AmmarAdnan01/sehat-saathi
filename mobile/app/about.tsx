import React, { useState } from "react";
import { View, Linking } from "react-native";
import { Text, Divider, Icon, useTheme } from "react-native-paper";
import Constants from "expo-constants";
import { Screen, Title, Action } from "../src/ui";
import { t } from "../src/strings";
const team = [
  ["Ammar Adnan", "aa12762@st.habib.edu.pk"],
  ["Ali", "as12753@st.habib.edu.pk"],
  ["Muhammad Fouzan Abid", "ma12901@st.habib.edu.pk"],
  ["Ayaan Abbas", "ma13116@st.habib.edu.pk"],
];
export default function About() {
  const theme = useTheme();
  const [error, setError] = useState("");
  return (
    <Screen>
      <View style={{ gap: 16, marginVertical: 12 }}>
        <Icon source="leaf" size={48} color={theme.colors.primary} />
        <Title title={t.appName} body={t.tagline} />
        <Text variant="titleLarge">Habib University</Text>
        <Text variant="titleMedium">Cell Biology and Public Health</Text>
        <Text>{t.instructor}: Miss Javeria Samad</Text>
        <Text>Group 1</Text>
      </View>
      <Divider />
      <Text variant="headlineSmall" accessibilityRole="header">
        {t.projectTeam}
      </Text>
      {team.map(([name, email]) => (
        <View key={email} style={{ gap: 2, marginVertical: 8 }}>
          <Text variant="titleLarge">{name}</Text>
          <Action
            mode="text"
            onPress={() =>
              void Linking.openURL(`mailto:${email}`).catch(() =>
                setError(t.openLinkError),
              )
            }
          >
            {email}
          </Action>
        </View>
      ))}
      <Divider />
      <Text variant="titleLarge">{t.researchTitle}</Text>
      <Text>{t.aboutBody}</Text>
      <Text>Sehat Saathi {Constants.expoConfig?.version || "1.2.0"}</Text>
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
    </Screen>
  );
}
