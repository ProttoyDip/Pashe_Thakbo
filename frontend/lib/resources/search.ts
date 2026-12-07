import type { Resource } from "./types";

/**
 * Private, in-browser search over the already-loaded library. The query is never sent anywhere,
 * stored, logged or put in the URL — callers keep it in component state only.
 */

/** Each group: words that mean the same thing (Bangla · Banglish · English). */
const synonymGroups: string[][] = [
  ["ছবি", "chobi", "chhobi", "photo", "picture", "image", "ভিডিও", "video"],
  ["সাহায্য", "সহায়তা", "help", "sahajjo", "shahajjo", "sohayota", "support"],
  ["রিপোর্ট", "অভিযোগ", "report", "complaint", "ovijog", "obhijog"],
  ["হ্যাক", "hack", "hacked", "recover", "recovery"],
  ["সরানো", "soran", "sorano", "remove", "removal", "delete", "মুছে"],
  ["প্রমাণ", "proman", "evidence", "proof", "স্ক্রিনশট", "screenshot"],
  ["আইন", "ain", "law", "legal", "আইনি", "lawyer", "আইনজীবী"],
  ["পুলিশ", "police", "pulish"],
  ["জরুরি", "emergency", "joruri", "বিপদ", "bipod", "danger"],
  ["শিশু", "child", "shishu", "কিশোর", "teen", "minor"],
  ["পরিবার", "family", "poribar", "বন্ধু", "friend", "bondhu"],
  ["পাসওয়ার্ড", "password", "নিরাপত্তা", "security", "নিরাপদ", "safe"],
  ["ভুয়া", "fake", "vua", "bhua", "impersonation"],
  ["মন", "mental", "মানসিক", "counselling", "কাউন্সেলিং", "care", "যত্ন"],
  ["ফোন", "phone", "mobile", "মোবাইল", "location", "অবস্থান"],
];

const norm = (s: string) => s.toLowerCase().normalize("NFC").trim();

export function expandTerms(query: string): string[] {
  const words = norm(query).split(/\s+/).filter((w) => w.length > 1);
  const out = new Set<string>();
  for (const w of words) {
    out.add(w);
    for (const group of synonymGroups) {
      if (group.some((s) => s.startsWith(w) || w.startsWith(s))) group.forEach((s) => out.add(norm(s)));
    }
  }
  return [...out];
}

const haystack = (r: Resource) =>
  norm([r.title.bn, r.title.en, r.summary.bn, r.summary.en, r.keywords ?? "", r.phone ?? ""].join(" "));

/** Every original query word must match (directly or through a synonym). */
export function matches(r: Resource, query: string): boolean {
  const words = norm(query).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return true;
  const hay = haystack(r);
  return words.every((w) => expandTerms(w).some((t) => hay.includes(t)));
}

export const searchSuggestions = [
  { bn: "ছবি সরানো", en: "remove photo" },
  { bn: "হ্যাক", en: "hacked account" },
  { bn: "রিপোর্ট", en: "report" },
  { bn: "আইনি সহায়তা", en: "legal aid" },
  { bn: "প্রমাণ", en: "evidence" },
  { bn: "শিশু", en: "child" },
];

/** Splits text into plain / highlighted parts for safe rendering (no HTML injection). */
export function highlight(text: string, query: string): { t: string; hit: boolean }[] {
  const terms = expandTerms(query).filter((t) => t.length > 1).sort((a, b) => b.length - a.length);
  if (!terms.length) return [{ t: text, hit: false }];
  const lower = text.toLowerCase();
  const parts: { t: string; hit: boolean }[] = [];
  let i = 0;
  while (i < text.length) {
    let found = -1;
    let len = 0;
    for (const term of terms) {
      const at = lower.indexOf(term, i);
      if (at !== -1 && (found === -1 || at < found)) {
        found = at;
        len = term.length;
      }
    }
    if (found === -1) {
      parts.push({ t: text.slice(i), hit: false });
      break;
    }
    if (found > i) parts.push({ t: text.slice(i, found), hit: false });
    parts.push({ t: text.slice(found, found + len), hit: true });
    i = found + len;
  }
  return parts;
}
