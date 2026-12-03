import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Text, Divider } from "react-native-paper";
import {
  ChoiceButtons as SegmentedButtons,
  Screen,
  Title,
  Action,
} from "../src/ui";
import { useHealth } from "../src/health";
import HealthGate from "../src/HealthGate";
import GlucoseChart from "../src/GlucoseChart";
import { dateRange, Reading } from "../src/health-types";
import { t, getLocale } from "../src/strings";
function Records() {
  const h = useHealth();
  const [days, setDays] = useState("30"),
    [error, setError] = useState("");
  const [all, setAll] = useState(false);
  const selected = dateRange(h.rows, Number(days));
  const history = all
    ? h.rows
        .filter((r) => !r.deleted)
        .sort((a, b) => Date.parse(a.measured_at) - Date.parse(b.measured_at))
    : selected;
  const conflicts = h.rows.filter((r) => r.conflict);
  function label(r: Reading) {
    return r.deleted
      ? t.deletedReading
      : `${r.value} ${r.unit} · ${new Date(r.measured_at).toLocaleString(getLocale())}${r.context ? ` · ${t[r.context as "fasting"]}` : ""}${r.note ? ` · ${r.note}` : ""}`;
  }
  return (
    <Screen>
      <Title title={t.readings} />
      {!h.online && <Text>{t.offline}</Text>}
      {h.syncError && (
        <Text accessibilityLiveRegion="polite">{t.syncFailed}</Text>
      )}
      {!!h.lastSync && (
        <Text>
          {t.lastSync}: {new Date(h.lastSync).toLocaleString(getLocale())}
        </Text>
      )}
      <Action
        loading={h.syncing}
        mode="outlined"
        onPress={() => {
          void h.sync();
        }}
      >
        {t.sync}
      </Action>
      <Action onPress={() => router.push("/reading")}>{t.addReading}</Action>
      {conflicts.map((r) => (
        <View key={r.uuid} style={{ gap: 12, paddingVertical: 16 }}>
          <Text>{t.conflict}</Text>
          <Text>
            {t.localVersion}: {label(r)}
          </Text>
          <Text>
            {t.serverVersion}: {label(r.conflict!)}
          </Text>
          <Action
            mode="outlined"
            onPress={() => {
              void h
                .resolve(r.uuid, true)
                .catch(() => setError(t.genericError));
            }}
          >
            {r.conflict!.deleted && !r.deleted ? t.keepDeleted : t.keepLocal}
          </Action>
          <Action
            mode="text"
            onPress={() => {
              void h
                .resolve(r.uuid, false)
                .catch(() => setError(t.genericError));
            }}
          >
            {t.useSaved}
          </Action>
          <Divider />
        </View>
      ))}
      <Text>{t.range}</Text>
      <SegmentedButtons
        value={days}
        onValueChange={setDays}
        buttons={[
          { value: "7", label: t.days7 },
          { value: "30", label: t.days30 },
          { value: "90", label: t.days90 },
        ]}
      />
      <GlucoseChart rows={selected} unit={h.unit} />
      {!!selected.length && (
        <Action
          mode="outlined"
          onPress={() => router.push({ pathname: "/report", params: { days } })}
        >
          {t.sharePdf}
        </Action>
      )}
      <Action mode="text" onPress={() => setAll(!all)}>
        {all ? t.recentOnly : t.allReadings}
      </Action>
      {[...history].reverse().map((r) => (
        <View key={r.uuid} style={{ paddingVertical: 16, gap: 8 }}>
          <Text variant="titleLarge">
            {r.value} {r.unit}
          </Text>
          <Text>{new Date(r.measured_at).toLocaleString(getLocale())}</Text>
          {r.context && <Text>{t[r.context as "fasting"]}</Text>}
          {r.note && <Text>{r.note}</Text>}
          <Text>
            {r.dirty ? t.pending : t.synced}
            {r.error ? ` · ${t.syncFailed}` : ""}
          </Text>
          <Action
            mode="text"
            onPress={() =>
              router.push({ pathname: "/reading", params: { id: r.uuid } })
            }
          >
            {t.edit}
          </Action>
          <Divider />
        </View>
      ))}
      {!!error && <Text>{error}</Text>}
    </Screen>
  );
}
export default function Readings() {
  return (
    <HealthGate>
      <Records />
    </HealthGate>
  );
}
