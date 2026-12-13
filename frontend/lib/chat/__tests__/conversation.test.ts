import assert from "node:assert/strict";
import { test } from "node:test";
import { endServerSession, postForm, postJSON, resetSession } from "../../api/client.ts";
import { beginTurn, clearChat, deleteChat, discardRecording, getChat, isCurrent, keepPanelOpen, langOf, quickLabel, sessionFor, setChat } from "../conversation.ts";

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

// ---- Delete wins every race (fetch is faked; nothing leaves the test) ----
type Call = { method: string; url: string };
function fakeFetch(answer: (c: Call, init: RequestInit) => Promise<Response>) {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const c = { method: init.method ?? "GET", url: String(url) };
    calls.push(c);
    return answer(c, init);
  }) as typeof fetch;
  return calls;
}
const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200, headers: { "content-type": "application/json" } });
const abortable = (init: RequestInit) =>
  new Promise<Response>((_, reject) => init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }))));

test("a new turn stops the previous one; Delete stops everything", async () => {
  const first = beginTurn();
  const second = beginTurn();
  assert.equal(first.signal.aborted, true);
  assert.equal(isCurrent(first.epoch), false); // the first stream writes nothing more
  assert.equal(isCurrent(second.epoch), true);
  await deleteChat(async () => true);
  assert.equal(second.signal.aborted, true);
  assert.equal(isCurrent(second.epoch), false);
});

test("a rejected delete request becomes the offline notice, never an unhandled rejection", async () => {
  setChat({ msgs: [{ from: "me", text: "x" }] });
  assert.equal(await deleteChat(async () => Promise.reject(new Error("network"))), false);
  assert.deepEqual([getChat().msgs, getChat().notice], [[], "offline"]);
});

test("delete while the session POST is pending: that id is deleted and no story is posted", async () => {
  resetSession();
  let giveSession!: () => void;
  const calls = fakeFetch(async (c) => {
    if (c.url.endsWith("/api/session") && c.method === "POST") {
      await new Promise<void>((r) => (giveSession = r));
      return json({ sessionId: "s-1" });
    }
    if (c.method === "DELETE") return new Response(null, { status: 204 });
    return json({});
  });
  // what sendStory does: wait for the session, check the turn, then post
  const turn = beginTurn();
  const story = (async () => {
    const sid = await sessionFor(turn.epoch);
    if (sid === null) return;
    await postJSON("/api/story", { sessionId: sid }, turn.signal);
  })();
  await Promise.resolve();
  const deleted = deleteChat(() => endServerSession());
  giveSession();
  await story;
  assert.equal(await deleted, true);
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), ["POST /api/session", "DELETE /api/session/s-1"]);
  assert.equal(getChat().notice, "deleted");
});

test("delete while recording: nothing is transcribed and no transcript reaches the new chat", async () => {
  resetSession();
  const calls = fakeFetch(async (_c, init) => abortable(init));
  let micOff = false;
  const r = {
    state: "recording" as RecordingState,
    ondataavailable: null,
    onstop: null as MediaRecorder["onstop"],
    stream: { getTracks: () => [{ stop: () => (micOff = true) }] as never },
    stop() {
      this.state = "inactive";
      queueMicrotask(() => this.onstop?.call(this as never, new Event("stop")));
    },
  };
  // the component's own handler: send the recording to be transcribed
  r.onstop = () => void postForm("/api/voice/transcribe", new FormData());
  discardRecording(r);
  await new Promise((done) => setTimeout(done, 0));
  assert.equal(micOff, true);
  assert.deepEqual(calls, []);

  // a transcription already in flight when Delete comes: aborted, and its text is never written
  const turn = beginTurn();
  const sent = postForm<{ transcript: string }>("/api/voice/transcribe", new FormData(), turn.signal).then(
    (out) => isCurrent(turn.epoch) && setChat({ text: out.transcript }),
    (e: Error) => e.name,
  );
  await deleteChat(async () => true);
  assert.equal(await sent, "AbortError");
  assert.equal(getChat().text, "");
});

test("'ache' alone does not make English Banglish", () => {
  assert.equal(langOf("My back and neck ache, my legs ache too"), "en");
  assert.equal(langOf("amar kichu chobi ache"), "banglish");
});

test("the crisis screen closes the floating panel, and dismissing it does not reopen the panel", () => {
  const danger = { kind: "danger", services: [] };
  let open = true;
  open = keepPanelOpen(open, danger); // danger arrives while the panel is open
  assert.equal(open, false);
  open = keepPanelOpen(open, null); // she closes the crisis screen
  assert.equal(open, false);
  assert.equal(keepPanelOpen(true, null), true); // no crisis: the panel stays as it was
});
