import { say } from "./copy.ts";
import type { Need } from "./plan.ts";
import type { AbuseType, AgeBand, Bi, ChatMessage, ClassifyResult, Context, CrisisKind, Gender, Safety, Stage, StepStatus, Who } from "./types.ts";

/**
 * Talk to Bondhu conversation state machine. Everything lives in memory (React state) only —
 * nothing here is persisted. Pure reducer — unit-tested in machine.test.ts.
 */

export type ClassifyState = "idle" | "loading" | "done" | "failed" | "timeout";
export type EditKey = "who" | "age" | "gender";

export type ChatState = {
  stage: Stage;
  messages: ChatMessage[];
  ctx: Context;
  /** Confirmed sign types (empty after "something else / not sure"). */
  types: AbuseType[];
  suggestions: ClassifyResult;
  classify: ClassifyState;
  stepStatus: Partial<Record<Need, StepStatus>>;
  /** User-chosen order of plan steps (null = plan order). */
  order: Need[] | null;
  crisis: CrisisKind | null;
  editing: EditKey | null;
  ended: boolean;
  /** Free-mode turn counter, used to vary Bondhu's wording. */
  turns: number;
  seq: number;
};

export type Action =
  | { type: "answerSafety"; value: Safety; label: string; now: number }
  | { type: "answerWho"; value: Who | null; label: string; now: number }
  | { type: "answerAge"; value: AgeBand | null; label: string; now: number }
  | { type: "answerGender"; value: Gender | null; label: string; now: number }
  | { type: "edit"; key: EditKey | null }
  | { type: "setCtx"; ctx: Partial<Context> }
  | { type: "userText"; text: string; now: number }
  | { type: "bondhu"; text: Bi; now: number; resIds?: string[]; card?: ChatMessage["card"]; note?: Bi; tool?: ChatMessage["tool"]; laws?: ChatMessage["laws"] }
  | { type: "storyDone"; now: number }
  | { type: "classifyStart" }
  | { type: "classifyDone"; result: ClassifyResult; now: number }
  | { type: "classifyFail"; reason: "failed" | "timeout"; now: number }
  | { type: "suggest"; result: ClassifyResult }
  | { type: "confirmTypes"; types: AbuseType[]; now: number }
  | { type: "chooseAgain" }
  | { type: "step"; id: Need; status: StepStatus }
  | { type: "move"; id: Need; dir: -1 | 1; current: Need[] }
  | { type: "crisis"; kind: CrisisKind }
  | { type: "safeAgain"; now: number }
  | { type: "end" }
  | { type: "resume" }
  | { type: "clear"; now: number };

const msg = (s: ChatState, from: ChatMessage["from"], text: Bi | string, now: number, extra: Partial<ChatMessage> = {}): ChatState => ({
  ...s,
  seq: s.seq + 1,
  messages: [...s.messages, { id: `m${s.seq + 1}`, from, text, at: now, ...extra }],
});

export function initialState(now = 0): ChatState {
  let s: ChatState = {
    stage: "story",
    messages: [],
    ctx: {},
    types: [],
    suggestions: [],
    classify: "idle",
    stepStatus: {},
    order: null,
    crisis: null,
    editing: null,
    ended: false,
    turns: 0,
    seq: 0,
  };
  s = msg(s, "bondhu", say.welcome1, now);
  s = msg(s, "bondhu", say.welcome2, now);
  s = msg(s, "bondhu", say.askStory, now);
  return s;
}

/** Bondhu's line about the classifier result; null while it is still running. */
function verdict(s: ChatState): Bi | null {
  if (s.classify === "idle" || s.classify === "loading") return null;
  if (s.classify === "timeout") return say.timeout;
  return s.classify === "done" && s.suggestions.length ? say.understood : say.notSure;
}

