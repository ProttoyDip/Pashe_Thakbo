import assert from "node:assert/strict";
import { test } from "node:test";
import { fingerprintArcs } from "../fingerprint.ts";
import { toCsv, toText, type LogEntry } from "../log.ts";
import { crc32, makeZip, safeNames } from "../zip.ts";

const h1 = "a".repeat(64);
const h2 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

test("fingerprint pattern is deterministic and differs between hashes", () => {
  assert.deepEqual(fingerprintArcs(h2), fingerprintArcs(h2));
  assert.notDeepEqual(fingerprintArcs(h1), fingerprintArcs(h2));
  assert.ok(fingerprintArcs(h2).every((a) => /^M[\d.-]+ [\d.-]+A/.test(a.d)));
});

test("crc32 matches the standard value", () => {
  assert.equal(crc32(new TextEncoder().encode("hello")), 0x3610a686);
});

test("zip has local headers, central directory and end record", () => {
  const z = makeZip([{ name: "প্রমাণ.txt", data: new TextEncoder().encode("hi") }, { name: "b.bin", data: new Uint8Array([1, 2, 3]) }]);
  const v = new DataView(z.buffer);
  assert.equal(v.getUint32(0, true), 0x04034b50);
  assert.equal(v.getUint32(z.length - 22, true), 0x06054b50);
  assert.equal(v.getUint16(z.length - 22 + 10, true), 2);
});

test("safe unique names inside the package", () => {
  assert.deepEqual(safeNames(["a/b.png", "a/b.png", "..x", ""]), ["a_b.png", "a_b (2).png", "x", "file"]);
});

test("csv escapes and keeps Bangla; text export lists hashes", () => {
  const e: LogEntry[] = [
    { id: "2", kind: "note", date: "2026-12-02", platform: "ফেসবুক", label: "হুমকি", note: 'বলেছে "ছড়াবে", কাল', },
    { id: "1", kind: "file", date: "2026-12-01", platform: "", label: "", note: "", fileName: "s.png", size: 10, hash: h2 },
  ];
  const csv = toCsv(e, ["date", "platform", "label", "note", "file", "size", "sha256"]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"বলেছে ""ছড়াবে"", কাল"'));
  assert.ok(csv.indexOf("2026-12-01") < csv.indexOf("2026-12-02"));
  assert.ok(toText(e, "t", "now", ["n"]).includes(`SHA-256: ${h2}`));
});
