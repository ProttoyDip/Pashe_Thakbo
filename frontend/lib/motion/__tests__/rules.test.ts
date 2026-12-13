import assert from "node:assert/strict";
import { test } from "node:test";
import { headingDelay, hideUntilSeen } from "../rules.ts";

test("only elements below the fold start hidden; on screen or already scrolled past stay shown", () => {
  const vh = 740;
  assert.equal(hideUntilSeen(2000, 2300, vh), true); // below the fold
  assert.equal(hideUntilSeen(100, 400, vh), false); // on screen
  assert.equal(hideUntilSeen(800, 1100, vh), false); // close to the fold
  assert.equal(hideUntilSeen(-900, -600, vh), false); // above the viewport (deep link, restored scroll)
  assert.equal(hideUntilSeen(-300, 0, vh), false); // its bottom edge exactly at the top
});

test("heading delay: ms to seconds, capped at the 300 ms reveal cap", () => {
  assert.equal(headingDelay(0), 0);
  assert.equal(headingDelay(120), 0.12);
  assert.equal(headingDelay(300), 0.3);
  assert.equal(headingDelay(2000), 0.3);
  assert.equal(headingDelay(-50), 0);
});
