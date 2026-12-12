import assert from "node:assert/strict";
import { test } from "node:test";
import { isLocalRequest } from "../local.ts";

const req = (h: Record<string, string>) => new Headers(h);

test("the laptop itself is local", () => {
  assert.ok(isLocalRequest(req({ host: "localhost:3000" })));
  assert.ok(isLocalRequest(req({ host: "127.0.0.1:3000", "x-forwarded-for": "127.0.0.1" })));
  assert.ok(isLocalRequest(req({ host: "localhost:3000", "x-forwarded-for": "::1", "x-forwarded-host": "localhost:3000" })));
});

test("anything through the tunnel or with a remote hop is not", () => {
  assert.ok(!isLocalRequest(req({ host: "untempered-margarita-voluntarily.ngrok-free.dev", "x-forwarded-for": "8.8.4.4" })));
  assert.ok(!isLocalRequest(req({ host: "localhost:3000", "x-forwarded-for": "8.8.4.4" })));
  assert.ok(!isLocalRequest(req({ host: "localhost:3000", "x-forwarded-for": "127.0.0.1, 1.0.0.1" })));
  assert.ok(!isLocalRequest(req({ host: "localhost:3000", "x-forwarded-host": "x.ngrok-free.dev" })));
  assert.ok(!isLocalRequest(req({ host: "192.168.1.5:3000" })));
  assert.ok(!isLocalRequest(req({})));
});
