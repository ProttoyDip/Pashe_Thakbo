"""The verified library: the only source of legal and helpline facts.

Reads the live Supabase tables with the ANON key (RLS public read, cached 10 min); if that is not configured or
fails, uses the committed export in db/seed/*.json (also used in MOCK mode, so mock data is real library data).
Rows are mapped to the frontend's lib/legal/types.ts shapes. Nothing here writes, except the opt-in anonymous
count (bump RPC, anon key, allowlisted event names only, never any text).
"""
import json
import os
import threading
import time
from pathlib import Path

import httpx

from api import limits

SEED = Path(__file__).resolve().parents[1] / "db" / "seed"
TABLES = {"abuse_types": "card_order", "sources": "id", "steps": "abuse_code,step_order,id", "laws": "abuse_code,id",
          "services": "id"}
TTL = 600
GAPS = ["legal_documents: no documents table in the library, /api/legal/documents returns []",
        "legal_faq: no FAQ table in the library, /api/legal/faq returns []"]
# event names only, never user text; db/migrations/20261208_bump_allowlist.sql must list exactly these (+ legacy 'visit')
COUNT_EVENTS = {"chat_turn", "danger_shown", "plan_shown", "complaint_drafted", "voice_transcribed", "evidence_logged",
                "bystander_turn", "selfcheck_done", "coach_turn", "case_built", "next_step_shown", "device_safety_shown"}
_cache: dict = {}
# one pooled client for every outbound call (Supabase, ml, LLM); thread-safe, keeps TLS connections alive
HTTP = httpx.Client(limits=httpx.Limits(max_connections=50, max_keepalive_connections=20))
_locks = {True: threading.Lock(), False: threading.Lock()}  # seed reads never wait behind a live refresh
TOPIC = {"leaked_image": "ncii", "fake_profile": "fake"}  # other library codes equal the frontend topic ids


def env(name: str) -> str:
    return os.environ.get(name, "").strip().strip('"').strip("'")


def _live() -> dict | None:
    url, key = env("SUPABASE_URL"), env("SUPABASE_ANON_KEY")
    if not url or not key:
        return None
    h = {"apikey": key, "Authorization": f"Bearer {key}"}
    out = {}
    for t, order in TABLES.items():
        r = HTTP.get(f"{url}/rest/v1/{t}", params={"select": "*", "order": order}, headers=h,
                     timeout=httpx.Timeout(8, connect=2))  # offline: fail in 2 s, then the seed library answers
        r.raise_for_status()
        out[t] = r.json()
    return out


def peek(offline: bool = False) -> dict | None:
    """The cached library, even if stale; never a network call."""
    hit = _cache.get(offline)
    return hit["lib"] if hit else None


def load(offline: bool = False) -> dict:
    """All library tables, active and not rejected rows only. `origin` is "supabase" or "seed"."""
    hit = _cache.get(offline)
    if hit and time.time() < hit["until"]:
        return hit["lib"]
    lock = _locks[offline]
    if hit:
        # stale: refresh in the background and serve the copy we have, so no visitor waits on a slow or dead network
        if lock.acquire(blocking=False):
            threading.Thread(target=_fill, args=(offline,), daemon=True).start()
        return hit["lib"]
    lock.acquire()
    hit = _cache.get(offline)
    if hit and time.time() < hit["until"]:  # filled while we waited on a cold cache
        lock.release()
        return hit["lib"]
    return _fill(offline)


def _fill(offline: bool) -> dict:
    """Fetch and cache the library; the caller holds the lock, which is released here."""
    lock = _locks[offline]
    try:
        data, origin = None, "seed"
        if not offline:
            try:
                data = _live()
            except (httpx.HTTPError, ValueError):
                data = None
            if data and not all(data.values()):
                data = None  # an empty table (RLS or key drift) must not replace the library: e.g. no helplines
            origin = "supabase" if data else "seed"
        if data is None:
            data = {t: json.loads((SEED / f"{t}.json").read_text("utf-8")) for t in TABLES}
        # rejected by the reviewer = hidden, also on steps (no is_active column)
        lib = {t: [r for r in rows if r.get("is_active", True) and r.get("review_status") != "rejected"]
               for t, rows in data.items()}
        lib["origin"] = origin
        # sources a reviewer switched off: a link to one shows "not yet verified", never the offline fallback url
        lib["hidden_sources"] = {r["id"] for r in data["sources"] if not r.get("is_active", True) or r.get("review_status") == "rejected"}
        # a live failure retries in 60 s instead of pinning the seed for the full TTL
        ttl = 60 if origin == "seed" and not offline and env("SUPABASE_URL") else TTL
        _cache[offline] = {"until": time.time() + ttl, "lib": lib}
        return lib
    finally:
        lock.release()


