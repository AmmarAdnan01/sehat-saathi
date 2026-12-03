import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
import { Alert } from "react-native";
import { clearReports } from "./pdf";
import { cancelReminders } from "./notifications";
import * as healthStore from "./health-store";
import { syncHealth } from "./health-sync";
import * as SecureStore from "expo-secure-store";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, request, Session, User } from "./api";
import { t } from "./strings";
const CACHE = "sehatsaathi.cached-account.v1";
const KEY = "sehatsaathi.session.v1";
type Context = {
  user: User | null;
  loading: boolean;
  startupError: boolean;
  notice: string;
  setNotice: (s: string) => void;
  reload: () => Promise<User | null>;
  accept: (s: Session) => Promise<void>;
  call: <T>(path: string, method?: string, body?: unknown) => Promise<T>;
  end: (notice?: string, wipe?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
};
const SessionContext = createContext<Context>(null!);
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null),
    [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [startupError, setStartupError] = useState(false),
    [notice, setNotice] = useState("");
  const cache = useQueryClient();
  const generation = useRef(0);
  async function end(message = "", wipe = false) {
    clearReports();
    const owner = user?.id;
    await cancelReminders().catch(() => {});
    if (wipe && owner)
      await healthStore.serial(() => healthStore.wipeHealth(owner));
    else await healthStore.serial(() => healthStore.closeHealth());
    if (wipe) await SecureStore.deleteItemAsync(CACHE);
    generation.current += 1;
    await SecureStore.deleteItemAsync(KEY);
    setToken(null);
    setUser(null);
    setStartupError(false);
    setLoading(false);
    setNotice(message);
    cache.clear();
  }
  async function signOut() {
    const owner = user?.id;
    if (owner) {
      const pending = await healthStore
        .serial(() => healthStore.records(owner))
        .then((rs) => rs.some((r) => r.dirty))
        .catch(() => false);
      if (pending) {
        const decision = await new Promise<string>((resolve) =>
          Alert.alert(
            t.logout,
            t.unsyncedLogout,
            [
              {
                text: t.cancel,
                onPress: () => resolve("cancel"),
                style: "cancel",
              },
              { text: t.sync, onPress: () => resolve("sync") },
              {
                text: t.discard,
                style: "destructive",
                onPress: () => resolve("discard"),
              },
            ],
            { cancelable: false },
          ),
        );
        if (decision === "cancel") return;
        if (decision === "sync") {
          await syncHealth(owner, call, () => true, healthStore);
          return signOut();
        }
      }
    }
    const current = token || (await SecureStore.getItemAsync(KEY));
    await end("", true);
    await SecureStore.deleteItemAsync(CACHE);
    const revision = generation.current;
    if (!current) return;
    try {
      await request("logout", { method: "POST", token: current });
    } catch (e) {
      if (
        revision === generation.current &&
        !(e instanceof ApiError && e.status === 401)
      )
        setNotice(t.localSignout);
    }
  }
  async function call<T>(
    path: string,
    method = "GET",
    body?: unknown,
  ): Promise<T> {
    const revision = generation.current;
    try {
      return await request<T>(path, {
        method,
        body,
        token: token || undefined,
      });
    } catch (e) {
      if (
        revision === generation.current &&
        e instanceof ApiError &&
        e.status === 401
      )
        await end(t.sessionExpired);
      throw e;
    }
  }
  async function reload(): Promise<User | null> {
    const revision = generation.current;
    setStartupError(false);
    if (!user) setLoading(true);
    try {
      const stored = token || (await SecureStore.getItemAsync(KEY));
      if (!stored) {
        setLoading(false);
        return null;
      }
      const result = await request<{ user: User }>("me", { token: stored });
      const previous = JSON.parse(
        (await SecureStore.getItemAsync(CACHE)) || "null",
      );
      if (revision === generation.current)
        await SecureStore.setItemAsync(
          CACHE,
          JSON.stringify({
            token: stored,
            user: result.user,
            expiresAt:
              previous?.token === stored
                ? previous.expiresAt
                : Date.now() + 30 * 86400000,
          }),
        );
      if (revision !== generation.current) return null;
      setToken(stored);
      setUser(result.user);
      cache.setQueryData(["me"], result.user);
      setLoading(false);
      return result.user;
    } catch (e) {
      if (revision !== generation.current) return null;
      if (e instanceof ApiError && e.status === 401) {
        await end(t.sessionExpired);
        setLoading(false);
        return null;
      }
      if (!user) {
        const cached = JSON.parse(
          (await SecureStore.getItemAsync(CACHE)) || "null",
        );
        const stored = await SecureStore.getItemAsync(KEY);
        if (
          cached?.token === stored &&
          cached?.user?.email_verified_at &&
          cached.expiresAt > Date.now()
        ) {
          setToken(stored);
          setUser(cached.user);
          setStartupError(false);
        } else setStartupError(true);
      }
      setLoading(false);
      throw e;
    }
  }
  useEffect(() => {
    reload().catch(() => {});
  }, []);
  async function accept(session: Session) {
    const revision = ++generation.current;
    await SecureStore.setItemAsync(KEY, session.token);
    await SecureStore.setItemAsync(
      CACHE,
      JSON.stringify({ ...session, expiresAt: Date.now() + 30 * 86400000 }),
    );
    if (revision !== generation.current) return;
    cache.clear();
    setToken(session.token);
    setUser(session.user);
    setNotice("");
  }
  return (
    <SessionContext.Provider
      value={{
        user,
        loading,
        startupError,
        notice,
        setNotice,
        reload,
        accept,
        call,
        end,
        signOut,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}
export const useSession = () => useContext(SessionContext);
