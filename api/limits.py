"""Rate limits in memory (one worker), sliding 60 s window. Danger replies are never limited: the chat route checks
for danger before it calls hit(), and the agent answers danger turns without an LLM call.

Per minute, from the environment (default):
  RL_CHAT (20)          chat turns per IP and per session
  RL_CLASSIFY (30)      per IP
  RL_COMPLAINT (5)      per IP
  RL_SESSION (10)       new sessions per IP
  RL_DELETE (30)        "Delete chat" calls per IP
  RL_LLM_GLOBAL (60)    LLM turns for everyone (spend cap); past it the template answers, nobody is refused
  RL_BUMP_GLOBAL (300)  anonymous count calls per event name; past it the count is skipped
No global cap on new sessions: one client could use it to lock everyone out. A flood only evicts the oldest
sessions (agent.MAX_SESSIONS); those users get 404 and the frontend makes a new one.

Client IP behind a proxy (TRUST_PROXY):
  unset/0       the socket address; when that is 127.0.0.1/::1 (the local Next.js proxy and ngrok, docs/LOCAL_DEPLOY.md),
                the right-most public X-Forwarded-For hop instead
  cloudflare    CF-Connecting-IP (set by Cloudflare's edge, which overwrites any value a client sends)
  xff           the LAST X-Forwarded-For hop, the one the proxy in front of us appended (HF Spaces). Earlier hops
                are written by the client and can be faked, so they are never used.
Public link (Vercel -> ngrok -> this laptop, docs/LOCAL_DEPLOY.md): the Vercel proxy sends X-Client-IP with
X-Proxy-Secret. X-Client-IP is used only when that secret equals PROXY_SECRET (constant-time compare); a wrong or
missing secret falls through to the rules above.
"""
import hmac
import ipaddress
import os
import threading
import time
from collections import deque

WINDOW = 60
SWEEP_EVERY = 30  # seconds between drops of idle keys
DEFAULTS = {"chat": 20, "story": 20, "classify": 30, "complaint": 5, "session": 10, "delete": 30, "voice": 10, "evidence": 20, "bystander": 20, "coach": 30, "case": 10, "llm_global": 60,
            "bump_global": 300}
MESSAGE = {"bn": "অল্প সময়ে অনেকগুলো অনুরোধ এসেছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন। আপনি বিপদে থাকলে নিচের নম্বরে এখনই ফোন করুন।",
           "en": "Too many requests in a short time. Please wait a minute and try again. If you are in danger, call a number below now."}
_hits: dict[tuple, deque] = {}
_lock = threading.Lock()
_swept = 0.0


def limit(kind: str) -> int:
    try:
        return int(os.environ.get(f"RL_{kind.upper()}", "") or DEFAULTS[kind])
    except ValueError:
        return DEFAULTS[kind]


def _public_hop(xff: str) -> str:
    """Right-most X-Forwarded-For hop that is a public address (our own proxies append on the right)."""
    for hop in reversed(xff.split(",")):
        try:
            ip = ipaddress.ip_address(hop.strip())
        except ValueError:
            continue
        if not (ip.is_loopback or ip.is_private):
            return hop
    return ""


def _from_our_proxy(h) -> bool:
    secret = os.environ.get("PROXY_SECRET", "")
    return bool(secret) and hmac.compare_digest(h.get("x-proxy-secret", "").encode(), secret.encode())


def client_ip(request) -> str:
    mode, h = os.environ.get("TRUST_PROXY", "").strip().lower(), request.headers
    peer = request.client.host if request.client else ""
    raw = (h.get("x-client-ip", "") if _from_our_proxy(h) else
           h.get("cf-connecting-ip", "") if mode == "cloudflare" else
           h.get("x-forwarded-for", "").split(",")[-1] if mode == "xff" else
           # local deploy: Next.js (and ngrok) on this machine forward for the phone; any other peer's header is ignored
           _public_hop(h.get("x-forwarded-for", "")) if peer in ("127.0.0.1", "::1") else "")
    try:
        ip = ipaddress.ip_address(raw.strip())  # a header value that is not an IP never becomes a limit key
        return str(ipaddress.ip_network(f"{ip}/64", strict=False)) if ip.version == 6 else str(ip)  # one IPv6 user = a /64
    except ValueError:
        return request.client.host if request.client else "unknown"


def hit(kind: str, *keys: str) -> int | None:
    """Count one request against every key. Returns seconds to wait if any key is over the limit (and then counts
    nothing, so retries never extend a block), else None."""
    global _swept
    now, cap = time.time(), limit(kind)
    with _lock:
        if now - _swept > SWEEP_EVERY:
            for k in [k for k, q in _hits.items() if not q or now - q[-1] > WINDOW]:
                del _hits[k]
            _swept = now
        qs = [_hits.setdefault((kind, k), deque()) for k in keys]
        for q in qs:
            while q and now - q[0] > WINDOW:
                q.popleft()
        full = [q for q in qs if len(q) >= cap]
        if full:  # a cap of 0 blocks everything: empty queues wait the whole window
            return max(1, int(WINDOW - (now - min((q[0] for q in full if q), default=now))) + 1)
        for q in qs:
            q.append(now)
        return None


def reset() -> None:
    global _swept
    with _lock:
        _hits.clear()
        _swept = 0.0
