/**
 * /api/chat streams. The generic /api rewrite (next.config.ts) goes through Next's gzip, which holds an SSE reply
 * until it ends, so this one route pipes the upstream body itself. The body is read whole and sent with its
 * Content-Length (the API answers 413 to a streamed request body). Nothing is logged or stored here.
 */
const API_ORIGIN = (process.env.API_ORIGIN || "http://127.0.0.1:8081").replace(/\/+$/, "");

const MAX_BODY = 1_000_000; // the API's own cap; checked here so a huge or streamed body is never read into memory

export async function POST(req: Request): Promise<Response> {
  const len = Number(req.headers.get("content-length"));
  if (!len || len > MAX_BODY) return new Response(null, { status: 413 });
  const fwd = req.headers.get("x-forwarded-for"); // set by ngrok: the API rate-limits per phone, not per laptop
  let up: Response;
  try {
    up = await fetch(`${API_ORIGIN}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(fwd ? { "X-Forwarded-For": fwd } : {}) },
      body: await req.text(),
      cache: "no-store",
      signal: req.signal,
    });
  } catch {
    return new Response(null, { status: 502 }); // the client shows its "can't reach the service" text with the numbers
  }
  const headers = new Headers({
    "Content-Type": up.headers.get("content-type") ?? "text/event-stream",
    "Cache-Control": "no-cache, no-transform", // no-transform: the compression layer leaves the stream alone
    "X-Accel-Buffering": "no",
  });
  const retry = up.headers.get("retry-after");
  if (retry) headers.set("Retry-After", retry);
  return new Response(up.body, { status: up.status, headers });
}
