/**
 * Every /api/* call except /api/chat (its own streaming route): forwards to the API with the headers from
 * lib/api/upstream.ts and pipes the reply back as it arrives. A POST body is read whole (capped) and sent with its
 * Content-Length; the API answers 413 to a streamed body. OPTIONS is forwarded so the API answers CORS itself
 * (the public page posts voice straight to the tunnel). Nothing is logged or stored here.
 */
import { API_ORIGIN, offline, upstreamDown, upstreamHeaders } from "@/lib/api/upstream";

const MAX_BODY = 10 * 1024 * 1024 + 64 * 1024; // the API's voice cap plus form overhead; the API checks its own caps
const KEEP = ["content-type", "retry-after", "cache-control", "vary", "access-control-allow-origin", "access-control-allow-methods", "access-control-allow-headers", "access-control-max-age"];
const CORS_IN = ["origin", "access-control-request-method", "access-control-request-headers"];
const NO_BODY = new Set([101, 204, 205, 304]);

async function forward(req: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await params;
  const target = `${API_ORIGIN}/api/${path.map(encodeURIComponent).join("/")}${new URL(req.url).search}`;
  let body: ArrayBuffer | undefined;
  if (req.method === "POST") {
    const len = Number(req.headers.get("content-length"));
    if (!len || len > MAX_BODY) return new Response(null, { status: 413 });
    body = await req.arrayBuffer();
  }
  const headers = upstreamHeaders(req);
  for (const k of CORS_IN) {
    const v = req.headers.get(k);
    if (v) headers[k] = v;
  }
  let up: Response;
  try {
    up = await fetch(target, { method: req.method, headers, body, cache: "no-store", redirect: "manual", signal: req.signal });
  } catch {
    return offline();
  }
  if (upstreamDown(up)) return offline();
  const out = new Headers();
  for (const k of KEEP) {
    const v = up.headers.get(k);
    if (v) out.set(k, v);
  }
  return new Response(NO_BODY.has(up.status) ? null : up.body, { status: up.status, headers: out });
}

export { forward as GET, forward as POST, forward as DELETE, forward as OPTIONS };
