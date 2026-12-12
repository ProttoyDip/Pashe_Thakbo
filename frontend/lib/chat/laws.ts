import { isPublishable, type Source, type VerificationStatus } from "../legal/types.ts";
import type { AbuseType, Bi, Context } from "./types";
import { API_HEADERS } from "../api/headers.ts";

/**
 * Laws that may apply to the confirmed sign types, from the gateway's POST /api/plan (library `laws` table:
 * act, section, summary, maximum penalty, source). Only sourced + dated rows are returned; anything else
 * stays hidden, like the rest of the legal library. Pure module — unit-tested in laws.test.ts.
 */
export type Law = {
  id: string;
  name: string;
  section?: string | null;
  summary: Bi;
  /** English only in the library today */
  maxPenalty?: string | null;
  status: VerificationStatus;
  source?: Source | null;
  checkedOn?: string | null;
  reviewedBy?: string | null;
};

/** UI sign type → library / classifier code. */
const apiCode: Record<AbuseType, string> = {
  sextortion: "sextortion",
  leaked: "leaked_image",
  deepfake: "deepfake",
  fake: "fake_profile",
  hacked: "hacked",
  stalking: "stalking",
  threats: "threats",
  doxxing: "doxxing",
};

const isText = (v: unknown) => typeof v === "string";
const optText = (v: unknown) => v == null || typeof v === "string";

/** The gateway is a trust boundary: a malformed row must never crash the chat or put a non-web link in front of a victim. */
function isRenderable(l: Law): boolean {
  if (!l || !isText(l.id) || !isText(l.name) || !optText(l.section) || !optText(l.maxPenalty)) return false;
  if (!l.summary || !isText(l.summary.bn) || !isText(l.summary.en) || !isText(l.checkedOn)) return false;
  const a = l.source?.authority;
  if (!isText(a) && !(a && isText(a.bn) && isText(a.en))) return false;
  try {
    return ["https:", "http:"].includes(new URL(String(l.source?.url)).protocol);
  } catch {
    return false;
  }
}

export async function fetchLaws(apiBase: string, types: AbuseType[], ctx: Context, timeoutMs = 6000, fetcher: typeof fetch = fetch): Promise<Law[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // allSettled: one bad type must not hide the laws found for the others
    const plans = await Promise.allSettled(
      types.map(async (t) => {
        const res = await fetcher(`${apiBase.replace(/\/$/, "")}/api/plan`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...API_HEADERS },
          // only the sign type and the two optional answers are sent — never the story
          body: JSON.stringify({ abuseCode: apiCode[t], who: ctx.who === "other" ? "other" : "self", age: ctx.age === "under18" ? "under18" : "adult" }),
          signal: ctrl.signal,
          cache: "no-store",
          credentials: "omit",
          referrerPolicy: "no-referrer",
        });
        if (!res.ok) return [];
        const data: unknown = await res.json();
        const laws = (data as { laws?: unknown })?.laws;
        return Array.isArray(laws) ? (laws as Law[]) : [];
      }),
    );
    const seen = new Set<string>();
    return plans.flatMap((p) => (p.status === "fulfilled" ? p.value : [])).filter((l) => isRenderable(l) && isPublishable(l) && !seen.has(l.id) && !!seen.add(l.id));
  } catch {
    return []; // the plan works without this card
  } finally {
    clearTimeout(timer);
  }
}
