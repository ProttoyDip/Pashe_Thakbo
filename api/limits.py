"""Per-IP and per-session rate limits, in memory (one worker), sliding 60 s window.

Limits per minute come from the environment: RL_CHAT (20), RL_CLASSIFY (30), RL_COMPLAINT (5), RL_SESSION (10).
Danger replies are never limited: the chat route checks for danger before it calls hit().
Behind a proxy (HF Space, Cloudflare tunnel) set TRUST_PROXY=1 so the client IP comes from CF-Connecting-IP or the
first X-Forwarded-For hop; otherwise every user would share the proxy's address.
"""
import os
import threading
import time
from collections import deque

WINDOW = 60
DEFAULTS = {"chat": 20, "classify": 30, "complaint": 5, "session": 10}
MESSAGE = {"bn": "অল্প সময়ে অনেকগুলো অনুরোধ এসেছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন। আপনি বিপদে থাকলে নিচের নম্বরে এখনই ফোন করুন।",
           "en": "Too many requests in a short time. Please wait a minute and try again. If you are in danger, call a number below now."}
_hits: dict[tuple, deque] = {}
_lock = threading.Lock()
_calls = 0


def limit(kind: str) -> int:
    try:
        return int(os.environ.get(f"RL_{kind.upper()}", "") or DEFAULTS[kind])
    except ValueError:
        return DEFAULTS[kind]


def client_ip(request) -> str:
    h = request.headers
    if os.environ.get("TRUST_PROXY") == "1":
        ip = h.get("cf-connecting-ip") or h.get("x-forwarded-for", "").split(",")[0].strip()
        if ip:
            return ip
    return request.client.host if request.client else "unknown"


def hit(kind: str, *keys: str) -> int | None:
    """Count one request against every key (ip, session...). Returns seconds to wait if any key is over its limit
    (and then counts nothing), else None."""
    global _calls
    now, cap = time.time(), limit(kind)
    with _lock:
        _calls += 1
        if _calls % 1000 == 0:  # drop idle keys so the table stays small
            for k in [k for k, q in _hits.items() if not q or now - q[-1] > WINDOW]:
                del _hits[k]
        qs = [_hits.setdefault((kind, k), deque()) for k in keys]
        for q in qs:
            while q and now - q[0] > WINDOW:
                q.popleft()
        full = [q for q in qs if len(q) >= cap]
        if full:
            return max(1, int(WINDOW - (now - min(q[0] for q in full))) + 1)
        for q in qs:
            q.append(now)
        return None


def reset() -> None:
    with _lock:
        _hits.clear()
