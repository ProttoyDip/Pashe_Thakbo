/**
 * Typed client for the Pashe Thakbo agent API (contract: openapi.yaml + shared/api-types.ts).
 *
 * Privacy: request bodies are JSON strings or FormData, so fetch() always sends Content-Length
 * (the API answers 413 without it). Nothing here logs, stores or puts her words in a URL.
 */
import type { components } from "../../../shared/api-types";
import { API_HEADERS } from "./headers.ts";

export type S = components["schemas"];
export type Bi = S["Bi"];
export type Service = S["LegalService"];
export type Danger = S["StoryDanger"];
export type AbuseCode = S["Card"]["code"];

/** Same origin: app/api/* forwards to the API on the server side (lib/api/upstream.ts). */
export const API_URL = "";
/** The public (Vercel) page posts voice straight to the tunnel: Vercel's function body limit (4.5 MB) is below the
 * 10 MB voice cap. Empty everywhere else, so voice goes same-origin like every other call. */
const VOICE_ORIGIN = (process.env.NEXT_PUBLIC_VOICE_ORIGIN || "").replace(/\/+$/, "");

/** "offline" when the laptop or the tunnel behind the public page is down; components/layout/OfflineBanner listens. */
function status(s: "online" | "offline") {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("api:status", { detail: s }));
}


/** Any 4xx/5xx (or no connection): its message and the numbers to show with it. Never blank. */
export class ApiRefusal extends Error {
  status: number;
  text: Bi;
  services: Service[];
  code: string | null;
  // plain fields, not parameter properties: node --experimental-strip-types loads this file in the tests
  constructor(status: number, text: Bi, services: Service[], code: string | null = null) {
    super(`api ${status}`);
    this.status = status;
    this.text = text;
    this.services = services;
    this.code = code;
  }
}

const OFFLINE: Bi = {
  bn: "এই মুহূর্তে সেবাটির সাথে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন। জরুরি হলে নিচের নম্বরে ফোন করুন।",
  en: "We can't reach the service right now. Please try again in a moment. If it is urgent, call a number below.",
};
const GENERIC: Bi = {
  bn: "কিছু একটা ঠিকমতো হয়নি। আবার চেষ্টা করুন। জরুরি হলে নিচের নম্বরে ফোন করুন।",
  en: "Something went wrong. Please try again. If it is urgent, call a number below.",
};

async function refusal(res: Response): Promise<ApiRefusal> {
  try {
    const body = (await res.json()) as { detail?: unknown };
    const d = body.detail as Partial<S["ApiErrorDetail"]> | undefined;
    if (d && typeof d === "object" && !Array.isArray(d) && d.message) {
      return new ApiRefusal(res.status, d.message, d.services ?? [], d.code ?? null);
    }
  } catch {
    /* not JSON: fall through to the generic message */
  }
  return new ApiRefusal(res.status, GENERIC, []);
}

async function call(path: string, init: RequestInit): Promise<Response> {
  let res: Response;
  const base = VOICE_ORIGIN && path.startsWith("/api/voice/") ? VOICE_ORIGIN : API_URL;
  try {
    res = await fetch(`${base}${path}`, { ...init, headers: { ...API_HEADERS, ...init.headers }, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    status("offline");
    throw new ApiRefusal(0, OFFLINE, []);
  }
  if (res.status === 503 && res.headers.get("x-upstream") === "offline") {
    status("offline");
    throw new ApiRefusal(503, OFFLINE, []);
  }
  status("online");
  if (!res.ok) throw await refusal(res);
  return res;
}

export async function getJSON<T>(path: string): Promise<T> {
  return (await call(path, { method: "GET" })).json() as Promise<T>;
}

/** JSON string body: fetch sets Content-Length. Never a stream. */
export async function postJSON<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  return res.json() as Promise<T>;
}

export async function postForm<T>(path: string, form: FormData, signal?: AbortSignal): Promise<T> {
  return (await call(path, { method: "POST", body: form, signal })).json() as Promise<T>;
}

/** POST, then read the text/event-stream reply one `data:` event at a time. */
export async function postSSE<E>(path: string, body: unknown, onEvent: (e: E) => void, signal?: AbortSignal): Promise<void> {
  const res = await call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.body) throw new ApiRefusal(0, GENERIC, []);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let cut: number;
    while ((cut = buf.indexOf("\n\n")) >= 0) {
      const data = parseFrame(buf.slice(0, cut));
      buf = buf.slice(cut + 2);
      if (data !== null) onEvent(JSON.parse(data) as E);
    }
  }
}

/** The data of one SSE frame (several data: lines join with \n), or null for comments/keep-alives. */
export function parseFrame(frame: string): string | null {
  const lines = frame.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, ""));
  return lines.length ? lines.join("\n") : null;
}

/** The crisis payload of any response, if it has one. Checked FIRST, before anything else is rendered. */
export function dangerOf(x: unknown): Danger | null {
  const d = (x as { danger?: Danger | null } | null)?.danger;
  return d && Array.isArray(d.services) ? d : null;
}

let sessionPromise: Promise<string> | null = null;
let sessionId: string | null = null;
/** Server-issued session id, kept in memory for this tab only. */
export function getSession(): Promise<string> {
  if (sessionPromise) return sessionPromise;
  const p: Promise<string> = postJSON<S["SessionOut"]>("/api/session", {})
    .then((s) => {
      if (sessionPromise === p) sessionId = s.sessionId;
      return s.sessionId;
    })
    .catch((e) => {
      if (sessionPromise === p) sessionPromise = null;
      throw e;
    });
  sessionPromise = p;
  return p;
}
export function resetSession() {
  sessionPromise = null;
  sessionId = null;
}

/**
 * Forget this tab's session here and ask the server to forget it now (DELETE, 204 even if unknown).
 * The id (or the session POST still in flight) is read before the first await, so a caller may wipe everything
 * right after calling this. A pending POST is awaited and the id it returns is deleted: Delete wins that race.
 * True only when the server confirmed (or there never was a session). False when it could not be reached or the
 * session POST failed: a server copy then expires 30 minutes after the last turn.
 */
export async function endServerSession(keepalive = false): Promise<boolean> {
  const pending = sessionPromise;
  let sid = sessionId;
  resetSession();
  if (!sid && pending) {
    try {
      sid = await pending;
    } catch {
      return false;
    }
  }
  if (!sid) return true;
  try {
    await call(`/api/session/${encodeURIComponent(sid)}`, { method: "DELETE", keepalive });
    return true;
  } catch {
    return false;
  }
}
