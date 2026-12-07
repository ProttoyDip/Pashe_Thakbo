import { test } from "node:test";
import assert from "node:assert/strict";
import { ageGroups, buildTakedownPlan, harmTypes, hashServiceFor, resourceIds, type AgeGroup } from "../rules.ts";
import { exportNames, isNoReply, moveTicket, toCsv, DAY, type Ticket, type ExportLabels } from "../tracker.ts";

const placesSets = [[], ["facebook"], ["google"], ["facebook", "google", "website", "imo"]];

test("under 18 or unknown age never yields StopNCII, for any harm type or place", () => {
  for (const age of ["minor", "unknown", null] as (AgeGroup | null)[]) {
    for (const type of harmTypes) {
      for (const platforms of placesSets) {
        const ids = resourceIds(buildTakedownPlan({ type, platforms, age }));
        assert.ok(!ids.includes("stopncii"), `${type}/${age}/${platforms.join("+")}`);
      }
    }
  }
  assert.equal(hashServiceFor("minor"), "takeitdown");
  assert.equal(hashServiceFor("unknown"), "takeitdown");
  assert.equal(hashServiceFor(null), "takeitdown");
});

test("intimate images: adults get StopNCII; under 18 / unknown get Take It Down + child helpline + PCSW", () => {
  const adult = resourceIds(buildTakedownPlan({ type: "intimate", platforms: [], age: "adult" }));
  assert.ok(adult.includes("stopncii"));
  assert.ok(!adult.includes("takeitdown"));
  for (const age of ["minor", "unknown"] as const) {
    const ids = resourceIds(buildTakedownPlan({ type: "intimate", platforms: [], age }));
    for (const id of ["takeitdown", "childprot", "pcsw"]) assert.ok(ids.includes(id), `${age} → ${id}`);
  }
});

test("under 18 / unknown with image harm: evidence is links and accounts only", () => {
  for (const age of ["minor", "unknown"] as const) {
    for (const type of ["intimate", "deepfake"] as const) {
      const ev = buildTakedownPlan({ type, platforms: [], age }).find((s) => s.kind === "evidence");
      assert.ok(ev && ev.kind === "evidence" && ev.variant === "linksOnly");
    }
  }
  const ev = buildTakedownPlan({ type: "intimate", platforms: [], age: "adult" }).find((s) => s.kind === "evidence");
  assert.ok(ev && ev.kind === "evidence" && ev.variant === "standard");
});

test("the Google step appears only when Google is selected", () => {
  for (const type of harmTypes) {
    for (const age of ageGroups) {
      const without = buildTakedownPlan({ type, platforms: ["facebook"], age });
      assert.ok(!without.some((s) => s.kind === "pending" && s.id === "google"));
      const withG = buildTakedownPlan({ type, platforms: ["google"], age });
      assert.equal(withG.filter((s) => s.kind === "pending" && s.id === "google").length, 1);
    }
  }
});

test("deepfake adds the manipulated-content step; other types do not", () => {
  for (const type of harmTypes) {
    const has = buildTakedownPlan({ type, platforms: [], age: "adult" }).some((s) => s.kind === "manipulated");
    assert.equal(has, type === "deepfake", type);
  }
});

test("plan basics: evidence comes before reporting, ends with the not-removed step, no duplicates", () => {
  const plan = buildTakedownPlan({ type: "fake", platforms: ["facebook", "facebook", "instagram"], age: "adult" });
  assert.equal(plan[0].kind, "evidence");
  assert.equal(plan[plan.length - 1].kind, "notRemoved");
  assert.equal(new Set(plan.map((s) => s.key)).size, plan.length);
  assert.equal(plan.filter((s) => s.kind === "platform" && s.id === "facebook").length, 1);
  const hacked = buildTakedownPlan({ type: "hacked", platforms: [], age: "adult" });
  assert.equal(hacked[0].kind === "resource" && hacked[0].id, "guide-recovery");
  assert.deepEqual(buildTakedownPlan({ type: null, platforms: ["google"], age: "adult" }), []);
});

/* ------------------------------------------------------------ tracker */

const labels: ExportLabels = { place: "Place", link: "Link", note: "Note", stage: "Stage", reported: "Reported", removed: "Removed", stageNames: { found: "Found", reported: "Reported", removed: "Removed" } };
const base: Ticket = { id: 1, place: "Facebook", link: "", note: "", stage: "found", createdAt: 0, reportedAt: null, removedAt: null };

test("tracker: moving records dates, 'no reply' after 7 days of being reported", () => {
  const r = moveTicket(base, "reported", 1000);
  assert.equal(r.reportedAt, 1000);
  assert.equal(isNoReply(r, 1000 + 6 * DAY), false);
  assert.equal(isNoReply(r, 1000 + 7 * DAY), true);
  const done = moveTicket(r, "removed", 2000);
  assert.equal(done.reportedAt, 1000);
  assert.equal(done.removedAt, 2000);
  assert.equal(isNoReply(done, 1000 + 30 * DAY), false);
  assert.equal(moveTicket(done, "found", 3000).reportedAt, null);
});

test("tracker: CSV neutralises formulas; file names are neutral", () => {
  const csv = toCsv([{ ...base, note: "=HYPERLINK(\"x\")" }], labels);
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  for (const n of Object.values(exportNames)) assert.match(n, /^(notes|list)\.(csv|txt)$/);
});
