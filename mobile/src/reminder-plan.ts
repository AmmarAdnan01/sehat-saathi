import { Reminder } from "./health-types";

// Scheduling metadata deliberately excludes the user's private personal label.
export function reminderScheduleKey(r: Reminder) {
  return JSON.stringify({
    kind: r.kind,
    times: r.times,
    days: r.days,
    enabled: r.enabled,
    at: r.at,
  });
}

export function nextReminderAt(r: Reminder, now = new Date()): number | null {
  if (!r.enabled) return null;
  if (r.kind === "appointment") {
    const at = Date.parse(r.at || "");
    return Number.isFinite(at) && at > now.getTime() ? at : null;
  }
  let next = Infinity;
  for (let offset = 0; offset <= 7; offset++) {
    for (const time of r.times) {
      const [hour, minute] = time.split(":").map(Number);
      const date = new Date(now);
      date.setDate(now.getDate() + offset);
      date.setHours(hour, minute, 0, 0);
      if (r.days.includes(date.getDay() + 1) && date.getTime() > now.getTime())
        next = Math.min(next, date.getTime());
    }
  }
  return Number.isFinite(next) ? next : null;
}

export function validAppointment(at: string, now = Date.now()) {
  return Number.isFinite(Date.parse(at)) && Date.parse(at) > now;
}

export function reminderPlan(
  owner: number,
  reminders: Reminder[],
  now = new Date(),
) {
  return reminders
    .filter((r) => nextReminderAt(r, now) !== null)
    .flatMap<{
      identifier: string;
      reminder: Reminder;
      at?: string;
      weekday?: number;
      time?: string;
    }>((r) => {
      if (r.kind === "appointment")
        return [
          {
            identifier: `${owner}.${r.id}.appointment`,
            reminder: r,
            at: r.at!,
            weekday: undefined,
            time: undefined,
          },
        ];
      return r.times.flatMap((time) =>
        r.days.map((weekday) => ({
          identifier: `${owner}.${r.id}.${weekday}.${time}`,
          reminder: r,
          weekday,
          time,
          at: undefined,
        })),
      );
    });
}

export type ScheduledItem = {
  identifier: string;
  content: { data?: Record<string, unknown> };
};
// Native scheduling is injectable so permission, edit, failure and account transitions
// can be exercised without mocking React Native's module loader.
export async function reconcileSchedule<T extends ScheduledItem>(
  owner: number,
  reminders: Reminder[],
  desired: T[],
  api: {
    list: () => Promise<ScheduledItem[]>;
    cancel: (id: string) => Promise<unknown>;
    schedule: (item: T) => Promise<unknown>;
  },
) {
  const existing = await api.list();
  const wanted = new Map(desired.map((r) => [r.identifier, r]));
  for (const item of existing) {
    const data = item.content.data;
    const retainSnooze =
      item.identifier.endsWith(".snooze") &&
      data?.owner === owner &&
      reminders.some(
        (r) =>
          r.id === data.reminderId &&
          r.enabled &&
          data.scheduleKey === reminderScheduleKey(r),
      );
    const retainTest =
      item.identifier === `${owner}.test` && data?.owner === owner;
    if (!wanted.has(item.identifier) && !retainSnooze && !retainTest)
      await api.cancel(item.identifier);
  }
  for (const item of desired) {
    const old = existing.find((v) => v.identifier === item.identifier);
    if (
      !old ||
      old.content.data?.scheduleKey !== item.content.data?.scheduleKey
    )
      await api.schedule(item);
  }
  const saved = await api.list();
  if (
    desired.some(
      (item) =>
        !saved.some(
          (v) =>
            v.identifier === item.identifier &&
            v.content.data?.scheduleKey === item.content.data?.scheduleKey,
        ),
    )
  )
    throw new Error("Scheduled reminder verification failed");
}