def bi(bn, en) -> dict:
    # shortcut: a missing Bangla value repeats the English (library gap: best_for/hours/law names are English only)
    return {"bn": bn or en or "", "en": en or bn or ""}


def _source(lib, sid):
    return next((s for s in lib["sources"] if s["id"] == sid), None) if sid else None


def verified(lib, sid, review: str | None = None) -> dict:
    """status is "general" only with a source URL and a check date. Without one: "under_review" when a person still has
    to review the row (frontend shows it behind a review notice), else "missing_source" (frontend hides it).
    reviewStatus is the library's review_status (library v2; None on the old schema): needs_human_review = show
    "confirm with a lawyer"."""
    s = _source(lib, sid)
    ok = bool(s and s.get("url") and s.get("last_checked"))
    return {"status": "general" if ok else "under_review" if review == "needs_human_review" else "missing_source",
            "source": {"authority": s.get("publisher") or s["title"], "url": s["url"]} if s and s.get("url") else None,
            "checkedOn": s.get("last_checked") if s else None,
            "reviewedBy": s.get("checked_by") if s else None, "reviewStatus": review}


def source_event(lib, sid) -> dict | None:
    s = _source(lib, sid)
    v = verified(lib, sid)
    if v["status"] != "general":
        return None
    return {"type": "source", "source": v["source"], "checkedOn": v["checkedOn"], "title": bi(None, s["title"])}


def card(r) -> dict:
    return {"code": r["code"], "name": bi(r["name_bn"], r["name_en"]), "order": r["card_order"]}


def step(lib, r) -> dict:
    return {"id": r["id"], "order": r["step_order"], "text": bi(r["text_bn"], r["text_en"]),
            **verified(lib, r["source_id"], r.get("review_status"))}


# library v2 columns; the defaults are what a row on the old schema means
def kind(r) -> str:
    return r.get("kind") or ("procedure" if r.get("abuse_code") == "procedure" else "offence")


def law(lib, r) -> dict:
    q = {"bn": r.get("quote_bn"), "en": r.get("quote_en")} if r.get("quote_bn") or r.get("quote_en") else None
    return {"id": r["id"], "name": r["law_name"], "section": r.get("section"),
            "summary": bi(r.get("summary_bn"), r.get("summary_en")), "maxPenalty": r.get("max_penalty"),
            "abuseCode": r.get("abuse_code") if r.get("abuse_code") != "procedure" else None, "kind": kind(r),
            "ageBand": r.get("age_band") or "any", "quote": q, "sourceUrl": r.get("source_url"),
            **verified(lib, r["source_id"], r.get("review_status"))}


def service(lib, r) -> dict:
    c = r.get("contact") or ""
    url = c.startswith("http")
    return {"id": r["id"], "name": bi(r.get("name_bn"), r["name_en"]), "orgType": None,
            "provides": bi(None, r["best_for"]) if r.get("best_for") else None,
            "phone": None if url or not c else c, "website": c if url else None, "email": None,
            "hours": bi(None, r["hours"]) if r.get("hours") else None, "ageBand": r.get("age_band") or "any",
            **verified(lib, r.get("source_id"), r.get("review_status"))}


def cards(lib) -> list:
    return [card(r) for r in sorted(lib["abuse_types"], key=lambda r: r["card_order"])]


def services_for(lib, age: str) -> list:
    return [service(lib, r) for r in lib["services"] if r.get("age_band") in ("any", age, None)]


