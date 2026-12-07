import assert from "node:assert/strict";
import { test } from "node:test";
import { initialState, reducer, type ChatState } from "../machine.ts";

const run = (...actions: Parameters<typeof reducer>[1][]) => actions.reduce<ChatState>((s, a) => reducer(s, a), initialState(0));

test("starts with welcome + safety question", () => {
  const s = initialState(0);
  assert.equal(s.stage, "safety");
  assert.equal(s.messages.length, 3);
  assert.ok(s.messages.every((m) => m.from === "bondhu"));
});

test("walks through optional questions, skipping is allowed", () => {
  const s = run(
    { type: "answerSafety", value: "safe", label: "yes", now: 1 },
    { type: "answerWho", value: null, label: "skip", now: 2 },
    { type: "answerAge", value: null, label: "skip", now: 3 },
    { type: "answerGender", value: null, label: "skip", now: 4 },
  );
  assert.equal(s.stage, "story");
  assert.deepEqual(s.ctx, { safety: "safe", who: null, age: null, gender: null });
});

test("danger answer switches to crisis mode", () => {
  const s = run({ type: "answerSafety", value: "danger", label: "no", now: 1 });
  assert.equal(s.crisis, "danger");
  const back = reducer(s, { type: "safeAgain", now: 2 });
  assert.equal(back.crisis, null);
});

test("helping someone else skips the gender question", () => {
  const s = run({ type: "answerSafety", value: "safe", label: "y", now: 1 }, { type: "answerWho", value: "other", label: "o", now: 2 }, { type: "answerAge", value: "under18", label: "u", now: 3 });
  assert.equal(s.stage, "story");
});

test("editing an earlier answer does not move the flow", () => {
  let s = run({ type: "answerSafety", value: "safe", label: "y", now: 1 }, { type: "answerWho", value: "self", label: "s", now: 2 }, { type: "answerAge", value: "adult", label: "a", now: 3 }, { type: "answerGender", value: null, label: "-", now: 4 });
  s = reducer(s, { type: "edit", key: "age" });
  s = reducer(s, { type: "answerAge", value: "under18", label: "u", now: 5 });
  assert.equal(s.stage, "story");
  assert.equal(s.ctx.age, "under18");
  assert.equal(s.editing, null);
});

test("classification → confirm → plan/free, steps can be done, undone, skipped and moved", () => {
  let s = run({ type: "classifyStart" }, { type: "classifyDone", result: [{ type: "hacked", score: 0.7 }], now: 1 });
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
  const f = run({ type: "classifyStart" }, { type: "classifyFail", reason: "timeout", now: 1 });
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
  assert.equal(s.stage, "safety");
});
