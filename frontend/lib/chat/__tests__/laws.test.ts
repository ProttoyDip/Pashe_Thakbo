import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchLaws, type Law } from "../laws.ts";

const src = { authority: "TRW & Co", url: "https://example.org/act" };
const law = (id: string, extra: Partial<Law> = {}): Law => ({
  id, name: "Cyber Security Act 2026", section: "s25", summary: { bn: "ব", en: "e" }, maxPenalty: "Up to 2 years", status: "general", source: src, checkedOn: "2026-12-05", ...extra,
});

test("asks the plan per type with library codes, sends no story, keeps only sourced laws, dedupes", async () => {
  const bodies: unknown[] = [];
  const fake = (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    bodies.push(body);
    const laws = body.abuseCode === "leaked_image" ? [law("a"), law("hidden", { status: "missing_source", source: null })] : [law("a"), law("b")];
    return new Response(JSON.stringify({ laws }), { status: 200 });
  }) as typeof fetch;
  const out = await fetchLaws("http://x/", ["leaked", "sextortion"], { who: "other", age: "under18" }, 1000, fake);
  assert.deepEqual(bodies, [
    { abuseCode: "leaked_image", who: "other", age: "under18" },
    { abuseCode: "sextortion", who: "other", age: "under18" },
  ]);
  assert.deepEqual(out.map((l) => l.id), ["a", "b"]);
});

test("a failing or slow gateway yields no laws instead of an error", async () => {
  const down = (async () => new Response("", { status: 503 })) as typeof fetch;
  assert.deepEqual(await fetchLaws("http://x", ["hacked"], {}, 1000, down), []);
  const hang = ((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal?.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))))) as typeof fetch;
  assert.deepEqual(await fetchLaws("http://x", ["hacked"], {}, 20, hang), []);
});

test("drops malformed rows and non-web source links from a hostile gateway", async () => {
  const bad = [
    law("js", { source: { authority: "x", url: "javascript:alert(1)" } }),
    law("nosummary", { summary: undefined as unknown as Law["summary"] }),
    law("halfsummary", { summary: { bn: "ব" } as Law["summary"] }),
    law("objpenalty", { maxPenalty: { x: 1 } as unknown as string }),
    law("objdate", { checkedOn: {} as unknown as string }),
    law("objauthority", { source: { authority: { bn: {} } as unknown as string, url: "https://a.org" } }),
    null as unknown as Law,
    law("ok"),
  ];
  const fake = (async () => new Response(JSON.stringify({ laws: bad }), { status: 200 })) as typeof fetch;
  const out = await fetchLaws("http://x", ["sextortion"], {}, 1000, fake);
  assert.deepEqual(out.map((l) => l.id), ["ok"]);
});
