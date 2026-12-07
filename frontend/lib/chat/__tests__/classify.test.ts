import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyLocal, classifyRemote, ClassifyTimeout } from "../classify.ts";

test("local classifier suggests likely types", () => {
  assert.equal(classifyLocal("o amar chobi diye taka chaitese, na dile sobaike pathabe")[0]?.type, "sextortion");
  assert.equal(classifyLocal("আমার অ্যাকাউন্ট হ্যাক হয়েছে, পাসওয়ার্ড বদলে দিয়েছে")[0]?.type, "hacked");
  assert.equal(classifyLocal("আমার নামে ভুয়া প্রোফাইল খুলেছে")[0]?.type, "fake");
  assert.deepEqual(classifyLocal("আজ খুব খারাপ লাগছে"), []);
});

test("remote classifier maps labels and sends only the given text", async () => {
  let body = "";
  const fake = (async (_u: string, init?: RequestInit) => {
    body = String(init?.body);
    return new Response(JSON.stringify({ label: "leaked_image", confidence: 0.82, action: "confirm_with_user" }), { status: 200 });
  }) as typeof fetch;
  const r = await classifyRemote("http://x/classify", "[ফোন নম্বর] scrubbed", 1000, fake);
  assert.deepEqual(r, [{ type: "leaked", score: 0.82 }]);
  assert.deepEqual(JSON.parse(body), { text: "[ফোন নম্বর] scrubbed" });
});

test("remote classifier times out", async () => {
  const hang = ((_u: string, init?: RequestInit) =>
    new Promise((_res, rej) => init?.signal?.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }))))) as typeof fetch;
  await assert.rejects(classifyRemote("http://x", "t", 30, hang), ClassifyTimeout);
});

test("remote classifier rejects an invalid payload", async () => {
  const bad = (async () => new Response(JSON.stringify({ oops: true }), { status: 200 })) as typeof fetch;
  await assert.rejects(classifyRemote("http://x", "t", 1000, bad));
  const err = (async () => new Response("no", { status: 500 })) as typeof fetch;
  await assert.rejects(classifyRemote("http://x", "t", 1000, err));
});
