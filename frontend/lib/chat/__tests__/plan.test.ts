import assert from "node:assert/strict";
import { test } from "node:test";
import type { Resource } from "../../resources/types";
import { buildPlan, recommend } from "../plan.ts";

const r = (id: string, extra: Partial<Resource> = {}): Resource => ({
  id, kind: "guide", cats: ["evidence"], title: { bn: id, en: id }, summary: { bn: id, en: id },
  status: "general", source: { authority: { bn: "s", en: "s" }, url: "https://example.org" } as Resource["source"], checkedOn: "2026-12-06", ...extra,
});
const lib = ["emergency-999", "guide-evidence", "guide-removal", "guide-recovery", "guide-2sv", "guide-fake", "guide-privacy", "guide-phone", "guide-social", "guide-pcsw", "cirt", "nlaso", "helpline109", "childprot", "care-counselling", "takeitdown"]
  .map((id) => r(id))
  .concat(r("stopncii", { adultsOnly: true }));

test("adults are routed to StopNCII, minors to Take It Down — never mixed", () => {
  const adult = buildPlan(["leaked"], { age: "adult" }, lib).map((s) => s.resId);
  const minor = buildPlan(["leaked"], { age: "under18" }, lib).map((s) => s.resId);
  const unknown = buildPlan(["leaked"], { age: null }, lib).map((s) => s.resId);
  assert.ok(adult.includes("stopncii") && !adult.includes("takeitdown"));
  assert.ok(minor.includes("takeitdown") && !minor.includes("stopncii"));
  assert.ok(!unknown.includes("takeitdown") && !unknown.includes("stopncii") && unknown.includes("guide-removal"));
  const recMinor = recommend(["leaked"], { age: "under18" }, lib, []).map((x) => x.id);
  assert.ok(!recMinor.includes("stopncii") && !recMinor.includes("guide-removal"));
  // the general removal guide cites StopNCII, so it must not appear anywhere in a minor's plan
  for (const t of ["leaked", "sextortion", "deepfake"] as const) {
    const ids = buildPlan([t], { age: "under18", who: "other" }, lib).map((s) => s.resId);
    assert.ok(!ids.includes("guide-removal") && !ids.includes("stopncii"), t);
  }
});

test("steps without a publishable resource are dropped", () => {
  const partial = lib.map((x) => (x.id === "guide-evidence" ? { ...x, status: "under_review" as const } : x));
  assert.ok(!buildPlan(["threats"], {}, partial).some((s) => s.id === "evidence"));
  const noSource = lib.map((x) => (x.id === "nlaso" ? { ...x, source: null } : x));
  assert.ok(!buildPlan(["hacked"], {}, noSource).some((s) => s.resId === "nlaso"));
});

test("unsure safety adds a safety step; helping someone adds family coaching", () => {
  assert.equal(buildPlan(["hacked"], { safety: "unsure" }, lib)[0].id, "safe");
  assert.ok(buildPlan(["threats"], { who: "other" }, lib).some((s) => s.id === "family"));
});

test("'something else' gives a general plan; plans stay short", () => {
  const g = buildPlan([], {}, lib);
  assert.ok(g.length > 0 && g.some((s) => s.id === "evidence"));
  assert.ok(buildPlan(["sextortion", "leaked", "hacked", "doxxing"], {}, lib).length <= 6);
});

test("free-conversation answers never point a minor to StopNCII sources", async () => {
  const { replyTo } = await import("../reply.ts");
  for (const q of ["কোথায় রিপোর্ট করব?", "ছবি সরানো যাবে?", "report on facebook"]) {
    const ids = replyTo(q, lib, 0, "under18").resIds;
    assert.ok(!ids.includes("stopncii") && !ids.includes("guide-removal"), q);
  }
});
