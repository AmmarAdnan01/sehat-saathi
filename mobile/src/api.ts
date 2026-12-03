export type Goal = "management" | "prevention";
export type User = {
  id: number;
  email: string;
  name: string;
  goal: Goal | null;
  email_verified_at: string | null;
  onboarding_completed_at: string | null;
};
export type Session = { token: string; user: User };
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: Record<string, string[]> = {},
    public data: unknown = {},
  ) {
    super(message);
  }
}
export const apiUrl = (
  process.env.EXPO_PUBLIC_API_URL ||
  "https://sehatsaathi-api.ammaradnan.com/api/v1"
).replace(/\/$/, "");
export const siteUrl = apiUrl.replace(/\/api\/v1$/, "");
export async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
): Promise<T> {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 15000);
  try {
    const response = await fetch(`${apiUrl}/${path}`, {
      method: options.method || "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
      signal: abort.signal,
    });
    if (response.status === 204) return undefined as T;
    const data = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new ApiError(
        response.status,
        data.message || `Request failed (${response.status}).`,
        data.errors || {},
        data,
      );
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}
export function accountStage(
  user: User | null,
): "guest" | "verify" | "onboarding" | "ready" {
  if (!user) return "guest";
  if (!user.email_verified_at) return "verify";
  if (!user.onboarding_completed_at) return "onboarding";
  return "ready";
}
