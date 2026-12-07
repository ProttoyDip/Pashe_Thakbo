/**
 * Personal-identifier scrubbing. Runs in the browser BEFORE any text could leave the device,
 * and before anything is put in a summary. Pure module — unit-tested in pii.test.ts.
 *
 * Detects: Bangladeshi phone numbers, e-mail addresses, URLs, social handles (@name),
 * NID-like long digit runs. Bangla digits (০-৯) are recognised as well.
 * Ordinary Bangla/English sentences are left untouched.
 */

export type PiiKind = "phone" | "email" | "url" | "handle" | "id";

const bnDigits = "০১২৩৪৫৬৭৮৯";
/** Bangla → ASCII digits, character for character (keeps string length identical). */
export const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));

const placeholder: Record<PiiKind, string> = {
  phone: "[ফোন নম্বর]",
  email: "[ইমেইল]",
  url: "[লিংক]",
  handle: "[অ্যাকাউন্ট]",
  id: "[পরিচয় নম্বর]",
};

// Order matters: e-mail before handle, URL before everything that could match inside it.
const patterns: { kind: PiiKind; re: RegExp }[] = [
  { kind: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { kind: "url", re: /\b(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9-]+\.(?:com|net|org|bd|me|io|ly|co|info|xyz)(?:\/[^\s<>"']*)?/gi },
  // +880 / 880 / 0 followed by 1[3-9] and 8 digits, allowing spaces or dashes between groups
  { kind: "phone", re: /(?:\+?88[\s-]?)?0?1[3-9](?:[\s-]?\d){8}\b/g },
  // NID-like: 10, 13 or 17 consecutive digits (also catches long account numbers)
  { kind: "id", re: /\b\d{10}(?:\d{3})?(?:\d{4})?\b/g },
  { kind: "handle", re: /(?<![\w.])@[A-Za-z0-9_.]{3,30}/g },
];

export type ScrubResult = { text: string; found: PiiKind[] };

/** Replace identifiers with neutral placeholders. Returns the scrubbed text and which kinds were found. */
export function scrubPII(input: string): ScrubResult {
  // Work on an ASCII-digit copy so Bangla digits are detected; map matches back by index (same length).
  let ascii = toAsciiDigits(input);
  let out = input;
  const found = new Set<PiiKind>();
  for (const { kind, re } of patterns) {
    const ranges: [number, number][] = [];
    for (const m of ascii.matchAll(re)) {
      if (m.index === undefined) continue;
      ranges.push([m.index, m.index + m[0].length]);
    }
    if (!ranges.length) continue;
    found.add(kind);
    // replace from the end so earlier indexes stay valid
    for (const [a, b] of ranges.reverse()) {
      out = out.slice(0, a) + placeholder[kind] + out.slice(b);
      ascii = ascii.slice(0, a) + placeholder[kind] + ascii.slice(b);
    }
  }
  return { text: out, found: [...found] };
}

/**
 * Short digit runs (5–9 digits) are ambiguous — could be an amount, a date or part of an ID.
 * We don't rewrite them; callers show a gentle privacy reminder instead.
 */
export function maybeIdentifier(input: string): boolean {
  return /\d{5,9}/.test(toAsciiDigits(input));
}
