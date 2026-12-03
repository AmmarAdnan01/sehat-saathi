import React, { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Text, TextInput, Chip } from "react-native-paper";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Crypto from "expo-crypto";
import { Screen, Title, Action, ChoiceButtons } from "../src/ui";
import HealthGate from "../src/HealthGate";
import { useHealth } from "../src/health";
import { Reminder, validSchedule } from "../src/health-types";
import { validAppointment } from "../src/reminder-plan";
import { notificationPermission } from "../src/notifications";
import { t, getLocale } from "../src/strings";
function Form() {
  const h = useHealth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const old = h.reminders.find((r) => r.id === id);
  const [recordId] = useState(() => old?.id || Crypto.randomUUID());
  const [kind, setKind] = useState<Reminder["kind"]>(old?.kind || "medication");
  const [label, setLabel] = useState(old?.label || "");
  const [times, setTimes] = useState(old?.times || ["08:00"]);
  const [days, setDays] = useState(old?.days || [1, 2, 3, 4, 5, 6, 7]);
  const [at, setAt] = useState(
    () => new Date(old?.at || Date.now() + 86400000),
  );
  const [picker, setPicker] = useState<"date" | "time" | null>(null);
  const [timeIndex, setTimeIndex] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const missing = !!id && !old;
  async function save() {
    if (missing) return;
    if (
      kind === "appointment"
        ? !validAppointment(at.toISOString())
        : !validSchedule(times, days)
    ) {
      setError(kind === "appointment" ? t.appointmentError : t.scheduleError);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await notificationPermission(true);
      const r: Reminder = {
        id: recordId,
        kind,
        label: label.trim(),
        times: kind === "appointment" ? [] : times,
        days: kind === "appointment" ? [] : days,
        enabled: old?.enabled ?? true,
        ...(kind === "appointment" ? { at: at.toISOString() } : {}),
      };
      const scheduled = await h.saveReminders(
        h.reminders.some((v) => v.id === r.id)
          ? h.reminders.map((v) => (v.id === r.id ? r : v))
          : [...h.reminders, r],
      );
      if (!scheduled && r.enabled) {
        setError(t.scheduleFailed);
        return;
      }
      router.back();
    } catch {
      setError(t.scheduleFailed);
    } finally {
      setBusy(false);
    }
  }
  const selectedTime = new Date();
  selectedTime.setHours(
    Number(times[timeIndex]?.slice(0, 2) || 8),
    Number(times[timeIndex]?.slice(3) || 0),
    0,
    0,
  );
  return (
    <Screen>
      <Title
        title={old ? t.editReminder : t.addReminder}
        body={t.reminderBody}
      />
      {missing ? (
        <Text>{t.reminderMissing}</Text>
      ) : (
        <>
          <ChoiceButtons
            value={kind}
            onValueChange={(v) => setKind(v as Reminder["kind"])}
            buttons={[
              { value: "medication", label: t.medication },
              { value: "glucose", label: t.glucose },
              { value: "appointment", label: t.appointment },
            ]}
          />
          <TextInput
            mode="outlined"
            label={t.reminderLabel}
            value={label}
            onChangeText={setLabel}
            maxLength={80}
          />
          <Text>{t.privateReminder}</Text>
          {kind === "appointment" ? (
            <>
              <Text>{t.appointmentHint}</Text>
              <Action mode="outlined" onPress={() => setPicker("date")}>
                {at.toLocaleDateString(getLocale())}
              </Action>
              <Action mode="outlined" onPress={() => setPicker("time")}>
                {at.toLocaleTimeString(getLocale(), {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Action>
            </>
          ) : (
            <>
              <Text variant="titleMedium">{t.reminderTimes}</Text>
              {times.map((time, i) => (
                <View key={i} style={{ gap: 4 }}>
                  <Action
                    mode="outlined"
                    onPress={() => {
                      setTimeIndex(i);
                      setPicker("time");
                    }}
                  >
                    {time}
                  </Action>
                  {times.length > 1 && (
                    <Action
                      mode="text"
                      onPress={() => setTimes(times.filter((_, j) => j !== i))}
                    >
                      {t.removeTime}
                    </Action>
                  )}
                </View>
              ))}
              {times.length < 6 && (
                <Action
                  mode="text"
                  onPress={() => setTimes([...times, "12:00"])}
                >
                  {t.addTime}
                </Action>
              )}
              <Text>{t.weekdays}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <Chip
                    key={d}
                    style={{ minHeight: 48, justifyContent: "center" }}
                    selected={days.includes(d)}
                    onPress={() =>
                      setDays(
                        days.includes(d)
                          ? days.filter((v) => v !== d)
                          : [...days, d].sort(),
                      )
                    }
                  >
                    {new Date(2026, 10, d).toLocaleDateString(getLocale(), {
                      weekday: "short",
                    })}
                  </Chip>
                ))}
              </View>
            </>
          )}
          {picker && (
            <DateTimePicker
              value={kind === "appointment" ? at : selectedTime}
              mode={picker}
              is24Hour={true}
              minimumDate={
                kind === "appointment" && picker === "date"
                  ? new Date()
                  : undefined
              }
              onChange={(_, date) => {
                setPicker(null);
                if (!date) return;
                if (kind === "appointment") setAt(date);
                else
                  setTimes(
                    times.map((v, i) =>
                      i === timeIndex
                        ? `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`
                        : v,
                    ),
                  );
              }}
            />
          )}
          {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
          <Action disabled={busy} loading={busy} onPress={() => void save()}>
            {t.save}
          </Action>
        </>
      )}
      <Action mode="text" disabled={busy} onPress={() => router.back()}>
        {t.cancel}
      </Action>
    </Screen>
  );
}
export default function ReminderEditor() {
  return (
    <HealthGate>
      <Form />
    </HealthGate>
  );
}
