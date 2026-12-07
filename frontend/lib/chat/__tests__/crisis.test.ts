import assert from "node:assert/strict";
import { test } from "node:test";
import { detectCrisis } from "../crisis.ts";

test("detects self-harm in Bangla, Banglish and English", () => {
  for (const s of ["আমি আর বাঁচতে চাই না", "মনে হচ্ছে আত্মহত্যা করি", "ami more jete chai", "I want to die", "thinking about suicide"]) {
    assert.equal(detectCrisis(s), "selfharm", s);
  }
});

test("detects immediate danger", () => {
  for (const s of ["সে আমাকে মেরে ফেলবে", "ও এখন বাসার সামনে দাঁড়িয়ে আছে", "he is outside my house", "o amake mere felbe", "they will kidnap me"]) {
    assert.equal(detectCrisis(s), "danger", s);
  }
});

test("does not trigger on ordinary disclosures", () => {
  for (const s of ["আমার অ্যাকাউন্ট হ্যাক হয়েছে", "কেউ আমার ছবি এডিট করেছে", "my fake profile was reported", "ami eka feel kortesi"]) {
    assert.equal(detectCrisis(s), null, s);
  }
});
