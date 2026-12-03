import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from "react";
import { router } from "expo-router";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import * as Crypto from "expo-crypto";
import * as N from "expo-notifications";
import { useSession } from "./session";
import { LocalReading, Reading, Reminder, Unit } from "./health-types";
import * as store from "./health-store";
import { syncHealth } from "./health-sync";
import {
  scheduleReminders,
  snoozeReminder,
  SNOOZE_ACTION,
} from "./notifications";
import { useLocale } from "./locale";
import { t } from "./strings";
const Context = createContext<{
  ready: boolean;
  error: string;
  rows: LocalReading[];
  reminders: Reminder[];
  syncing: boolean;
  online: boolean;
  syncError: boolean;
  consent: boolean;
  tools: boolean;
  unit: Unit;
  lastSync: string;
  sync: () => Promise<void>;
  refresh: () => Promise<void>;
  save: (r: Omit<Reading, "revision" | "deleted">) => Promise<void>;
  remove: (id: string) => Promise<void>;
  resolve: (id: string, local: boolean) => Promise<void>;
  saveReminders: (rs: Reminder[]) => Promise<boolean>;
  preference: (key: string, value: unknown) => Promise<void>;
}>(null!);
export function HealthProvider({ children }: { children: React.ReactNode }) {
  const s = useSession(),
    locale = useLocale();
  const owner = s.user?.email_verified_at ? s.user.id : null;
  const [readyOwner, setReadyOwner] = useState<number | null>(null),
    [error, setError] = useState(""),
    [rows, setRows] = useState<LocalReading[]>([]),
    [reminders, setReminders] = useState<Reminder[]>([]);
  const [syncing, setSyncing] = useState(false),
    [syncError, setSyncError] = useState(false),
    [online, setOnline] = useState(true),
    [consent, setConsent] = useState(false),
    [tools, setTools] = useState(false),
    [unit, setUnit] = useState<Unit>("mg/dL"),
    [lastSync, setLastSync] = useState("");
  const ready = owner !== null && readyOwner === owner;
  const current = useRef(owner);
  useLayoutEffect(() => {
    current.current = owner;
  }, [owner]);
  const busy = useRef(false),
    epoch = useRef(0);
  const refresh = useCallback(async () => {
    if (!owner) return;
    const data = await store.serial(async () => ({
      rows: await store.records(owner),
      reminders: await store.reminders(owner),
      consent: await store.setting(owner, "consent", false),
      tools: await store.setting(owner, "tools", false),
      unit: await store.setting<Unit>(owner, "unit", "mg/dL"),
      last: await store.setting(owner, "lastSync", ""),
    }));
    if (current.current !== owner) return;
    setRows(data.rows);
    setReminders((current) =>
      JSON.stringify(current) === JSON.stringify(data.reminders)
        ? current
        : data.reminders,
    );
    setConsent(data.consent);
    setTools(data.tools);
    setUnit(data.unit);
    setLastSync(data.last);
  }, [owner]);
  async function sync() {
    if (!owner || !ready || !consent || busy.current) return;
    const stamp = epoch.current;
    busy.current = true;
    setSyncing(true);
    setSyncError(false);
    try {
      await syncHealth(
        owner,
        s.call,
        () => current.current === owner && epoch.current === stamp,
        store,
      );
      if (current.current === owner && epoch.current === stamp)
        await store.serial(() =>
          store.setSetting(owner, "lastSync", new Date().toISOString()),
        );
    } catch {
      if (current.current === owner) setSyncError(true);
    } finally {
      busy.current = false;
      setSyncing(false);
      if (current.current === owner && epoch.current === stamp)
        await refresh().catch(() => {});
    }
  }
  useEffect(() => {
    epoch.current += 1;
    // Clear account-scoped state before asynchronously opening another database.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReadyOwner(null);
    setRows([]);
    setReminders([]);
    setError("");
    setConsent(false);
    setTools(false);
    setLastSync("");
    if (!owner) return;
    let alive = true;
    store
      .serial(() => store.openHealth(owner))
      .then(() => refresh())
      .then(() => {
        if (alive) setReadyOwner(owner);
      })
      .catch(() => {
        if (alive) setError(t.storageError);
      });
    return () => {
      alive = false;
    };
  }, [owner, refresh]);
  const latest = useRef({ sync, refresh, reminders, ready });
  useLayoutEffect(() => {
    latest.current = { sync, refresh, reminders, ready };
  });
  useEffect(() => {
    if (ready) void latest.current.sync();
  }, [ready, consent]);

  useEffect(() => {
    const net = NetInfo.addEventListener((state) => {
      const connected =
        !!state.isConnected && state.isInternetReachable !== false;
      setOnline(connected);
      if (connected) void latest.current.sync();
    });
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void latest.current.sync();
        if (owner && latest.current.ready)
          void scheduleReminders(owner, latest.current.reminders).catch(
            () => {},
          );
      }
    });
    return () => {
      net();
      app.remove();
    };
  }, [owner]);
  useEffect(() => {
    if (ready && owner)
      void scheduleReminders(owner, reminders).catch(() => {});
  }, [ready, owner, locale, reminders]);
  const handledResponse = useRef("");
  useEffect(() => {
    if (!owner) return;
    const handle = (response: N.NotificationResponse) => {
      const data = response.notification.request.content.data;
      const key = `${owner}.${response.notification.request.identifier}.${response.notification.date}.${response.actionIdentifier}`;
      if (
        data?.owner === owner &&
        latest.current.ready &&
        handledResponse.current !== key
      ) {
        handledResponse.current = key;
        const reminder = latest.current.reminders.find(
          (r) => r.id === data.reminderId && r.enabled,
        );
        // Clear the response before handling so foregrounding cannot repeat a snooze.
        void N.clearLastNotificationResponseAsync();
        router.push("/reminders");
        if (response.actionIdentifier === SNOOZE_ACTION && reminder)
          void snoozeReminder(owner, reminder).catch(() => {});
      }
    };
    const subscription = N.addNotificationResponseReceivedListener(handle);
    if (ready)
      void N.getLastNotificationResponseAsync().then((r) => {
        if (r) handle(r);
      });
    return () => subscription.remove();
  }, [owner, ready]);
  async function preference(key: string, value: unknown) {
    if (!owner) return;
    await store.serial(() => store.setSetting(owner, key, value));
    await refresh();
  }
  return (
    <Context.Provider
      value={{
        ready,
        error,
        rows,
        reminders,
        syncing,
        syncError,
        online,
        consent,
        tools,
        unit,
        lastSync,
        sync,
        refresh,
        preference,
        save: async (r) => {
          if (!owner) return;
          await store.serial(() => store.saveReading(owner, r));
          await refresh();
          void sync();
        },
        remove: async (id) => {
          if (!owner) return;
          await store.serial(() => store.deleteReading(owner, id));
          await refresh();
          void sync();
        },
        resolve: async (id, local) => {
          if (!owner) return;
          await store.serial(async () => {
            const r = (await store.records(owner)).find((r) => r.uuid === id);
            if (!r?.conflict) return;
            if (!local)
              await store.putRecord(owner, store.localRecord(r.conflict));
            else if (r.conflict.deleted) {
              await store.putRecord(owner, store.localRecord(r.conflict));
              if (!r.deleted)
                await store.saveReading(owner, {
                  ...r,
                  uuid: Crypto.randomUUID(),
                });
            } else
              await store.putRecord(owner, {
                ...r,
                conflict: null,
                error: false,
                revision: r.conflict.revision,
                operation_id: Crypto.randomUUID(),
                generation: r.generation + 1,
              });
          });
          await refresh();
          void sync();
        },
        saveReminders: async (rs) => {
          if (!owner) return false;
          await store.serial(() => store.setSetting(owner, "reminders", rs));
          await refresh();
          return scheduleReminders(owner, rs);
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useHealth = () => useContext(Context);
