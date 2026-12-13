import assert from "node:assert/strict";
import { test } from "node:test";
import { upstreamDown, upstreamHeaders } from "../upstream.ts";

const req = (h: Record<string, string>) => new Request("http://x/api/chat", { method: "POST", headers: h, body: "{}" });

test("on Vercel: skip header, secret, left-most X-Forwarded-For as X-Client-IP; client-sent values are replaced", () => {
  const h = upstreamHeaders(req({ "content-type": "application/json", "x-forwarded-for": "8.8.4.4, 10.0.0.1", "x-proxy-secret": "guess", "x-client-ip": "9.9.9.9" }), { VERCEL: "1", PROXY_SECRET: "s" });
  assert.deepEqual(h, { "ngrok-skip-browser-warning": "1", "Content-Type": "application/json", "X-Proxy-Secret": "s", "X-Client-IP": "8.8.4.4" });
});

test("on the laptop: passes the public proxy's headers through and never writes X-Client-IP itself", () => {
  const h = upstreamHeaders(req({ "x-forwarded-for": "8.8.4.4", "x-proxy-secret": "s", "x-client-ip": "1.0.0.1" }), { PROXY_SECRET: "s" });
  assert.deepEqual(h, { "ngrok-skip-browser-warning": "1", "Content-Type": "text/plain;charset=UTF-8", "x-proxy-secret": "s", "x-client-ip": "1.0.0.1", "x-forwarded-for": "8.8.4.4" });
  assert.equal(upstreamHeaders(req({ "x-forwarded-for": "8.8.4.4" }), {})["x-client-ip"], undefined);
});

test("ngrok's own error page or a 502/504 counts as the laptop being down", () => {
  assert.equal(upstreamDown(new Response(null, { status: 404, headers: { "ngrok-error-code": "ERR_NGROK_3200" } })), true);
  assert.equal(upstreamDown(new Response(null, { status: 502 })), true);
  assert.equal(upstreamDown(new Response(null, { status: 404 })), false);
  // only the API stopped: the laptop's proxy answers 503 X-Upstream: offline, which the Vercel hop must pass on as offline
  assert.equal(upstreamDown(new Response(null, { status: 503, headers: { "X-Upstream": "offline" } })), true);
  assert.equal(upstreamDown(new Response(null, { status: 503 })), false);
});
