import assert from "node:assert/strict";
import { test } from "node:test";
import { maybeIdentifier, scrubPII } from "../pii.ts";

test("scrubs Bangladeshi phone numbers in many shapes", () => {
  for (const s of ["call 01712345678 now", "+8801712345678", "880 1712-345678", "০১৭১২৩৪৫৬৭৮ নম্বরে", "017 1234 5678"]) {
    const r = scrubPII(s);
    assert.ok(r.found.includes("phone"), s);
    assert.ok(!/\d{6}/.test(r.text.replace(/[০-৯]/g, "9")), `digits left in: ${r.text}`);
  }
});

test("scrubs emails, urls, handles and NID-like numbers", () => {
  const r = scrubPII("mail me at a.b@example.com, see https://fb.com/x and www.site.bd, @some_user, NID 1234567890123");
  assert.deepEqual(new Set(r.found), new Set(["email", "url", "handle", "id"]));
  assert.ok(!r.text.includes("example.com"));
  assert.ok(!r.text.includes("fb.com"));
  assert.ok(!r.text.includes("@some_user"));
  assert.ok(!r.text.includes("1234567890123"));
});

test("leaves ordinary Bangla and English sentences untouched", () => {
  for (const s of ["কেউ আমার ছবি দিয়ে ব্ল্যাকমেইল করছে।", "আমি ২০ বছর বয়সী, গত ৩ দিন ধরে ভয় পাচ্ছি", "Someone is threatening me online.", "o amar chobi diye taka chaitese"]) {
    const r = scrubPII(s);
    assert.equal(r.text, s);
    assert.deepEqual(r.found, []);
  }
});

test("ambiguous short digit runs are not rewritten, only flagged", () => {
  const s = "সে ৫০০০০ টাকা চাইছে";
  assert.equal(scrubPII(s).text, s);
  assert.equal(maybeIdentifier(s), true);
  assert.equal(maybeIdentifier("কোনো সংখ্যা নেই"), false);
});
