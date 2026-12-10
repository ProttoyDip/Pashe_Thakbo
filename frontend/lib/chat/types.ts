/**
 * Talk to Bondhu — shared types. Pure module (type-only imports) so it can be unit-tested with Node.
 */
import type { Law } from "./laws";

export type Bi = { bn: string; en: string };

/** The eight sign types the product supports (README §"Understands Bangla…", MODEL_CARD labels). */
export const abuseTypes = ["sextortion", "leaked", "deepfake", "fake", "hacked", "stalking", "threats", "doxxing"] as const;
export type AbuseType = (typeof abuseTypes)[number];

export type Who = "self" | "other";
export type AgeBand = "under18" | "adult";
export type Gender = "woman" | "man" | "other";
export type Safety = "safe" | "unsure" | "danger";

/** Optional onboarding answers. `undefined` = not asked yet, `null` = skipped. */
export type Context = {
  safety?: Safety;
  who?: Who | null;
  age?: AgeBand | null;
  gender?: Gender | null;
};

/** Conversation stages, in order. The indicator shows them, but every optional one can be skipped. */
export const stages = ["story", "safety", "who", "age", "gender", "understand", "plan"] as const;
export type Stage = (typeof stages)[number] | "free";

/** Bondhu's face state. `crisis` is completely still. */
export type Mood = "idle" | "listening" | "typing" | "thinking" | "confirming" | "crisis";

export type CrisisKind = "danger" | "selfharm";

export type ToolId = "evidence" | "takedown" | "complaint" | "help" | "library" | "family";

export type ChatMessage = {
  id: string;
  from: "bondhu" | "user";
  /** Bondhu text is bilingual; user text is kept exactly as typed, in memory only. */
  text: Bi | string;
  at: number;
  /** Verified library resources attached to a Bondhu answer (shown with source + date). */
  resIds?: string[];
  /** Small UI cards rendered under a Bondhu message. */
  card?: "plan" | "recs" | "privacy-scrubbed" | "tool-result" | "laws";
  /** For card "laws": sourced law rows (act, section, summary, maximum penalty). */
  laws?: Law[];
  /** Short, factual result of a tool (e.g. "SHA-256 fingerprint created"). */
  note?: Bi;
  /** A tool Bondhu suggests opening. */
  tool?: ToolId;
};

export type StepStatus = "todo" | "done" | "skipped";

export type ClassifyResult = { type: AbuseType; score: number }[];
