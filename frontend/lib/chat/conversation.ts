/**
 * The one conversation of this tab, shared by /assistant and the floating Bondhu panel.
 * Module memory only: never localStorage, sessionStorage, cookies or URLs. Closing the tab ends it.
 */
import type { components } from "../../../shared/api-types";
import { getSession } from "../api/client.ts";

type S = components["schemas"];
export type Lang = "bn" | "banglish" | "en";
export type Msg = { from: "me" | "bondhu"; text: string; sources?: S["SourceEvent"][] };
export type Quick = { question: S["QuickReplyIn"]["question"]; options: S["QuickOption"][] };
/** "deleted": gone here and on the server. "offline": gone here; the server copy expires by itself. */
export type Notice = "deleted" | "offline" | null;

export type Chat = {
  text: string;
  fromVoice: boolean;
  voiceOk: boolean;
  msgs: Msg[];
  quick: Quick | null;
  tools: string[];
  busy: string | null;
  error: unknown;
  danger: S["StoryDanger"] | null;
  reply: string;
  started: boolean;
  cardsOpen: boolean;
  notice: Notice;
  /** Her language, from what she typed; quick-reply labels follow it. */
  lang: Lang;
  /** Bondhu's invitation when the first message had no story ("hi"): shown above the story box, which stays open. */
  invite: string | null;
};

export const EMPTY_CHAT: Chat = {
  text: "", fromVoice: false, voiceOk: true, msgs: [], quick: null, tools: [], busy: null, error: null,
  danger: null, reply: "", started: false, cardsOpen: false, notice: null, lang: "bn", invite: null,
};

let chat: Chat = EMPTY_CHAT;
let epoch = 0;
let ctrl: AbortController | null = null;
const subs = new Set<() => void>();

export const getChat = () => chat;
export const getEmptyChat = () => EMPTY_CHAT;
export function subscribeChat(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

export function setChat(patch: Partial<Chat> | ((c: Chat) => Partial<Chat>)) {
  chat = { ...chat, ...(typeof patch === "function" ? patch(chat) : patch) };
  subs.forEach((f) => f());
}

/**
 * A turn's abort signal and epoch: a turn whose epoch is stale writes nothing. A new turn stops the previous one
 * (aborts its request, bumps the epoch), and Delete stops every turn.
 */
export function beginTurn() {
  ctrl?.abort();
  epoch += 1;
  ctrl = new AbortController();
  return { signal: ctrl.signal, epoch };
}
export const isCurrent = (e: number) => e === epoch;

/** The session id for this turn, or null when Delete (or a newer turn) won while it was coming: then post nothing. */
export async function sessionFor(e: number): Promise<string | null> {
  const sid = await getSession();
  return isCurrent(e) ? sid : null;
}

type Recorder = Pick<MediaRecorder, "state" | "stop"> & { onstop: MediaRecorder["onstop"]; ondataavailable: MediaRecorder["ondataavailable"]; stream: Pick<MediaStream, "getTracks"> };
/** Delete while recording: stop the microphone and throw the recording away; it is never sent to be transcribed. */
export function discardRecording(r: Recorder | null) {
  if (!r) return;
  r.ondataavailable = null;
  r.onstop = () => r.stream.getTracks().forEach((t) => t.stop());
  if (r.state !== "inactive") r.stop();
}

/** Wipe every message and all chat state; stop a reply that is still streaming. */
export function clearChat(notice: Notice = null) {
  epoch += 1;
  ctrl?.abort();
  ctrl = null;
  chat = { ...EMPTY_CHAT, voiceOk: chat.voiceOk, notice };
  subs.forEach((f) => f());
}

/**
 * Delete: the UI is cleared at once; `end` asks the server to forget the session (it must read the
 * session id synchronously). Resolves true when the server confirmed.
 */
export async function deleteChat(end: () => Promise<boolean>): Promise<boolean> {
  const done = end();
  clearChat("deleted");
  const ok = await done.catch(() => false); // a failed request never leaves an unhandled rejection
  if (!ok && chat.notice === "deleted") setChat({ notice: "offline" });
  return ok;
}

// Same heuristic as api/agent.py lang_of (more Bangla letters than Latin -> bn; 2+ Banglish words -> banglish).
// Not "ache": it is also an English word ("my back ache").
const BANGLISH = /\b(?:ami|amar|amake|amr|tumi|tomar|apni|apnar|ki|keno|kno|korbo|kori|kore|korse|korche|korechi|hoye|hoyeche|geche|nai|hobe|dibe|dibo|bolche|bolse|oke|ekhon|kemon|kothay|chobi|chhobi|bhoy|voy|bhai|apu|valo|kharap|jani|pari|parchi|lagche|amk|shob|sob|kivabe|kibhabe|kemne|ber|bolo|aj|ajke|khabo|jabo|dao|koro|keu|kichu|onek|ekta|bujhi|bujhte|hocche|hoise|dise|nise|korse)\b/g;
export function langOf(text: string): Lang {
  const bn = (text.match(/[ঀ-৿]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  if (bn > latin) return "bn";
  return (text.toLowerCase().match(BANGLISH) ?? []).length >= 2 ? "banglish" : "en";
}

/** Banglish labels for the API's quick-reply options (the API sends bn and en only). Ids never change. */
const BANGLISH_LABEL: Record<string, Record<string, string>> = {
  safe: { yes: "Ha, nirapod", unsure: "Nishchit na", no: "Na, bipode achi" },
  deadline: { yes: "Ha", no: "Na", unsure: "Jani na" },
  evidence: { yes: "Ha, ache", some: "Kichu ache", no: "Na, nei" },
  complaint: { yes: "Ha, likhe din", no: "Ekhon na" },
  casefile: { yes: "Ha, case file banai", no: "Ekhon na" },
};

/** The label in her language: bn -> bn, en -> en, Banglish -> Banglish (English if there is none). */
export function quickLabel(question: string, option: S["QuickOption"], lang: Lang): string {
  if (lang === "banglish") return BANGLISH_LABEL[question]?.[option.id] ?? option.label.en;
  return option.label[lang];
}

/** The floating panel closes when the crisis screen comes, and closing the crisis screen does not reopen it. */
export const keepPanelOpen = (open: boolean, danger: unknown) => open && !danger;

/** Ask the floating Bondhu to open the chat panel. False when nothing answered (e.g. on /assistant): follow the link. */
export function openChat(): boolean {
  const ev = new Event("bondhu:open", { cancelable: true });
  return !window.dispatchEvent(ev);
}
