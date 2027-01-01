import type { SkinId } from "@zilla/game-core";
import { useSaved } from "./store";

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4100") + "/v1";

export interface Player { id: string; name: string; skin: SkinId; best: number; coins: number }
export interface Wars { teams: { skin: SkinId; points: number }[]; yesterday: SkinId | null; myPoints: number; resetsAt: string }
export interface Run { id: string; seed: number }
export interface Finished { score: number; coinsCollected: number; best: number; coins: number }

export class ApiError extends Error {
  /** status 0 means the server could not be reached */
  constructor(readonly status: number, message: string) { super(message); }
}

async function send<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000),
    });
  } catch { throw new ApiError(0, "You're offline"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message ?? "Something went wrong");
  return data as T;
}

let signingIn: Promise<string> | null = null;
function token(): Promise<string> {
  const saved = useSaved.getState().token;
  if (saved) return Promise.resolve(saved);
  // Shared, so several first requests create one player rather than several.
  signingIn ??= send<{ token: string }>("POST", "/auth/guest")
    .then(({ token }) => { useSaved.setState({ token }); return token; })
    .finally(() => { signingIn = null; });
  return signingIn;
}
async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const used = await token();
  try { return await send<T>(method, path, body, used); }
  catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) throw e;
    if (useSaved.getState().token === used) useSaved.setState({ token: null });
    return send<T>(method, path, body, await token());
  }
}

export const api = {
  me: () => call<Player>("GET", "/me"),
  update: (change: { name?: string; skin?: SkinId }) => call<Player>("PATCH", "/me", change),
  wars: () => call<Wars>("GET", "/wars/today"),
  startRun: () => call<Run>("POST", "/runs"),
  revive: (id: string) => call<{ coins: number }>("POST", `/runs/${id}/revive`),
  finish: (id: string, flaps: number[]) => call<Finished>("POST", `/runs/${id}/finish`, { flaps }),
};
