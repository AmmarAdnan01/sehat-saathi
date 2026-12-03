import React, { useState } from "react";
import { View, Alert } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { TextInput, Text, Chip } from "react-native-paper";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Crypto from "expo-crypto";
import {
  ChoiceButtons as SegmentedButtons,
  Screen,
  Title,
  Action,
} from "../src/ui";
import { useHealth } from "../src/health";
import HealthGate from "../src/HealthGate";
import { Unit, validReading, normalizeNumber } from "../src/health-types";
import { t, getLocale } from "../src/strings";
function Form() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const h = useHealth();
  const old = h.rows.find((r) => r.uuid === id);
  const [value, setValue] = useState(old ? String(old.value) : ""),
    [unit, setUnit] = useState<Unit>(old?.unit || h.unit),
    [date, setDate] = useState(() => new Date(old?.measured_at || Date.now()));
  const [details, setDetails] = useState(!!old);
  const [context, setContext] = useState(old?.context || ""),
    [note, setNote] = useState(old?.note || ""),
    [mode, setMode] = useState<"date" | "time" | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function save() {
    if (
      !validReading(
        value,
        !old && !details ? new Date().toISOString() : date.toISOString(),
      )
    ) {
      setError(t.readingError);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await h.save({
        uuid: old?.uuid || Crypto.randomUUID(),
        value: Number(normalizeNumber(value)),
        unit,
        measured_at:
          !old && !details ? new Date().toISOString() : date.toISOString(),
        timezone_offset: -date.getTimezoneOffset(),
        context: context || null,
        note: note.trim() || null,
      });
      await h.preference("unit", unit);
      router.back();
    } catch {
      setError(t.genericError);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Title
        title={old ? t.editReading : t.addReading}
        body={!old ? t.quickEntryHint : undefined}
      />
      <TextInput
        label={t.value}
        mode="outlined"
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        style={{ writingDirection: "ltr" }}
      />
      <Text>{t.unit}</Text>
      <SegmentedButtons
        value={unit}
        onValueChange={(v) => setUnit(v as Unit)}
        buttons={[
          { value: "mg/dL", label: "mg/dL" },
          { value: "mmol/L", label: "mmol/L" },
        ]}
      />
      <Action mode="text" onPress={() => setDetails(!details)}>
        {details ? t.lessReadingDetails : t.moreReadingDetails}
      </Action>
      {details && (
        <>
          <Text>{t.measuredAt}</Text>
          <Action mode="outlined" onPress={() => setMode("date")}>
            {date.toLocaleDateString(getLocale())}
          </Action>
          <Action mode="outlined" onPress={() => setMode("time")}>
            {date.toLocaleTimeString(getLocale(), {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Action>
          {mode && (
            <DateTimePicker
              value={date}
              mode={mode}
              maximumDate={new Date()}
              onChange={(_, selected) => {
                setMode(null);
                if (selected) setDate(selected);
              }}
            />
          )}
          <Text>{t.context}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(
              [
                "",
                "fasting",
                "before_meal",
                "after_meal",
                "bedtime",
                "other",
              ] as const
            ).map((c) => (
              <Chip
                key={c}
                selected={context === c}
                onPress={() => setContext(c)}
              >
                {c ? t[c] : t.none}
              </Chip>
            ))}
          </View>
          <TextInput
            label={t.note}
            mode="outlined"
            value={note}
            onChangeText={setNote}
            maxLength={500}
            multiline
          />
        </>
      )}
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
      <Action
        loading={busy}
        onPress={() => {
          void save();
        }}
      >
        {t.save}
      </Action>
      {old && (
        <Action
          mode="text"
          onPress={() =>
            Alert.alert(t.deleteReading, t.deleteConfirm, [
              { text: t.cancel, style: "cancel" },
              {
                text: t.remove,
                style: "destructive",
                onPress: () => {
                  setBusy(true);
                  h.remove(old.uuid)
                    .then(() => router.back())
                    .catch(() => setError(t.genericError))
                    .finally(() => setBusy(false));
                },
              },
            ])
          }
        >
          {t.deleteReading}
        </Action>
      )}
    </Screen>
  );
}
export default function Reading() {
  return (
    <HealthGate>
      <Form />
    </HealthGate>
  );
}
