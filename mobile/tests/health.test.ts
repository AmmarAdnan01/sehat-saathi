import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validReading,
  validSchedule,
  inUnit,
  dateRange,
  LocalReading,
  Reading,
} from "../src/health-types";
import { english, changeLocale, t } from "../src/strings";
import { translations } from "../src/translations";
import { publishedArticles, articles } from "../src/content/catalogue";
import { reportHtml } from "../src/report";
import { syncHealth } from "../src/health-sync";
import { ApiError } from "../src/api";
const row = (): LocalReading => ({
  uuid: "9e173a6d-08c6-4e5f-8981-a2439893842d",
  operation_id: "c5bc3580-08c6-4e5f-8981-a2439893842d",
  value: 100,
  unit: "mg/dL",
  measured_at: "2026-11-30T08:00:00.000Z",
  timezone_offset: 300,
  context: null,
  note: "private",
  revision: 0,
  deleted: false,
  dirty: true,
  generation: 1,
  conflict: null,
  error: false,
});
test("reading validation accepts unusual readings without clinical classification", () => {
  assert.equal(validReading("900", "2026-01-01"), true);
  assert.equal(validReading("۱۲۳٫۵", "2026-01-01"), true);
  for (const value of ["0", "-1", "NaN", "1e3", "1.0001", "1000000000"])
    assert.equal(validReading(value, "2026-01-01"), false);
  assert.equal(
    validReading("100", new Date(Date.now() + 86400000).toISOString()),
    false,
  );
  assert.equal(validReading("100", "invalid"), false);
});
test("unit conversion and date range use real records", () => {
  assert.equal(inUnit(row(), "mg/dL"), 100);
  assert.ok(
    Math.abs(inUnit({ ...row(), value: 18.0182 }, "mmol/L") - 1) < 1e-9,
  );
  assert.equal(
    dateRange([row(), { ...row(), deleted: true }], 7, Date.parse("2026-12-02"))
      .length,
    1,
  );
});
test("weekday schedules reject malformed, repeated and empty choices", () => {
  assert.equal(validSchedule(["08:00", "20:30"], [1, 3, 7]), true);
  assert.equal(validSchedule(["24:00"], [1]), false);
  assert.equal(validSchedule(["08:00", "08:00"], [1]), false);
  assert.equal(validSchedule(["08:00"], []), false);
});
test("every UI key has Urdu and Sindhi translations", () => {
  for (const key of Object.keys(english)) {
    assert.ok(translations[key]?.[0], `Urdu ${key}`);
    assert.ok(translations[key]?.[1], `Sindhi ${key}`);
  }
  changeLocale("sd");
  assert.equal(t.language, "ٻولي");
  changeLocale("en");
});
test("published guidance requires source attribution, matching version and available translation", () => {
  for (const locale of ["en", "ur", "sd"] as const)
    assert.equal(publishedArticles(locale).length, 3);
  const a = articles[0];
  a.publication.enabled = false;
  assert.equal(publishedArticles("en").length, 2);
  a.publication.enabled = true;
  a.publication.version = 1;
  assert.equal(publishedArticles("en").length, 2);
  a.publication.version = a.version;
  const original = a.sources;
  a.sources = [];
  assert.equal(publishedArticles("en").length, 2);
  a.sources = original;
});
test("PDF escapes content, excludes notes and flags pending readings", () => {
  const html = reportHtml(
    [{ ...row(), note: "SECRET", context: null }],
    "mg/dL",
    30,
    "font",
  );
  assert.ok(!html.includes("SECRET"));
  assert.ok(html.includes("Some readings have not synced"));
  assert.ok(html.includes("100 mg/dL"));
  assert.ok(html.includes("UTC+05:00"));
});
function memory(initial: LocalReading[]) {
  const rows = new Map(initial.map((r) => [r.uuid, r]));
  const settings = new Map<string, unknown>();
  return {
    rows,
    records: async () => [...rows.values()],
    putRecord: async (_owner: number, r: LocalReading) => {
      rows.set(r.uuid, r);
    },
    localRecord: (r: Reading): LocalReading => ({
      ...r,
      dirty: false,
      generation: 0,
      operation_id: "",
      conflict: null,
      error: false,
    }),
    setting: async <T>(_o: number, key: string, fallback: T) =>
      (settings.get(key) as T) ?? fallback,
    setSetting: async (_o: number, key: string, value: unknown) => {
      settings.set(key, value);
    },
    serial: <T>(fn: () => Promise<T>) => fn(),
  };
}
const changes = { records: [], cursor: "0", has_more: false };
test("successful create preserves a concurrent local edit for the next sync", async () => {
  const input = row(),
    store = memory([input]);
  const call = async <T>(path: string) => {
    if (path.includes("changes")) return changes as T;
    await store.putRecord(1, { ...input, value: 120, generation: 2 });
    return { record: { ...input, revision: 1 } } as T;
  };
  await syncHealth(1, call, () => true, store);
  const result = store.rows.get(input.uuid)!;
  assert.equal(result.value, 120);
  assert.equal(result.dirty, true);
  assert.equal(result.revision, 1);
});
test("retrying an unknown create never overwrites a different server version", async () => {
  const input = row(),
    store = memory([input]);
  await syncHealth(
    1,
    async <T>(path: string) =>
      (path.includes("changes")
        ? changes
        : { record: { ...input, value: 150, revision: 2 } }) as T,
    () => true,
    store,
  );
  const result = store.rows.get(input.uuid)!;
  assert.equal(result.value, 100);
  assert.equal(result.conflict?.value, 150);
});
test("offline deletion after an unknown create uses a separate idempotency key", async () => {
  const input = { ...row(), deleted: true },
    store = memory([input]);
  const operations: string[] = [];
  await syncHealth(
    1,
    async <T>(path: string, method?: string, body?: unknown) => {
      if (path.includes("changes")) return changes as T;
      const operation = (body as { operation_id: string }).operation_id;
      operations.push(operation);
      return {
        record: {
          ...input,
          revision: method === "POST" ? 1 : 2,
          deleted: method === "DELETE",
        },
      } as T;
    },
    () => true,
    store,
  );
  assert.notEqual(operations[0], operations[1]);
  assert.equal(store.rows.get(input.uuid)!.deleted, true);
  assert.equal(store.rows.get(input.uuid)!.dirty, false);
});
test("conflicts retain the draft; network failure does not lose pending data", async () => {
  const input = { ...row(), revision: 1 },
    store = memory([input]);
  await syncHealth(
    1,
    async <T>(path: string) => {
      if (path.includes("changes")) return changes as T;
      throw new ApiError(
        409,
        "Conflict",
        {},
        { record: { ...input, value: 130, revision: 2 } },
      );
    },
    () => true,
    store,
  );
  assert.equal(store.rows.get(input.uuid)!.value, 100);
  assert.equal(store.rows.get(input.uuid)!.conflict?.value, 130);
  const offline = memory([row()]);
  await assert.rejects(() =>
    syncHealth(
      1,
      async () => {
        throw new Error("offline");
      },
      () => true,
      offline,
    ),
  );
  assert.equal(offline.rows.get(input.uuid)!.dirty, true);
});
