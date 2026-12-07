import assert from "node:assert/strict";
import { test } from "node:test";
import { coach, script } from "../coach.ts";

test("blaming replies get a gentle correction with a better phrase", () => {
  for (const s of ["তুমি কেন ছবি পাঠিয়েছিলে?", "ফোন দাও, আমি দেখছি।", "লোকে কী বলবে?", "আগেই বলেছিলাম সাবধান থাকতে।", "এটা তোমার দোষ", "Why did you send it?"]) {
    const f = coach(s, 0);
    assert.equal(f.tone, "try", s);
    assert.ok(f.better, s);
  }
});

test("supportive replies are praised; 'not your fault' is not treated as blame", () => {
  for (const s of ["এটা তোমার দোষ নয়।", "তুমি বলেছ বলে আমি খুশি।", "আমরা একসাথে ঠিক করব।", "It's not your fault, I believe you."]) {
    assert.equal(coach(s, 1).tone, "good", s);
  }
});

test("other replies get a neutral nudge; every scripted option is classified as intended", () => {
  assert.equal(coach("আচ্ছা", 0).tone, "neutral");
  for (const step of script) {
    assert.equal(coach(step.options[0].bn, 0).tone, "good", step.options[0].bn);
    assert.equal(coach(step.options[1].bn, 0).tone, "try", step.options[1].bn);
  }
});
