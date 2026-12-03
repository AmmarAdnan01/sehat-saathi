import { test } from "node:test";
import assert from "node:assert/strict";
import { Reminder } from "../src/health-types";
import {
  nextReminderAt,
  reminderScheduleKey,
  validAppointment,
  reminderPlan,
  reconcileSchedule,
  ScheduledItem,
} from "../src/reminder-plan";
const r: Reminder = {
  id: "one",
  kind: "medication",
  label: "",
  times: ["08:00"],
  days: [1],
  enabled: true,
};
function native(initial: ScheduledItem[] = []) {
  const saved = new Map(initial.map((x) => [x.identifier, x]));
  const actions: string[] = [];
  return {
    saved,
    actions,
    api: {
      list: async () => [...saved.values()],
      cancel: async (id: string) => {
        actions.push("cancel:" + id);
        saved.delete(id);
      },
      schedule: async (item: ScheduledItem) => {
        actions.push("schedule:" + item.identifier);
        saved.set(item.identifier, item);
      },
    },
  };
}
const item = (
  id: string,
  key: string,
  owner = 1,
  reminderId = "one",
): ScheduledItem => ({
  identifier: id,
  content: { data: { owner, reminderId, scheduleKey: key } },
});
test("Sunday uses native weekday 1 and same-minute alarms move to next week", () => {
  const sunday = new Date(2026, 11, 6, 7, 59);
  assert.equal(new Date(nextReminderAt(r, sunday)!).getDate(), 6);
  assert.equal(
    new Date(nextReminderAt(r, new Date(2026, 11, 6, 8, 0))!).getDate(),
    13,
  );
  assert.equal(nextReminderAt({ ...r, enabled: false }, sunday), null);
});
test("one-time appointments expire, have a single alarm and never repeat weekly", () => {
  const at = new Date(2026, 11, 7, 10).toISOString(),
    now = new Date(2026, 11, 6, 8);
  const a: Reminder = { ...r, kind: "appointment", at, times: [], days: [] };
  assert.equal(validAppointment(at, now.getTime()), true);
  assert.equal(validAppointment(at, Date.parse(at)), false);
  assert.equal(reminderPlan(1, [a], now).length, 1);
  assert.equal(reminderPlan(1, [a], now)[0].weekday, undefined);
  assert.equal(reminderPlan(1, [a], new Date(2026, 11, 8)).length, 0);
});
test("foreground reconciliation preserves existing schedules and snooze, schedules missing alarms", async () => {
  const a = item("1.one.1.08:00", "same"),
    s = item("1.one.snooze", reminderScheduleKey(r));
  const n = native([a, s]);
  await reconcileSchedule(1, [r], [a], n.api);
  assert.deepEqual(n.actions, []);
  const b = item("1.one.2.08:00", "same");
  await reconcileSchedule(1, [r], [a, b], n.api);
  assert.deepEqual(n.actions, ["schedule:1.one.2.08:00"]);
});
test("editing time cancels old alarm and stale snooze, keeps unrelated schedule", async () => {
  const unrelated = item("1.two.1.09:00", "keep", 1, "two");
  const n = native([
    item("1.one.1.08:00", "old"),
    item("1.one.snooze", reminderScheduleKey(r)),
    unrelated,
  ]);
  const edited = { ...r, times: ["09:00"] },
    a = item("1.one.1.09:00", "new");
  await reconcileSchedule(
    1,
    [edited, { ...r, id: "two" }],
    [a, unrelated],
    n.api,
  );
  assert.deepEqual(n.actions, [
    "cancel:1.one.1.08:00",
    "cancel:1.one.snooze",
    "schedule:1.one.1.09:00",
  ]);
});
test("pause/delete and account switch remove their alarms and snoozes", async () => {
  const n = native([
    item("1.one.1.08:00", "old"),
    item("1.one.snooze", reminderScheduleKey(r)),
    item("1.test", "test"),
  ]);
  await reconcileSchedule(1, [{ ...r, enabled: false }], [], n.api);
  assert.equal(n.saved.size, 1);
  await reconcileSchedule(2, [], [], n.api);
  assert.equal(n.saved.size, 0);
});
test("a rejected scheduling operation is surfaced without deleting unrelated alarms", async () => {
  const a = item("1.two.1.09:00", "keep", 1, "two"),
    n = native([a]);
  await assert.rejects(() =>
    reconcileSchedule(1, [r], [a, item("1.one.1.08:00", "new")], {
      ...n.api,
      schedule: async () => {
        throw Error("native failure");
      },
    }),
  );
  assert.equal(n.saved.has(a.identifier), true);
});
test("successful native calls with absent persistence are reported as failure", async () => {
  const n = native();
  await assert.rejects(() =>
    reconcileSchedule(1, [r], [item("1.one.1.08:00", "new")], {
      ...n.api,
      schedule: async () => {},
    }),
  );
});

test("notification schedule metadata never contains private labels", () => {
  assert.equal(
    reminderScheduleKey({ ...r, label: "PRIVATE DIAGNOSIS" }).includes(
      "PRIVATE",
    ),
    false,
  );
  assert.equal(
    reminderScheduleKey({ ...r, label: "new label" }),
    reminderScheduleKey(r),
  );
});