def plan(lib, code: str, who: str, age: str) -> dict:
    """who=other (helping someone) also gets the family-audience steps."""
    aud = ("both", "family") if who == "other" else ("both",)
    steps = [step(lib, r) for r in lib["steps"]
             if r["abuse_code"] == code and r["audience"] in aud and r["age_band"] in ("any", age)]
    laws = [law(lib, r) for r in lib["laws"] if r.get("abuse_code") == code and kind(r) in PLAN_KINDS
            and (r.get("age_band") or "any") in ("any", age)]
    return {"abuseCode": code, "steps": sorted(steps, key=lambda s: s["order"]), "laws": laws,
            "procedure": procedure(lib), "services": services_for(lib, age)}


PLAN_KINDS = ("offence", "definition", "remedy")  # 'note' (background) and 'referral' rows are not part of a plan


def procedure(lib) -> list:
    """"How to file" rows, the same for every abuse type: kind 'procedure' (library v2; no abuse_code) or, on the old
    schema, abuse_code 'procedure'. Sourced rows only."""
    return [x for x in (law(lib, r) for r in lib["laws"] if kind(r) == "procedure") if x["status"] == "general"]


def danger_services(lib, age: str, child: bool = False) -> list:
    """999 first, then 109, 1098 (under 18 or a child at risk), and Kaan Pete Roi; all from the services table."""
    want = ["999", "109"] + (["1098"] if age == "under18" or child else [])
    by_contact = {r.get("contact"): r for r in lib["services"]}
    rows = [by_contact[c] for c in want if c in by_contact]
    rows += [r for r in lib["services"] if "kaan pete roi" in r["name_en"].lower()]
    return [service(lib, r) for r in rows]


def entries(lib) -> list:
    """LegalEntry[]: one per law row and one per (non-family) step row."""
    names = {a["code"]: bi(a["name_bn"], a["name_en"]) for a in lib["abuse_types"]}
    out = []
    for r in lib["laws"]:
        title = " ".join(x for x in (r["law_name"], r.get("section")) if x)
        mp = r.get("max_penalty")
        code = r.get("abuse_code")
        out.append({"id": f"law-{r['id']}", "topicIds": [TOPIC.get(code, code)] if code and code != "procedure" else [],
                    "categoryId": "reporting" if kind(r) == "procedure" else None,
                    "rightId": None, "audience": "under18" if r.get("age_band") == "under18" else "all",
                    "title": bi(title, title), "claim": bi(r.get("summary_bn"), r.get("summary_en")),
                    "appliesTo": bi(f"সর্বোচ্চ শাস্তি: {mp}", f"Maximum penalty: {mp}") if mp else None, "steps": None,
                    **verified(lib, r["source_id"], r.get("review_status"))})
    for r in lib["steps"]:
        if r["audience"] == "family":
            continue
        out.append({"id": f"step-{r['id']}", "topicIds": [TOPIC.get(r["abuse_code"], r["abuse_code"])],
                    "categoryId": None, "rightId": None, "audience": "all" if r["age_band"] == "any" else r["age_band"],
                    "title": names.get(r["abuse_code"], bi(r["abuse_code"], r["abuse_code"])),
                    "claim": bi(r["text_bn"], r["text_en"]), "appliesTo": None, "steps": None,
                    **verified(lib, r["source_id"], r.get("review_status"))})
    return out


def counts(lib) -> dict:
    return {t: len(lib[t]) for t in TABLES}


def bump(event: str) -> None:
    """Opt-in (COUNTS=1) anonymous daily count via the bump(ev) RPC with the anon key. Fire and forget."""
    if env("COUNTS") != "1" or event not in COUNT_EVENTS or not env("SUPABASE_URL") or not env("SUPABASE_ANON_KEY"):
        return
    if limits.hit("bump_global", event):  # per event, so a flood of one cannot starve the others
        return  # a flood of turns (danger ones are unlimited) must not become a flood of threads and RPCs

    def go():
        key = env("SUPABASE_ANON_KEY")
        try:
            HTTP.post(f"{env('SUPABASE_URL')}/rest/v1/rpc/bump", json={"ev": event}, timeout=3,
                       headers={"apikey": key, "Authorization": f"Bearer {key}"})
        except httpx.HTTPError:
            pass  # counts are best effort; never block or fail a user request

    threading.Thread(target=go, daemon=True).start()