/** After the story or an optional answer, move to the next stage and ask its question. */
function advance(s: ChatState, now: number): ChatState {
  const next: Partial<Record<Stage, Stage>> = { story: "safety", safety: "who", who: "age", age: "gender", gender: "understand" };
  const to = next[s.stage];
  if (!to) return s;
  // the story was classified in the background while the questions ran: show the result now (or when it lands)
  if (to === "understand") {
    const v = verdict(s);
    const n = { ...s, stage: to };
    return v ? msg(n, "bondhu", v, now) : n;
  }
  // a starter already said who it's for
  if (to === "who" && s.ctx.who !== undefined) return advance({ ...s, stage: "who" }, now);
  // asking someone helping another person about *their own* gender isn't useful — skip that stage
  if (to === "gender" && s.ctx.who === "other") return advance({ ...s, stage: "gender" }, now);
  const q: Partial<Record<Stage, Bi>> = { safety: say.askSafety, who: say.askWho, age: s.ctx.who === "other" ? say.askAgeOther : say.askAge, gender: say.askGender };
  return msg({ ...s, stage: to }, "bondhu", q[to]!, now);
}

/** Changing an earlier answer: no flow change, just a short confirmation. */
function edited(s: ChatState, now: number): ChatState {
  return msg({ ...s, editing: null }, "bondhu", say.changed, now);
}

export function reducer(s: ChatState, a: Action): ChatState {
  switch (a.type) {
    case "answerSafety": {
      let n = msg({ ...s, ctx: { ...s.ctx, safety: a.value } }, "user", a.label, a.now);
      if (a.value === "danger") return { ...n, crisis: "danger" };
      if (a.value === "unsure") n = msg(n, "bondhu", say.unsure, a.now);
      return advance(n, a.now);
    }
    case "answerWho": {
      const n = msg({ ...s, ctx: { ...s.ctx, who: a.value } }, "user", a.label, a.now);
      return s.editing === "who" ? edited(n, a.now) : advance(n, a.now);
    }
    case "answerAge": {
      const n = msg({ ...s, ctx: { ...s.ctx, age: a.value } }, "user", a.label, a.now);
      return s.editing === "age" ? edited(n, a.now) : advance(n, a.now);
    }
    case "answerGender": {
      const n = msg({ ...s, ctx: { ...s.ctx, gender: a.value } }, "user", a.label, a.now);
      return s.editing === "gender" ? edited(n, a.now) : advance(n, a.now);
    }
    case "edit":
      return { ...s, editing: a.key };
    case "setCtx":
      return { ...s, ctx: { ...s.ctx, ...a.ctx } };
    case "userText": {
      const n = msg(s, "user", a.text, a.now);
      return s.stage === "free" ? { ...n, turns: n.turns + 1 } : n;
    }
    case "bondhu":
      return msg(s, "bondhu", a.text, a.now, { resIds: a.resIds, card: a.card, note: a.note, tool: a.tool, laws: a.laws });
    case "storyDone":
      return s.stage === "story" ? advance(s, a.now) : s;
    case "classifyStart":
      return { ...s, classify: "loading", suggestions: [] };
    case "classifyDone":
    case "classifyFail": {
      const n: ChatState = a.type === "classifyDone" ? { ...s, classify: "done", suggestions: a.result } : { ...s, classify: a.reason, suggestions: [] };
      // still answering the questions: the result is announced on reaching "understand"
      return s.stage === "understand" ? msg(n, "bondhu", verdict(n)!, a.now) : n;
    }
    case "suggest":
      return { ...s, stage: "understand", classify: "done", suggestions: a.result };
    case "confirmTypes": {
      const n = { ...s, types: a.types, stage: "plan" as Stage, stepStatus: {}, order: null };
      return { ...msg(n, "bondhu", say.planReady, a.now, { card: "plan" }), stage: "free" };
    }
    case "chooseAgain":
      return { ...s, stage: "understand", classify: "done" };
    case "step":
      return { ...s, stepStatus: { ...s.stepStatus, [a.id]: a.status } };
    case "move": {
      const list = [...(s.order ?? a.current)];
      const i = list.indexOf(a.id);
      const j = i + a.dir;
      if (i < 0 || j < 0 || j >= list.length) return s;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...s, order: list };
    }
    case "crisis":
      return { ...s, crisis: a.kind };
    case "safeAgain":
      return msg({ ...s, crisis: null }, "bondhu", say.safeAgain, a.now);
    case "end":
      return { ...s, ended: true };
    case "resume":
      return { ...s, ended: false };
    case "clear":
      // removes messages, plan, classifier results, personal context and tool state
      return initialState(a.now);
  }
}

/** The stage the indicator should highlight (free mode counts as "plan"). */
export const shownStage = (s: ChatState): Stage => (s.stage === "free" ? "plan" : s.stage);
