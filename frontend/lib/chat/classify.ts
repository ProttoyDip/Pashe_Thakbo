import type { AbuseType, ClassifyResult } from "./types";
import { API_HEADERS } from "../api/headers.ts";

/**
 * Sign-type suggestions. The classifier is an assistant, not an authority: the visitor always
 * confirms or picks another type. Pure module — unit-tested in classify.test.ts.
 *
 * 1. `classifyLocal` — on-device keyword scoring (Bangla, Banglish, English). Always available.
 * 2. `classifyRemote` — the ML service contract from ARCHITECTURE.md (POST /classify), used only when
 *    NEXT_PUBLIC_CLASSIFIER_URL is configured. Only already-scrubbed text is sent.
 */

const lexicon: Record<AbuseType, RegExp[]> = {
  sextortion: [/ব্ল্যাকমেইল/, /টাকা (?:চা|দাবি)/, /না দিলে/, /ছড়িয়ে দেবে/, /ভাইরাল করে দেবে/, /blackmail/i, /sextort/i, /taka chai/i, /na dile/i, /viral kore dibe/i, /threaten(?:s|ing)? to (?:share|post|leak)/i, /pathabe\b/i, /chhoriye dibe/i],
  leaked: [/অনুমতি ছাড়া/, /ছড়ানো হয়েছে/, /ছড়িয়ে দিয়েছে/, /ফাঁস/, /পোস্ট করেছে/, /ব্যক্তিগত ছবি/, /অন্তরঙ্গ/, /leak/i, /without (?:my )?(?:consent|permission)/i, /posted my (?:photo|picture|video)/i, /chobi (?:chhoriye|post)/i, /intimate/i, /private (?:photo|picture|video)/i],
  deepfake: [/এডিট/, /ডিপফেক/, /বানানো ছবি/, /মুখ বসিয়ে/, /নকল ভিডিও/, /deep ?fake/i, /edit(?:ed)? (?:my )?(?:photo|picture|chobi)/i, /morph/i, /\bai\b.*(?:photo|picture|video|chobi)/i, /fake (?:photo|video|nude)/i],
  fake: [/ভুয়া (?:প্রোফাইল|আইডি|অ্যাকাউন্ট)/, /আমার নামে/, /আমার ছবি দিয়ে (?:আইডি|প্রোফাইল)/, /fake (?:id|profile|account)/i, /impersonat/i, /pretending to be me/i, /amar name(?:e)? (?:id|account|profile)/i, /vua (?:id|profile)/i],
  hacked: [/হ্যাক/, /পাসওয়ার্ড/, /লগইন করতে পারছি না/, /অ্যাকাউন্ট নিয়ে নিয়েছে/, /hack/i, /password/i, /can'?t (?:log|sign) ?in/i, /locked out/i, /account (?:taken|stolen)/i, /login korte parchi na/i],
  stalking: [/পিছু নিচ্ছে/, /নজরদারি/, /ট্র্যাক/, /লোকেশন/, /বারবার মেসেজ/, /অনুসরণ/, /stalk/i, /track(?:ing)? (?:me|my)/i, /follow(?:ing|s) me/i, /location/i, /keeps? messaging/i, /barbar message/i],
  threats: [/হুমকি/, /ভয় দেখা/, /গালি/, /হয়রানি/, /মেরে ফেলার/, /threat/i, /harass/i, /abus(?:e|ive) (?:message|comment)/i, /humki/i, /bhoy dekhacche/i, /gali dicche/i],
  doxxing: [/ঠিকানা/, /ফোন নম্বর (?:ছড়িয়ে|প্রকাশ|পোস্ট)/, /ব্যক্তিগত তথ্য/, /dox/i, /address (?:posted|shared|leaked)/i, /(?:posted|shared) my (?:number|address|details)/i, /personal (?:info|information|details)/i, /thikana/i],
};

export function classifyLocal(text: string): ClassifyResult {
  const scores = (Object.keys(lexicon) as AbuseType[])
    .map((type) => ({ type, hits: lexicon[type].filter((r) => r.test(text)).length }))
    .filter((x) => x.hits > 0);
  if (!scores.length) return [];
  const max = Math.max(...scores.map((s) => s.hits));
  return scores
    .map((s) => ({ type: s.type, score: Math.round((s.hits / (max + 1)) * 100) / 100 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

/** Map the ML service labels (MODEL_CARD) to the UI types. */
const remoteLabel: Record<string, AbuseType> = {
  sextortion: "sextortion",
  leaked_image: "leaked",
  deepfake: "deepfake",
  fake_profile: "fake",
  hacked: "hacked",
  stalking: "stalking",
  threats: "threats",
  doxxing: "doxxing",
};

export class ClassifyTimeout extends Error {}

/**
 * Calls the configured ML service with SCRUBBED text only. Throws on timeout or an unexpected
 * payload — callers fall back to the local classifier / manual chooser. Never logs the text.
 */
export async function classifyRemote(url: string, scrubbedText: string, timeoutMs = 6000, fetcher: typeof fetch = fetch): Promise<ClassifyResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...API_HEADERS },
      body: JSON.stringify({ text: scrubbedText }),
      signal: ctrl.signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!res.ok) throw new Error("bad status");
    const data: unknown = await res.json();
    if (!data || typeof data !== "object") throw new Error("bad payload");
    const d = data as { label?: unknown; confidence?: unknown; scores?: unknown };
    const label = typeof d.label === "string" ? remoteLabel[d.label] : undefined;
    const conf = typeof d.confidence === "number" ? d.confidence : NaN;
    if (!label || !Number.isFinite(conf)) throw new Error("bad payload");
    return [{ type: label, score: Math.max(0, Math.min(1, conf)) }];
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") throw new ClassifyTimeout("timeout");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** A suggestion is "confident" enough to pre-select (DESIGN.md: low confidence shows the cards). */
export const CONFIDENT = 0.6;
