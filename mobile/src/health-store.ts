import { File } from "expo-file-system";
import * as SQLite from "expo-sqlite";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { LocalReading, Reading, Reminder } from "./health-types";

let active: { owner: number; db: SQLite.SQLiteDatabase } | null = null;
let chain: Promise<unknown> = Promise.resolve();
export function serial<T>(fn: () => Promise<T>): Promise<T> {
  const next = chain.then(fn, fn);
  chain = next.catch(() => {});
  return next;
}
export async function openHealth(owner: number) {
  if (active?.owner === owner) return;
  await closeHealth();
  const slot = `sehat.health.key.${owner}`;
  let key = await SecureStore.getItemAsync(slot);
  if (!key) {
    key = Array.from(await Crypto.getRandomBytesAsync(32), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    await SecureStore.setItemAsync(slot, key);
  }
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error("Invalid storage key");
  const db = await SQLite.openDatabaseAsync(`health-${owner}.db`);
  try {
    await db.execAsync(`PRAGMA key = "x'${key}'"; PRAGMA journal_mode = WAL;`);
    const cipher = await db.getFirstAsync<{ cipher_version: string }>(
      "PRAGMA cipher_version",
    );
    if (!cipher?.cipher_version)
      throw new Error(
        "Encrypted database unavailable. Install the standalone build.",
      );
    await db.execAsync(
      "CREATE TABLE IF NOT EXISTS records (uuid TEXT PRIMARY KEY, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, body TEXT NOT NULL);",
    );
    active = { owner, db };
  } catch (e) {
    await db.closeAsync();
    throw e;
  }
}
function db(owner: number) {
  if (active?.owner !== owner) throw new Error("Health storage locked");
  return active.db;
}
export async function closeHealth() {
  const old = active;
  active = null;
  if (old) await old.db.closeAsync();
}
export async function wipeHealth(owner: number) {
  if (active?.owner === owner) await closeHealth();
  if (new File(SQLite.defaultDatabaseDirectory, `health-${owner}.db`).exists)
    await SQLite.deleteDatabaseAsync(`health-${owner}.db`);
  await SecureStore.deleteItemAsync(`sehat.health.key.${owner}`);
}
export async function records(owner: number): Promise<LocalReading[]> {
  const rows = await db(owner).getAllAsync<{ body: string }>(
    "SELECT body FROM records",
  );
  return rows.map((r) => JSON.parse(r.body));
}
export async function putRecord(owner: number, reading: LocalReading) {
  await db(owner).runAsync(
    "INSERT OR REPLACE INTO records (uuid,body) VALUES (?,?)",
    reading.uuid,
    JSON.stringify(reading),
  );
}
export async function removeRecord(owner: number, id: string) {
  await db(owner).runAsync("DELETE FROM records WHERE uuid=?", id);
}
export async function setting<T>(
  owner: number,
  key: string,
  fallback: T,
): Promise<T> {
  const row = await db(owner).getFirstAsync<{ body: string }>(
    "SELECT body FROM settings WHERE key=?",
    key,
  );
  return row ? JSON.parse(row.body) : fallback;
}
export async function setSetting(owner: number, key: string, value: unknown) {
  await db(owner).runAsync(
    "INSERT OR REPLACE INTO settings (key,body) VALUES (?,?)",
    key,
    JSON.stringify(value),
  );
}
export async function saveReading(
  owner: number,
  value: Omit<Reading, "revision" | "deleted">,
) {
  const current = (await records(owner)).find((r) => r.uuid === value.uuid);
  const row: LocalReading = {
    ...value,
    revision: current?.revision ?? 0,
    deleted: false,
    dirty: true,
    generation: (current?.generation ?? 0) + 1,
    operation_id: Crypto.randomUUID(),
    conflict: current?.conflict ?? null,
    error: false,
  };
  await putRecord(owner, row);
}
export async function deleteReading(owner: number, uuid: string) {
  const current = (await records(owner)).find((r) => r.uuid === uuid);
  if (!current) return;
  // Keep an unsynced tombstone: a create may already have reached the server.
  await putRecord(owner, {
    ...current,
    deleted: true,
    dirty: true,
    generation: current.generation + 1,
    operation_id: Crypto.randomUUID(),
    error: false,
  });
}
export function localRecord(r: Reading): LocalReading {
  return {
    ...r,
    dirty: false,
    generation: 0,
    operation_id: Crypto.randomUUID(),
    conflict: null,
    error: false,
  };
}
export async function reminders(owner: number): Promise<Reminder[]> {
  return setting(owner, "reminders", []);
}
