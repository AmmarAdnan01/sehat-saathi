import * as N from "expo-notifications";
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from "expo-notifications";
import { Platform } from "react-native";
import { Reminder } from "./health-types";
import {
  reminderPlan,
  reconcileSchedule,
  reminderScheduleKey,
} from "./reminder-plan";
import { t } from "./strings";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
const CHANNEL = "care-reminders";
export const SNOOZE_ACTION = "SNOOZE";
const CATEGORY = "CARE_REMINDER";
export async function configureNotifications() {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync(CHANNEL, {
      name: t.reminders,
      importance: AndroidImportance.HIGH,
      sound: "default",
      enableVibrate: true,
      vibrationPattern: [0, 250, 150, 250],
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
  await N.setNotificationCategoryAsync(CATEGORY, [
    {
      identifier: SNOOZE_ACTION,
      buttonTitle: t.snooze,
      options: { opensAppToForeground: true },
    },
  ]);
}
export async function notificationPermission(ask = false) {
  await configureNotifications();
  let permission = await N.getPermissionsAsync();
  if (!permission.granted && ask && permission.canAskAgain)
    permission = await N.requestPermissionsAsync();
  if (!permission.granted) return false;
  if (Platform.OS === "android") {
    const channel = await N.getNotificationChannelAsync(CHANNEL);
    return !!channel && channel.importance !== AndroidImportance.NONE;
  }
  return true;
}
async function clearScheduled() {
  await N.cancelAllScheduledNotificationsAsync();
  await N.dismissAllNotificationsAsync();
}
function content(owner: number, reminder?: Reminder) {
  return {
    title: t.notificationTitle,
    body: t.notificationBody,
    sound: "default",
    ...(reminder ? { categoryIdentifier: CATEGORY } : {}),
    data: {
      owner,
      reminderId: reminder?.id || "",
      scheduleKey: reminder ? reminderScheduleKey(reminder) : "test",
    },
  };
}
async function reconcile(owner: number, reminders: Reminder[]) {
  const allowed = await notificationPermission();
  const exact = await N.getExactAlarmPermissionsAsync();
  const desired: N.NotificationRequestInput[] = allowed
    ? reminderPlan(owner, reminders).map((item) => ({
        identifier: item.identifier,
        content: {
          ...content(owner, item.reminder),
          data: {
            ...content(owner, item.reminder).data,
            // Content / permission changes replace an alarm, ordinary foregrounding does not.
            scheduleKey:
              reminderScheduleKey(item.reminder) +
              t.notificationBody +
              String(exact.granted),
          },
        },
        trigger: item.at
          ? {
              type: N.SchedulableTriggerInputTypes.DATE,
              date: new Date(item.at),
              channelId: CHANNEL,
              delivery: "bestEffort",
            }
          : {
              type: N.SchedulableTriggerInputTypes.WEEKLY,
              weekday: item.weekday!,
              hour: Number(item.time!.slice(0, 2)),
              minute: Number(item.time!.slice(3)),
              channelId: CHANNEL,
              delivery:
                item.reminder.kind === "medication" && exact.granted
                  ? "alarmClock"
                  : "bestEffort",
            },
      }))
    : [];
  await reconcileSchedule(
    owner,
    reminders,
    desired as (N.NotificationRequestInput & { identifier: string })[],
    {
      list: N.getAllScheduledNotificationsAsync,
      cancel: N.cancelScheduledNotificationAsync,
      schedule: N.scheduleNotificationAsync,
    },
  );
  return allowed;
}
async function snooze(owner: number, reminder: Reminder) {
  if (!reminder.enabled || !(await notificationPermission()))
    throw new Error("Notifications disabled");
  await N.scheduleNotificationAsync({
    identifier: `${owner}.${reminder.id}.snooze`,
    content: content(owner, reminder),
    trigger: {
      type: N.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 600,
      channelId: CHANNEL,
    },
  });
}
export async function reminderDiagnostics(owner: number) {
  const allowed = await notificationPermission();
  const scheduled = await N.getAllScheduledNotificationsAsync();
  return {
    allowed,
    count: scheduled.filter((v) => v.content.data?.owner === owner).length,
  };
}
export async function sendTestNotification(owner: number) {
  if (!(await notificationPermission(true)))
    throw new Error("Notifications disabled");
  await N.scheduleNotificationAsync({
    identifier: `${owner}.test`,
    content: content(owner),
    trigger: {
      type: N.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      channelId: CHANNEL,
    },
  });
}
export {
  getExactAlarmPermissionsAsync,
  requestExactAlarmPermissionsAsync,
} from "expo-notifications";
let scheduling: Promise<unknown> = Promise.resolve();
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = scheduling.then(fn, fn);
  scheduling = next.catch(() => {});
  return next;
}
export const cancelReminders = () => enqueue(clearScheduled);
export const scheduleReminders = (owner: number, reminders: Reminder[]) =>
  enqueue(() => reconcile(owner, reminders));
export const snoozeReminder = (owner: number, reminder: Reminder) =>
  enqueue(() => snooze(owner, reminder));
