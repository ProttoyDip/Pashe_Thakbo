import assert from "node:assert/strict";
import { test } from "node:test";
import { metaFor, pageMeta, SITE, titleFor } from "../../pageMeta.ts";

test("the tab title is the site name only on every route, in both languages", () => {
  assert.equal(titleFor("bn"), "পাশে থাকবো");
  assert.equal(titleFor("en"), "Pashe Thakbo");
  for (const [path, e] of Object.entries(pageMeta)) {
    const title = (metaFor(path).title as { absolute: string }).absolute;
    assert.equal(title, SITE.bn, path);
    for (const t of [title, titleFor("bn"), titleFor("en")]) {
      assert.ok(!t.includes(e.bn) && !t.includes(e.en), `${path}: the tab shows its page name`);
    }
  }
});

test("link previews keep the page name and description", () => {
  const m = metaFor("/legal");
  assert.equal((m.openGraph as { title: string }).title, "আইন ও অধিকার | পাশে থাকবো");
  assert.ok(m.description?.includes("Your rights under Bangladeshi law"));
});
