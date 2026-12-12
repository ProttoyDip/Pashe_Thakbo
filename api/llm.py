"""OpenAI-compatible chat client with a provider chain. Keys come only from the environment and are never logged.

Chain (first that answers wins; any error falls through, and if all fail the agent uses its template replies):
  1. LLM_BASE_URL / LLM_API_KEY (or NVIDIA_API_KEY) / LLM_MODEL       default NVIDIA NIM, nemotron-3-ultra
  2. same endpoint, LLM_FALLBACK_MODEL                                 default nemotron-3.5-lightning
  3. XPL_BASE_URL / XPL_API_KEY / XPL_MODEL (only if XPL_MODEL is set)
"""
import time

import httpx

from api.library import HTTP, env

NVIDIA = "https://integrate.api.nvidia.com/v1"
# ultra first: in a 4-turn Bangla check (8 Dec) it had 0 stray non-Bangla characters vs 6 for lightning, at 8.7-8.9 s vs 7.7-9.5 s
DEFAULT_MODEL = "nvidia/nemotron-3-ultra-550b-a55b"
FALLBACK_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"


NET_DOWN_S = 60  # after a connection failure (Wi-Fi gone) skip the LLM for this long: the template answers at once
_down_until = 0.0


class LLMUnavailable(Exception):
    pass


def providers() -> list[tuple[str, str, str]]:
    out = []
    key = env("LLM_API_KEY") or env("NVIDIA_API_KEY")
    if key:
        base = env("LLM_BASE_URL") or NVIDIA
        for m in dict.fromkeys(m for m in (env("LLM_MODEL") or DEFAULT_MODEL, env("LLM_FALLBACK_MODEL") or FALLBACK_MODEL) if m):
            out.append((base, key, m))
    if env("XPL_API_KEY") and env("XPL_MODEL"):
        out.append((env("XPL_BASE_URL") or "https://api.experientiallabs.ai/v1", env("XPL_API_KEY"), env("XPL_MODEL")))
    return out


def enabled() -> bool:
    return env("LLM_DISABLED") != "1" and bool(providers()) and time.time() >= _down_until


def complete(messages: list, tools: list | None = None, timeout: float = 20,
             deadline: float | None = None) -> tuple[dict, str]:
    """Returns (assistant message, model). Raises LLMUnavailable with only the error class names.
    `deadline` (time.time() value) bounds the whole chain: each provider gets only what is left of it."""
    global _down_until
    errors = []
    for base, key, model in providers():
        if deadline is not None:
            timeout = deadline - time.time()
            if timeout < 1:
                errors.append("budget spent")
                break
        body = {"model": model, "messages": messages, "temperature": 0.2, "max_tokens": 700}
        if tools:
            body["tools"] = tools
        try:
            r = HTTP.post(f"{base.rstrip('/')}/chat/completions", json=body,
                           timeout=httpx.Timeout(timeout, connect=min(3.0, timeout)),
                           headers={"Authorization": f"Bearer {key}"})
            r.raise_for_status()
            return r.json()["choices"][0]["message"], model
        except (httpx.ConnectError, httpx.ConnectTimeout, httpx.ProxyError) as e:
            # no network: the other providers are unreachable too, so stop here and let the template answer
            _down_until = time.time() + NET_DOWN_S
            errors.append(f"{model}:{type(e).__name__}")
            break
        except (httpx.HTTPError, KeyError, IndexError, ValueError) as e:
            errors.append(f"{model}:{type(e).__name__}")  # never the response body: it can echo user text
    raise LLMUnavailable(", ".join(errors) or "no provider configured")
