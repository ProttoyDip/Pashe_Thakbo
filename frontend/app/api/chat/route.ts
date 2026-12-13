/**
 * /api/chat streams. A generic proxy response goes through Next's gzip, which holds an SSE reply until it ends, so
 * this route pipes the upstream body itself, uncompressed. The body is read whole and sent with its Content-Length
 * (the API answers 413 to a streamed request body). Headers: lib/api/upstream.ts. Nothing is logged or stored here.
 */
import { API_ORIGIN, offline, upstreamDown, upstreamHeaders } from "@/lib/api/upstream";

const MAX_BODY = 1_000_000; // the API's own cap; checked here so a huge or streamed body is never read into memory

export async function POST(req: Request): Promise<Response> {
  const len = Number(req.headers.get("content-length"));
  if (!len || len > MAX_BODY) return new Response(null, { status: 413 });
  let up: Response;
  try {
    up = await fetch(`${API_ORIGIN}/api/chat`, { method: "POST", headers: upstreamHeaders(req), body: await req.text(), cache: "no-store", signal: req.signal });
  } catch {
    return offline(); // the client shows its "can't reach the service" text with the numbers
  }
  if (upstreamDown(up)) return offline();
  const headers = new Headers({
    "Content-Type": up.headers.get("content-type") ?? "text/event-stream",
    "Cache-Control": "no-cache, no-transform", // no-transform: the compression layer leaves the stream alone
    "X-Accel-Buffering": "no",
  });
  const retry = up.headers.get("retry-after");
  if (retry) headers.set("Retry-After", retry);
  return new Response(up.body, { status: up.status, headers });
}
