import React, { useCallback, useState } from "react";
import { View, Linking, Alert, AppState } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Text, Divider } from "react-native-paper";
import { Screen, Title, Action } from "../src/ui";
import { useSession } from "../src/session";
import { useHealth } from "../src/health";
import HealthGate from "../src/HealthGate";
import { Reminder } from "../src/health-types";
import { nextReminderAt } from "../src/reminder-plan";
import {
  notificationPermission,
  snoozeReminder,
  reminderDiagnostics,
  sendTestNotification,
  scheduleReminders,
  getExactAlarmPermissionsAsync,
  requestExactAlarmPermissionsAsync,
} from "../src/notifications";
import { t, getLocale } from "../src/strings";
function Form() {
  const h = useHealth(),
    s = useSession();
  const [allowed, setAllowed] = useState(false),
    [exact, setExact] = useState(false),
    [count, setCount] = useState(0);
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [snoozedId, setSnoozedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const userId = s.user?.id;
  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const state = await reminderDiagnostics(userId);
      setAllowed(state.allowed);
      setCount(state.count);
      setExact((await getExactAlarmPermissionsAsync()).granted);
      setChecked(true);
    } catch {
      setError(t.scheduleFailed);
    }
  }, [userId]);
  useFocusEffect(
    useCallback(() => {
      setSnoozedId(null);
      void refresh();
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") void refresh();
      });
      return () => sub.remove();
    }, [refresh]),
  );
  async function commit(rs: Reminder[]) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const ok = await h.saveReminders(rs);
      if (!ok && rs.some((r) => r.enabled)) setError(t.permissionDenied);
      else setMessage(t.reminderSaved);
      await refresh();
    } catch {
      setError(t.scheduleFailed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Title title={t.reminders} body={t.reminderBody} />
      <Action onPress={() => router.push("/reminder")}>{t.addReminder}</Action>
      <Text variant="titleMedium">{t.permissions}</Text>
      <Text>
        {checked
          ? allowed
            ? t.reminderStatus
            : t.permissionDenied
          : t.checking}
      </Text>
      {checked && (
        <Text>
          {t.scheduledCount}: {count}
        </Text>
      )}
      {!allowed && (
        <Action
          mode="outlined"
          disabled={busy}
          onPress={async () => {
            try {
              setAllowed(await notificationPermission(true));
              await refresh();
            } catch {
              setError(t.scheduleFailed);
            }
          }}
        >
          {t.allowNotifications}
        </Action>
      )}
      <Action
        mode="text"
        onPress={() =>
          void Linking.openSettings().catch(() => setError(t.openLinkError))
        }
      >
        {t.openSettings}
      </Action>
      {!exact && (
        <>
          <Text>{t.exactAlarmHint}</Text>
          <Action
            mode="outlined"
            onPress={() => {
              void requestExactAlarmPermissionsAsync()
                .then(async () => {
                  if (s.user) await scheduleReminders(s.user.id, h.reminders);
                  await refresh();
                })
                .catch(() => setError(t.scheduleFailed));
            }}
          >
            {t.exactAlarms}
          </Action>
        </>
      )}
      <Action
        mode="outlined"
        disabled={busy}
        onPress={async () => {
          if (!s.user) return;
          setBusy(true);
          setError("");
          setMessage("");
          try {
            await sendTestNotification(s.user.id);
            setMessage(t.testNotificationSent);
            await refresh();
          } catch {
            setError(t.permissionDenied);
          } finally {
            setBusy(false);
          }
        }}
      >
        {t.testNotification}
      </Action>
      <Action
        mode="text"
        disabled={busy}
        onPress={() => void commit(h.reminders)}
      >
        {t.retrySchedules}
      </Action>
      {!!error && <Text accessibilityLiveRegion="polite">{error}</Text>}
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      <Divider />
      {h.reminders.length === 0 && <Text>{t.emptyReminders}</Text>}
      {h.reminders.map((r) => {
        const next = nextReminderAt(r);
        return (
          <View key={r.id} style={{ gap: 8, paddingVertical: 16 }}>
            <Text variant="titleLarge">{r.label || t[r.kind]}</Text>
            {!!r.label && <Text>{t[r.kind]}</Text>}
            <Text>
              {r.kind === "appointment"
                ? new Date(r.at!).toLocaleString(getLocale())
                : r.times.join(", ")}
            </Text>
            {r.kind !== "appointment" && (
              <Text>
                {r.days
                  .map((d) =>
                    new Date(2026, 10, d).toLocaleDateString(getLocale(), {
                      weekday: "short",
                    }),
                  )
                  .join(", ")}
              </Text>
            )}
            <Text>
              {!r.enabled
                ? t.paused
                : next
                  ? `${t.nextReminder}: ${new Date(next).toLocaleString(getLocale())}`
                  : t.appointmentPassed}
            </Text>
            <Action
              mode="outlined"
              disabled={busy}
              onPress={() =>
                router.push({ pathname: "/reminder", params: { id: r.id } })
              }
            >
              {t.editReminder}
            </Action>
            <Action
              mode="text"
              disabled={busy}
              onPress={() =>
                void commit(
                  h.reminders.map((v) =>
                    v.id === r.id ? { ...v, enabled: !v.enabled } : v,
                  ),
                )
              }
            >
              {r.enabled ? t.pause : t.enable}
            </Action>
            {r.enabled && (
              <Action
                mode="text"
                disabled={busy}
                onPress={async () => {
                  if (!s.user) return;
                  try {
                    await snoozeReminder(s.user.id, r);
                    setSnoozedId(r.id);
                    await refresh();
                  } catch {
                    Alert.alert(t.reminders, t.scheduleFailed);
                  }
                }}
              >
                {t.snooze}
              </Action>
            )}
            {r.enabled && snoozedId === r.id && (
              <Text accessibilityLiveRegion="polite">{t.snoozed}</Text>
            )}
            <Action
              mode="text"
              disabled={busy}
              onPress={() =>
                Alert.alert(t.remove, r.label || t[r.kind], [
                  { text: t.cancel, style: "cancel" },
                  {
                    text: t.remove,
                    style: "destructive",
                    onPress: () =>
                      void commit(h.reminders.filter((v) => v.id !== r.id)),
                  },
                ])
              }
            >
              {t.remove}
            </Action>
            <Divider />
          </View>
        );
      })}
      <Text>{t.deliveryHelp}</Text>
    </Screen>
  );
}
export default function Reminders() {
  return (
    <HealthGate>
      <Form />
    </HealthGate>
  );
}
