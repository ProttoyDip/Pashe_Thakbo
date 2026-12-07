import type { CrisisKind } from "./types";

/**
 * Crisis override (SAFETY.md safeguard 6). Conservative keyword screen in Bangla, Banglish and
 * English. When in doubt it triggers — showing emergency contacts is never harmful.
 * Pure module — unit-tested in crisis.test.ts.
 */

const selfHarm: RegExp[] = [
  /আত্মহত্যা/, /নিজেকে (?:শেষ|মেরে)/, /মরে যেতে (?:চাই|ইচ্ছা)/, /বাঁচতে (?:চাই না|ইচ্ছা করে না)/, /আর বাঁচব না/, /মরে যাব/, /বেঁচে থেকে (?:কী|কি) লাভ/,
  /\bsuicid/i, /\bkill (?:my ?self|me)\b/i, /\bend (?:my|it all)\b/i, /\bwant to die\b/i, /\bself[- ]?harm/i, /\bhurt myself\b/i,
  /\batmohotta/i, /\bmore jete chai/i, /\bmor(?:e|te) chai\b/i, /\bnijeke sesh/i, /\bbachte chai na/i, /\bmore jabo\b/i,
];

const danger: RegExp[] = [
  /মেরে ফেলবে/, /মারছে/, /মারধর/, /আমাকে (?:আটকে|বেঁধে) রেখেছে/, /বাসার (?:সামনে|বাইরে) (?:দাঁড়িয়ে|আছে)/, /এখনই আসছে/, /অপহরণ/, /তুলে নিয়ে যাবে/, /জোর করে/, /এখন বিপদে/,
  /\bkill me\b/i, /\bbeat(?:ing)? me\b/i, /\bhitting me\b/i, /\boutside my (?:house|door|home)\b/i, /\bcoming (?:for|to) me now\b/i, /\bkidnap/i, /\blocked me (?:in|up)\b/i, /\bin danger (?:now|right now)\b/i,
  /\bmere felbe/i, /\bmartese\b/i, /\bmarche\b/i, /\bbashar samne\b/i, /\bekhoni ashche/i, /\bopohoron/i, /\bjor kore\b/i,
];

export function detectCrisis(text: string): CrisisKind | null {
  if (selfHarm.some((r) => r.test(text))) return "selfharm";
  if (danger.some((r) => r.test(text))) return "danger";
  return null;
}
