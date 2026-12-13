/**
 * Server side of the same-origin /api proxy (app/api/chat/route.ts, app/api/[...path]/route.ts).
 *
 * Two hops in the public setup (docs/LOCAL_DEPLOY.md, "Public link (Vercel)"):
 *   phone -> Vercel (this code, VERCEL=1) -> ngrok -> laptop Next.js (this code again) -> API on 127.0.0.1
 * On Vercel the proxy names the phone: X-Client-IP = left-most X-Forwarded-For (Vercel's edge writes it), signed with
 * X-Proxy-Secret. On the laptop those two are passed along untouched and the API checks the secret (api/limits.py);
 * the laptop never writes X-Client-IP itself, because a phone talking to ngrok directly controls X-Forwarded-For.
 * Nothing here logs or stores a body, a header value or a URL.
 */

export const API_ORIGIN = (process.env.API_ORIGIN || "http://127.0.0.1:8081").replace(/\/+$/, "");

type Env = Record<string, string | undefined>;

const PASS = ["x-proxy-secret", "x-client-ip", "x-forwarded-for"] as const;

export function upstreamHeaders(req: Request, env: Env = process.env): Record<string, string> {
  const out: Record<string, string> = { "ngrok-skip-browser-warning": "1" };
  const ct = req.headers.get("content-type");
  if (ct) out["Content-Type"] = ct;
  if (env.VERCEL && env.PROXY_SECRET) {
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    out["X-Proxy-Secret"] = env.PROXY_SECRET;
    if (ip) out["X-Client-IP"] = ip;
  } else {
    for (const k of PASS) {
      const v = req.headers.get(k);
      if (v) out[k] = v;
    }
  }
  return out;
}

/** The laptop or the tunnel is down: ngrok answers its own error page (ngrok-error-code) or the fetch fails.
 * On Vercel the laptop's own offline() 503 counts too (only the API is stopped), so the banner shows there as well. */
export function upstreamDown(res: Response): boolean {
  return res.headers.has("ngrok-error-code") || res.status === 502 || res.status === 504
    || (res.status === 503 && res.headers.get("x-upstream") === "offline");
}

/** 503 that the browser client shows as "can't reach the service" + the offline banner. */
export const offline = () => new Response(null, { status: 503, headers: { "X-Upstream": "offline", "Cache-Control": "no-store" } });
