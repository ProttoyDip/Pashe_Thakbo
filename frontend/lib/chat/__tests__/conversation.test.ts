import assert from "node:assert/strict";
import { test } from "node:test";
import { beginTurn, clearChat, deleteChat, getChat, isCurrent, langOf, quickLabel, setChat } from "../conversation.ts";

const opt = (id: string) => ({ id, label: { bn: "হ্যাঁ, নিরাপদ", en: "Yes, safe" } }) as never;

test("delete clears every message at once and stops the streaming turn", async () => {
  setChat({ msgs: [{ from: "me", text: "story" }], started: true, reply: "half", quick: { question: "safe", options: [] }, tools: ["casefile"] });
  const turn = beginTurn();
  let called = 0;
  const ok = await deleteChat(async () => {
    called += 1;
    return true;
  });
  assert.equal(ok, true);
  assert.equal(called, 1);
  assert.equal(turn.signal.aborted, true);
  assert.equal(isCurrent(turn.epoch), false);
  const c = getChat();
  assert.deepEqual([c.msgs, c.started, c.reply, c.quick, c.tools, c.notice], [[], false, "", null, [], "deleted"]);
});

test("offline delete still clears here and says the server copy expires", async () => {
  setChat({ msgs: [{ from: "me", text: "x" }], started: true });
  assert.equal(await deleteChat(async () => false), false);
  assert.deepEqual([getChat().msgs, getChat().notice], [[], "offline"]);
  clearChat();
  assert.equal(getChat().notice, null);
});

test("quick-reply labels follow her language, ids unchanged", () => {
  assert.equal(langOf("কেউ আমার ছবি নিয়ে হুমকি দিচ্ছে"), "bn");
  assert.equal(langOf("amar chobi diye keu bhoy dekhacche"), "banglish");
  assert.equal(langOf("someone is threatening me"), "en");
  assert.equal(quickLabel("safe", opt("yes"), "bn"), "হ্যাঁ, নিরাপদ");
  assert.equal(quickLabel("safe", opt("yes"), "en"), "Yes, safe");
  assert.equal(quickLabel("safe", opt("yes"), "banglish"), "Ha, nirapod");
  assert.equal(quickLabel("type", opt("x"), "banglish"), "Yes, safe");
});
