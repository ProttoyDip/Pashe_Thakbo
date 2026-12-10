import assert from "node:assert/strict";
import { test } from "node:test";
import { say } from "../copy.ts";
import { initialState, reducer, type ChatState } from "../machine.ts";

const run = (...actions: Parameters<typeof reducer>[1][]) => actions.reduce<ChatState>((s, a) => reducer(s, a), initialState(0));

// the story is sent: classification starts in the background, then the questions begin
const story = [{ type: "userText", text: "story", now: 1 }, { type: "classifyStart" }, { type: "storyDone", now: 1 }] as const;
const allAnswered = [
  { type: "answerSafety", value: "safe", label: "y", now: 2 },
  { type: "answerWho", value: "self", label: "s", now: 3 },
  { type: "answerAge", value: "adult", label: "a", now: 4 },
  { type: "answerGender", value: null, label: "-", now: 5 },
] as const;

test("starts by asking what happened, with typing open", () => {
  const s = initialState(0);
  assert.equal(s.stage, "story");
  assert.equal(s.messages.length, 3);
  assert.ok(s.messages.every((m) => m.from === "bondhu"));
});

test("after the story come the safety, who, age and gender selections; skipping is allowed", () => {
  let s = run(...story);
  assert.equal(s.stage, "safety");
  s = [
    { type: "answerSafety", value: "safe", label: "yes", now: 2 },
    { type: "answerWho", value: null, label: "skip", now: 3 },
    { type: "answerAge", value: null, label: "skip", now: 4 },
    { type: "answerGender", value: null, label: "skip", now: 5 },
  ].reduce<ChatState>((x, a) => reducer(x, a as Parameters<typeof reducer>[1]), s);
  assert.equal(s.stage, "understand");
  assert.deepEqual(s.ctx, { safety: "safe", who: null, age: null, gender: null });
});

test("the story's classification is announced only after the questions", () => {
  let s = run(...story, { type: "classifyDone", result: [{ type: "sextortion", score: 0.9 }], now: 2 });
  assert.equal(s.stage, "safety");
  assert.deepEqual(s.suggestions, [{ type: "sextortion", score: 0.9 }]);
  const before = s.messages.length;
  s = allAnswered.reduce<ChatState>((x, a) => reducer(x, a), s);
  assert.equal(s.stage, "understand");
  assert.ok(s.messages.length > before);
  assert.equal(s.messages.at(-1)?.from, "bondhu");
});

test("a slow classifier announces when it lands, if questions are already done", () => {
  let s = run(...story, ...allAnswered);
  assert.equal(s.stage, "understand");
  assert.equal(s.classify, "loading");
  const n = s.messages.length;
  s = reducer(s, { type: "classifyDone", result: [], now: 9 });
  assert.equal(s.messages.length, n + 1);
});

test("the verdict is said exactly once, with the right wording", () => {
  const count = (s: ChatState, text: unknown) => s.messages.filter((m) => m.text === text).length;
  const early = run(...story, { type: "classifyDone", result: [{ type: "hacked", score: 0.8 }], now: 2 }, ...allAnswered);
  assert.equal(count(early, say.understood), 1);
  const failed = run(...story, { type: "classifyFail", reason: "failed", now: 2 }, ...allAnswered);
  assert.equal(failed.messages.at(-1)?.text, say.notSure);
  const empty = run(...story, ...allAnswered, { type: "classifyDone", result: [], now: 6 });
  assert.equal(count(empty, say.notSure), 1);
});

test("storyDone outside the story stage changes nothing", () => {
  const s = run(...story);
  assert.equal(reducer(s, { type: "storyDone", now: 2 }), s);
});

test("'just talk' (no classification) still walks the questions and reaches understand silently", () => {
  const s = run({ type: "storyDone", now: 1 }, ...allAnswered);
  assert.equal(s.stage, "understand");
  assert.equal(s.classify, "idle");
  assert.ok(!s.messages.some((m) => m.text === say.understood || m.text === say.notSure || m.text === say.timeout));
});

test("danger answer switches to crisis mode", () => {
  const s = run(...story, { type: "answerSafety", value: "danger", label: "no", now: 2 });
  assert.equal(s.crisis, "danger");
  const back = reducer(s, { type: "safeAgain", now: 3 });
  assert.equal(back.crisis, null);
});

test("helping someone else skips the gender question", () => {
  const s = run(...story, { type: "answerSafety", value: "safe", label: "y", now: 2 }, { type: "answerWho", value: "other", label: "o", now: 3 }, { type: "answerAge", value: "under18", label: "u", now: 4 });
  assert.equal(s.stage, "understand");
});

test("a starter that already says 'someone else' skips the who question", () => {
  const s = run({ type: "setCtx", ctx: { who: "other" } }, ...story, { type: "answerSafety", value: "safe", label: "y", now: 2 });
  assert.equal(s.stage, "age");
});

test("editing an earlier answer does not move the flow", () => {
  let s = run(...story, ...allAnswered);
  s = reducer(s, { type: "edit", key: "age" });
  s = reducer(s, { type: "answerAge", value: "under18", label: "u", now: 6 });
  assert.equal(s.stage, "understand");
  assert.equal(s.ctx.age, "under18");
  assert.equal(s.editing, null);
});

test("classification → confirm → plan/free, steps can be done, undone, skipped and moved", () => {
  let s = run(...story, ...allAnswered, { type: "classifyDone", result: [{ type: "hacked", score: 0.7 }], now: 6 });
  assert.equal(s.stage, "understand");
  s = reducer(s, { type: "confirmTypes", types: ["hacked"], now: 2 });
  assert.equal(s.stage, "free");
  assert.equal(s.messages.at(-1)?.card, "plan");
  s = reducer(s, { type: "step", id: "evidence", status: "done" });
  s = reducer(s, { type: "step", id: "evidence", status: "todo" });
  s = reducer(s, { type: "step", id: "cyber", status: "skipped" });
  assert.deepEqual(s.stepStatus, { evidence: "todo", cyber: "skipped" });
  s = reducer(s, { type: "move", id: "evidence", dir: -1, current: ["account", "evidence", "cyber"] });
  assert.deepEqual(s.order, ["evidence", "account", "cyber"]);
});

test("classifier failure and timeout keep the conversation going", () => {
  const f = run(...story, ...allAnswered, { type: "classifyFail", reason: "timeout", now: 6 });
  assert.equal(f.classify, "timeout");
  assert.equal(f.stage, "understand");
});

test("clear removes messages, plan, context and classifier results", () => {
  let s = run({ type: "answerSafety", value: "safe", label: "y", now: 1 }, { type: "userText", text: "secret", now: 2 }, { type: "confirmTypes", types: ["fake"], now: 3 }, { type: "step", id: "evidence", status: "done" });
  s = reducer(s, { type: "clear", now: 9 });
  assert.deepEqual(s.ctx, {});
  assert.deepEqual(s.types, []);
  assert.deepEqual(s.stepStatus, {});
  assert.ok(!JSON.stringify(s.messages).includes("secret"));
  assert.equal(s.stage, "story");
});
