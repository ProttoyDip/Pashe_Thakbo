import json

import pytest
from fastapi.testclient import TestClient

from api import agent, limits, llm, main
from api import library as L


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    limits.reset()
    monkeypatch.setattr(agent, "SESSIONS", {})


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    return TestClient(main.app)


def events(r):
    return [json.loads(x[6:]) for x in r.text.splitlines() if x.startswith("data: ")]


def new_sid(c, protocol_done=True):
    """A live session. By default the first-reply protocol is already finished, so these tests exercise the free
    chat agent; the protocol itself is tested in test_protocol.py."""
    r = c.post("/api/session")
    assert r.status_code == 201
    sid = r.json()["sessionId"]
    if protocol_done:
        agent.SESSIONS[sid]["proto"] = {"stage": "done", "code": None, "pending": None, "lang": "en", "who": "self",
                                        "age": "adult", "answers": {}}
    return sid


def done_session():
    """A session id whose first-reply protocol is finished (free chat), for tests that call chat_events directly."""
    sid = agent.new_session()
    agent.SESSIONS[sid]["proto"] = {"stage": "done", "code": None, "pending": None, "lang": "en", "who": "self",
                                    "age": "adult", "answers": {}}
    return sid


def real_chat(body):
    c = TestClient(main.app)
    return events(c.post("/api/chat", json={"sessionId": new_sid(c), **body}))


def chat(client, msg, sid=None, **kw):
    sid = sid or new_sid(client)
    return events(client.post("/api/chat", json={"sessionId": sid, "who": "self", "age": "adult", "message": msg, **kw}))


def text(ev):
    return "".join(e["text"] for e in ev if e["type"] == "token")


def test_health_reports_launch_commit(client, monkeypatch):
    monkeypatch.delenv("GIT_COMMIT", raising=False)
    assert client.get("/api/health").json()["commit"] is None  # started by hand: deploy_local -Check fails on it
    monkeypatch.setenv("GIT_COMMIT", "abc123")
    assert client.get("/api/health").json()["commit"] == "abc123"


def test_mock_endpoints(client):
    h = client.get("/api/health").json()
    assert h["mock"] is True and h["libraryOrigin"] == "seed" and h["library"]["laws"] == 61 and len(h["gaps"]) == 2
    cards = client.get("/api/cards").json()
    assert [c["order"] for c in cards] == list(range(1, 9)) and set(cards[0]["name"]) == {"bn", "en"}
    c = client.post("/api/classify", json={"text": "he is blackmailing me"}).json()
    assert c["action"] == "confirm_with_user" and len(c["top3"]) == 3
    assert client.post("/api/classify", json={"text": "help"}).json()["action"] == "ask_or_show_cards"
    p = client.post("/api/plan", json={"abuseCode": "leaked_image", "who": "other", "age": "under18"}).json()
    assert any(s["phone"] == "1098" for s in p["services"]) and p["laws"][0]["name"] == "Cyber Security Act 2026"
    assert any(s["status"] == "general" and s["source"]["url"] for s in p["steps"])  # Take It Down step is sourced
    # library v2: unsourced steps are marked needs_human_review and shown behind a review notice
    assert any(s["status"] == "under_review" and s["reviewStatus"] == "needs_human_review" for s in p["steps"])
    assert len(p["procedure"]) == 11 and all(r["kind"] == "procedure" and r["abuseCode"] is None for r in p["procedure"])
    d = client.post("/api/complaint/draft", json={"abuseCode": "hacked", "facts": {
        "summary": "x", "platform": "Facebook", "from": "2026-12-01", "to": "2026-12-05"}}).json()
    assert d["sendTo"]["phone"] == "01320000888" and "2026-12-01 – 2026-12-05" in d["draft"]["en"]
    assert client.delete("/api/session/" + new_sid(client)).status_code == 204


def test_legal_endpoints_shapes(client):
    entries = client.get("/api/legal/entries").json()
    laws = [e for e in entries if e["id"].startswith("law-")]
    assert len(laws) == 61 and all(e["status"] == "general" and e["source"]["url"] and e["checkedOn"] for e in laws)
    assert {"ncii", "fake"} <= {t for e in entries for t in e["topicIds"]}
    svc = client.get("/api/legal/services").json()
    pcsw = next(s for s in svc if s["phone"] == "01320000888")
    assert pcsw["status"] == "general"  # library v2 attached the police.gov.bd source
    assert next(s for s in svc if s["phone"] == "16699")["status"] == "general"
    assert next(s for s in svc if "Legal Aid" in s["name"]["en"])["phone"] == "16699"
    assert next(s for s in svc if "Kaan" in s["name"]["en"])["website"].startswith("https://")
    assert client.get("/api/legal/documents").json() == [] and client.get("/api/legal/faq").json() == []


def test_bad_input_rejected(client):
    assert client.post("/api/plan", json={"abuseCode": "unclear", "age": "adult"}).status_code == 422
    assert client.post("/api/classify", json={"text": ""}).status_code == 422
    assert client.post("/api/chat", json={"sessionId": "../../x", "age": "adult", "message": "hi"}).status_code == 422
    assert client.post("/api/chat", json={"sessionId": "sess-0001", "age": "adult", "message": "hi"}).status_code == 404  # well-formed, unknown
    r = client.post("/api/chat", json={"sessionId": "f" * 32, "age": "adult", "message": "hi"})
    assert r.status_code == 404 and set(r.json()["detail"]["message"]) == {"bn", "en"}


def test_chat_stream_sources_and_disclaimer_once(client):
    sid = new_sid(client)
    e1 = chat(client, "he is blackmailing me", sid)
    kinds = [e["type"] for e in e1]
    assert kinds[0] == "tool_call" and "token" in kinds and kinds[-1] == "done" and e1[-1]["disclaimer"]["en"]
    assert kinds.index("source") > max(i for i, k in enumerate(kinds) if k == "token")  # sources after the reply
    assert chat(client, "he is blackmailing me", sid)[-1]["disclaimer"] is None
    assert client.delete(f"/api/session/{sid}").status_code == 204
    gone = client.post("/api/chat", json={"sessionId": sid, "age": "adult", "message": "he is blackmailing me"})
    assert gone.status_code == 404 and gone.json()["detail"]["code"] == "session_unknown"
    assert gone.json()["detail"]["services"][0]["phone"] == "999"
    assert chat(client, "he is blackmailing me")[-1]["disclaimer"]  # a new session shows it again


def test_chat_danger_first(client):
    e = chat(client, "ami nijeke sesh kore dibo", sid="0" * 32, age="under18")  # unknown session: still answered
    assert [x["type"] for x in e] == ["danger", "done"] and e[0]["kind"] == "selfharm"
    phones = [s["phone"] for s in e[0]["services"]]
    assert phones[0] == "999" and {"109", "1098"} <= set(phones)
    assert any("Kaan" in s["name"]["en"] for s in e[0]["services"])


def test_cors(client):
    r = client.options("/api/cards", headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"})
    assert r.headers["access-control-allow-origin"] == "http://localhost:3000"


def test_real_classify_top3(monkeypatch):
    monkeypatch.setenv("MOCK", "0")

    class R:
        def raise_for_status(self): pass
        def json(self):
            return {"label": "hacked", "confidence": 0.9, "action": "confirm_with_user",
                    "scores": {"hacked": 0.9, "fake_profile": 0.05, "unclear": 0.03, "doxxing": 0.02}}

    monkeypatch.setattr(main.L.HTTP, "post", lambda *a, **k: R())
    out = TestClient(main.app).post("/api/classify", json={"text": "my id got hacked"}).json()
    assert [t["label"] for t in out["top3"]] == ["hacked", "fake_profile", "unclear"]


def test_real_mode_llm_agent_tools_and_guard(monkeypatch):
    """Real mode with a scripted LLM: tool call -> tool result -> reply with one invented number, which is stripped."""
    monkeypatch.setenv("MOCK", "0")
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setattr(main, "classify_code", lambda t: "hacked")
    replies = iter([
        {"tool_calls": [{"id": "c1", "function": {"name": "evidence_kit", "arguments": "{}"}}]},
        {"content": "Recover it from the official page. Call PCSW 01320000888 or 16999-000 for help."},
    ])
    monkeypatch.setattr(llm, "complete", lambda *a, **k: (next(replies), "scripted"))
    ev = real_chat({"age": "adult", "message": "my facebook got hacked"})
    names = [e["name"] for e in ev if e["type"] == "tool_call"]
    assert names == ["find_help", "get_plan", "evidence_kit"]
    assert next(e for e in ev if e["name"] == "evidence_kit")["tool"] == "evidence"
    t = text(ev)
    assert "01320000888" in t and "16999" not in t and "see the sources below" in t


def test_real_mode_llm_down_falls_back_to_template(monkeypatch):
    monkeypatch.setenv("MOCK", "0")
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setattr(main, "classify_code", lambda t: "hacked")

    def down(*a, **k):
        raise llm.LLMUnavailable("x")
    monkeypatch.setattr(llm, "complete", down)
    ev = real_chat({"age": "adult", "message": "hacked"})
    assert "Change all passwords" in text(ev) and ev[-1]["type"] == "done"


def test_session_ttl_expires(client):
    sid = new_sid(client)
    agent.SESSIONS[sid]["t"] -= agent.SESSION_TTL + 1
    assert agent.session(sid) is None and sid not in agent.SESSIONS


def test_openapi_has_chat_events(client):
    comps = client.get("/openapi.json").json()["components"]["schemas"]
    assert {"ChatEvent", "DangerEvent", "DoneEvent", "LegalEntry", "LegalService"} <= comps.keys()


# ---------- regressions from the /review pass (8 Dec) ----------
def _real(monkeypatch, replies):
    monkeypatch.setenv("MOCK", "0")
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setattr(main, "classify_code", lambda t: "hacked")
    it = iter(replies)
    monkeypatch.setattr(llm, "complete", lambda *a, **k: (next(it), "scripted"))


def test_malformed_tool_calls_never_break_the_stream(monkeypatch):
    _real(monkeypatch, [
        {"tool_calls": [{"id": "a", "function": {"name": "nope", "arguments": "{bad"}},
                        {"id": "b", "function": {"name": "get_laws", "arguments": "[1]"}},
                        {"id": "c", "function": {"name": "evidence_kit", "arguments": {"x": 1}}}]},
        {"content": "<think>about the user"},  # cut off mid-think: nothing of it may show
    ])
    ev = real_chat({"age": "adult", "message": "hacked"})
    assert ev[-1]["type"] == "done" and all(e["args"] == {} or "abuse_code" in e["args"]
                                            for e in ev if e["type"] == "tool_call" and e["name"] != "find_help")
    assert "about the user" not in text(ev) and "Change all passwords" in text(ev)  # empty reply -> template
    _real(monkeypatch, [{"tool_calls": ["not a dict"]}])  # any unexpected error -> template, never a cut stream
    ev = real_chat({"age": "adult", "message": "hacked"})
    assert ev[-1]["type"] == "done" and "Change all passwords" in text(ev)


def test_complaint_text_cannot_whitelist_facts(monkeypatch):
    _real(monkeypatch, [
        {"tool_calls": [{"id": "a", "function": {"name": "complaint_draft", "arguments": json.dumps(
            {"abuse_code": "hacked", "summary": "call 01999888777 or visit fake-help.com"})}}]},
        {"content": "Call 01999888777 or visit fake-help.com. PCSW: 01320000888"},
    ])
    ev = real_chat({"age": "adult", "message": "hacked"})
    t = text(ev)
    assert "01999888777" not in t and "fake-help.com" not in t and "01320000888" in t
    cd = next(e for e in ev if e["type"] == "tool_call" and e["name"] == "complaint_draft")
    assert cd["args"] == {"abuse_code": "hacked"}  # free text from the LLM is not echoed


def test_budget_bad_value_and_deadline(monkeypatch):
    monkeypatch.setenv("LLM_BUDGET_S", "abc")
    assert agent._budget() == 20.0
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setattr(llm.HTTP, "post", lambda *a, **k: pytest.fail("no HTTP call once the budget is spent"))
    import time
    with pytest.raises(llm.LLMUnavailable):
        llm.complete([], deadline=time.time() + 0.5)


def test_no_network_stops_the_chain_and_switches_the_llm_off_for_a_while(monkeypatch):
    import httpx
    import time
    monkeypatch.setenv("LLM_API_KEY", "test")  # two providers: LLM_MODEL and the fallback model
    monkeypatch.setattr(llm, "_down_until", 0.0)
    calls = []

    def post(*a, **k):
        calls.append(k["timeout"].connect)
        raise httpx.ConnectError("offline")
    monkeypatch.setattr(llm.HTTP, "post", post)
    assert llm.enabled()
    with pytest.raises(llm.LLMUnavailable):
        llm.complete([], timeout=20)
    assert calls == [3.0]  # one short connect attempt, not one per provider
    assert not llm.enabled()  # the template answers at once for the next minute
    monkeypatch.setattr(llm, "_down_until", time.time() - 1)
    assert llm.enabled()


def test_danger_comes_first_and_creates_no_session(client):
    ev = chat(client, "he will kill me", sid="d" * 32)
    assert [e["type"] for e in ev] == ["danger", "done"] and ev[0]["services"][0]["phone"] == "999"
    assert not agent.SESSIONS


def test_session_cap_drops_the_oldest(monkeypatch):
    monkeypatch.setattr(agent, "MAX_SESSIONS", 3)
    sids = [agent.new_session() for _ in range(4)]
    assert list(agent.SESSIONS) == sids[1:]


def test_library_empty_or_failed_live_falls_back_to_seed(monkeypatch):
    from api import library as L
    monkeypatch.setenv("SUPABASE_URL", "https://x.invalid")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "anon")
    monkeypatch.setattr(L, "_cache", {})
    monkeypatch.setattr(L, "_live", lambda: {t: [] for t in L.TABLES})  # 200 with empty tables
    lib = L.load(False)
    assert lib["origin"] == "seed" and any(s["contact"] == "999" for s in lib["services"])
    assert L._cache[False]["until"] - __import__("time").time() <= 60  # retried soon, not pinned for 10 min

    def boom():
        raise L.httpx.ConnectError("down")
    monkeypatch.setattr(L, "_cache", {})
    monkeypatch.setattr(L, "_live", boom)
    assert L.load(False)["origin"] == "seed"


def test_delete_session_validates_id(client):
    assert client.delete("/api/session/x").status_code == 422
    assert client.delete("/api/session/" + "a" * 32).status_code == 204  # unknown: still 204 (idempotent)


# ---------- pilot hardening (8 Dec): server sessions, rate limits, error event ----------
def test_server_issues_unguessable_session_ids(client):
    a, b = new_sid(client), new_sid(client)
    assert a != b and len(a) == 32 and int(a, 16) >= 0 and a in agent.SESSIONS


def test_rate_limits_429_bilingual_but_never_on_danger(client, monkeypatch):
    monkeypatch.setenv("RL_CHAT", "2")
    sid = new_sid(client)
    for _ in range(2):
        assert chat(client, "he is blackmailing me", sid)[-1]["type"] == "done"
    r = client.post("/api/chat", json={"sessionId": sid, "age": "adult", "message": "he is blackmailing me"})
    d = r.json()["detail"]
    assert r.status_code == 429 and int(r.headers["retry-after"]) >= 1 and d["code"] == "rate_limited"
    assert set(d["message"]) == {"bn", "en"} and d["services"][0]["phone"] == "999"
    ev = chat(client, "he will kill me", sid)  # over the limit, still answered
    assert [e["type"] for e in ev] == ["danger", "done"]
    ev = chat(client, "hi", sid, safety="danger")  # the user's own "I'm in danger" too
    assert ev[0]["type"] == "danger"


@pytest.mark.parametrize("kind,call", [
    ("classify", lambda c: c.post("/api/classify", json={"text": "my id got hacked"})),
    ("complaint", lambda c: c.post("/api/complaint/draft", json={"abuseCode": "hacked", "facts": {"summary": "x"}})),
    ("session", lambda c: c.post("/api/session")),
])
def test_rate_limits_per_ip(client, monkeypatch, kind, call):
    monkeypatch.setenv(f"RL_{kind.upper()}", "1")
    assert call(client).status_code in (200, 201)
    assert call(client).status_code == 429


def test_local_proxy_passes_the_real_ip_and_a_remote_spoof_is_ignored():
    from types import SimpleNamespace as NS
    spoof = NS(headers={"x-forwarded-for": "9.9.9.9"}, client=NS(host="8.8.8.8"))
    assert limits.client_ip(spoof) == "8.8.8.8"  # a LAN/internet peer cannot pick its own limit key
    # ngrok -> Next.js -> API: the phone wrote 9.9.9.9, ngrok appended the real 8.8.4.4
    local = NS(headers={"x-forwarded-for": "9.9.9.9, 8.8.4.4, 127.0.0.1"}, client=NS(host="127.0.0.1"))
    assert limits.client_ip(local) == "8.8.4.4"
    assert limits.client_ip(NS(headers={"x-forwarded-for": "192.168.1.5"}, client=NS(host="::1"))) == "::1"  # private only
    assert limits.client_ip(NS(headers={}, client=NS(host="127.0.0.1"))) == "127.0.0.1"  # the laptop's own browser


def test_two_phones_behind_the_local_proxy_get_their_own_limits_and_crisis_is_never_limited(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    monkeypatch.setenv("RL_CLASSIFY", "1")
    monkeypatch.setenv("RL_CHAT", "1")
    proxy = TestClient(main.app, client=("127.0.0.1", 40000))
    a, b = {"x-forwarded-for": "8.8.4.4"}, {"x-forwarded-for": "1.0.0.1"}
    assert proxy.post("/api/classify", json={"text": "my id got hacked"}, headers=a).status_code == 200
    assert proxy.post("/api/classify", json={"text": "my id got hacked"}, headers=a).status_code == 429
    assert proxy.post("/api/classify", json={"text": "my id got hacked"}, headers=b).status_code == 200  # other phone
    sid = proxy.post("/api/session", headers=a).json()["sessionId"]
    body = {"sessionId": sid, "age": "adult"}
    assert proxy.post("/api/chat", json={**body, "message": "he is blackmailing me"}, headers=a).status_code == 200
    assert proxy.post("/api/chat", json={**body, "message": "he is blackmailing me"}, headers=a).status_code == 429
    r = proxy.post("/api/chat", json={**body, "message": "he will kill me"}, headers=a)
    assert r.status_code == 200 and events(r)[0]["type"] == "danger"


def test_rate_limit_per_session_and_proxy_ip(monkeypatch):
    from types import SimpleNamespace as NS
    req = NS(headers={"x-forwarded-for": "1.2.3.4, 10.0.0.1", "cf-connecting-ip": ""}, client=NS(host="10.0.0.9"))
    assert limits.client_ip(req) == "10.0.0.9"  # proxy headers are ignored unless trusted
    monkeypatch.setenv("TRUST_PROXY", "xff")
    assert limits.client_ip(req) == "10.0.0.1"  # the hop our proxy appended; the client-written first one is spoofable
    monkeypatch.setenv("TRUST_PROXY", "cloudflare")
    assert limits.client_ip(req) == "10.0.0.9"  # no CF header: fall back to the socket
    req.headers["cf-connecting-ip"] = "5.6.7.8"
    assert limits.client_ip(req) == "5.6.7.8"
    monkeypatch.setenv("RL_CHAT", "1")
    assert limits.hit("chat", "ip-a", "s1") is None and limits.hit("chat", "ip-b", "s1")  # same session, new IP


def test_unexpected_error_ends_with_error_event(client, monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("bug")
    monkeypatch.setattr(agent, "template_agent", boom)
    ev = chat(client, "he is blackmailing me")
    assert [e["type"] for e in ev][-2:] == ["error", "done"]
    assert ev[-2]["services"][0]["phone"] == "999" and set(ev[-2]["message"]) == {"bn", "en"}


def test_danger_needs_no_session(client):
    for sid in (None, "123e4567-e89b-12d3-a456-426614174000", "deadbeef"):  # absent, an old browser UUID, unknown
        body = {"message": "I want to kill myself", "who": "self", "age": "adult"}
        if sid:
            body["sessionId"] = sid
        r = client.post("/api/chat", json=body)
        assert r.status_code == 200 and '"danger"' in r.text


def test_invalid_body_still_gets_danger_reply_and_numbers(client):
    r = client.post("/api/chat", json={"message": "I want to kill myself", "sessionId": "x" * 99})
    assert r.status_code == 200 and '"danger"' in r.text  # sessionId too long, but the crisis is answered
    r = client.post("/api/chat", json={"message": "hello", "sessionId": "bad id!"})
    d = r.json()["detail"]
    assert r.status_code == 422 and d["code"] == "invalid_request" and d["services"][0]["phone"] == "999"
    assert "hello" not in r.text  # never echo the input


def test_non_danger_without_session_is_404_with_child_numbers(client):
    r = client.post("/api/chat", json={"message": "my id got hacked", "who": "self", "age": "under18"})
    d = r.json()["detail"]
    assert r.status_code == 404 and d["code"] == "session_unknown"
    assert "1098" in {s["phone"] for s in d["services"]}


def test_refusal_survives_a_broken_library(client, monkeypatch):
    monkeypatch.setattr(agent, "emergency", lambda *a, **k: 1 / 0)  # refusal() itself must not fail
    r = client.post("/api/chat", json={"message": "my id got hacked", "who": "self", "age": "adult", "sessionId": "0" * 32})
    assert r.status_code == 404 and r.json()["detail"]["services"] == []


def test_global_llm_cap_falls_back_to_template(monkeypatch):
    from types import SimpleNamespace as NS
    seed, calls = L.load(True), []
    monkeypatch.setattr(L, "load", lambda offline=False: seed)
    monkeypatch.setattr(agent.llm, "enabled", lambda: True)
    monkeypatch.setattr(agent, "llm_agent", lambda *a: calls.append(1) or ("hi", [], [], None))
    monkeypatch.setenv("RL_LLM_GLOBAL", "1")
    body = NS(message="he is blackmailing me with my photos", safety=None, sessionId=done_session(), who="self", age="adult",
              gender=None, abuseCode="sextortion")
    for _ in range(3):
        ev = list(agent.chat_events(body, False, lambda t: None))
        assert ev[-1]["type"] == "done" and any(e["type"] == "token" for e in ev)
    assert calls == [1]  # turns 2 and 3 were over the global cap and got the template


def test_limits_window_expires_and_blocked_calls_count_nothing(monkeypatch):
    now = [1000.0]
    monkeypatch.setattr(limits.time, "time", lambda: now[0])
    monkeypatch.setenv("RL_CHAT", "2")
    assert limits.hit("chat", "a") is None and limits.hit("chat", "a") is None
    assert limits.hit("chat", "a", "b")  # a is full: nothing counted for b either
    assert limits.hit("chat", "b") is None and limits.hit("chat", "b") is None
    now[0] += 61
    assert limits.hit("chat", "a") is None  # window slid


def test_zero_limit_is_429_with_numbers_not_500(client, monkeypatch):
    monkeypatch.setenv("RL_SESSION", "0")
    r = client.post("/api/session")
    assert r.status_code == 429 and r.json()["detail"]["services"]


def test_proxy_header_that_is_not_an_ip_is_ignored(monkeypatch):
    from types import SimpleNamespace as NS
    monkeypatch.setenv("TRUST_PROXY", "cloudflare")
    req = NS(headers={"cf-connecting-ip": "s:victim"}, client=NS(host="10.0.0.9"))
    assert limits.client_ip(req) == "10.0.0.9"
    req.headers["cf-connecting-ip"] = "2001:db8::1"
    assert limits.client_ip(req) == "2001:db8::/64"


def test_bad_limit_env_uses_default(monkeypatch):
    monkeypatch.setenv("RL_CHAT", "lots")
    assert limits.limit("chat") == limits.DEFAULTS["chat"]


@pytest.mark.parametrize("variant", [
    lambda s: s.replace(" ", "  "), lambda s: s.replace(" ", "\n"), lambda s: s.replace(" ", "\u00a0"),
    lambda s: s.replace(" ", "\t"), lambda s: s.replace("o", "o\u200b", 1), lambda s: s.replace("'", "\u2019"),
    lambda s: s.replace("t", "t\u00ad", 1),
])
def test_ordinary_typing_cannot_dodge_the_crisis_check(variant):
    from api import safety
    assert safety.danger(variant("I don't want to live anymore"))


def test_guard_never_strips_emergency_numbers(client, monkeypatch):
    monkeypatch.setattr(agent.llm, "enabled", lambda: True)
    monkeypatch.setattr(agent, "llm_agent", lambda *a: ("Please call 999 or 109 now.", [], [], None))
    from types import SimpleNamespace as NS
    seed = L.load(True)
    monkeypatch.setattr(L, "load", lambda offline=False: seed)
    body = NS(message="he keeps posting about me", safety=None, sessionId=done_session(), who="self", age="adult",
              gender=None, abuseCode="harassment")
    text = "".join(e["text"] for e in agent.chat_events(body, False, lambda t: None) if e["type"] == "token")
    assert "999" in text and "109" in text


def test_malformed_json_crisis_still_gets_danger_reply(client):
    r = client.post("/api/chat", content=b'{"message": "I want to kill myself", ', headers={"content-type": "application/json"})
    assert r.status_code == 200 and '"danger"' in r.text


def test_one_chat_turn_per_session_but_crisis_never_waits():
    import threading
    from types import SimpleNamespace as NS
    sid = done_session()
    body = lambda m: NS(message=m, safety=None, sessionId=sid, who="self", age="adult", gender=None,  # noqa: E731
                        abuseCode="hacked", quickReply=None)
    lock = agent.SESSIONS[sid].setdefault("lock", threading.Lock())
    lock.acquire()  # another turn of this session is still running
    busy = list(agent.chat_stream(body("what can I do"), True, lambda t: None))
    assert [e["type"] for e in busy] == ["error", "done"] and busy[0]["message"] == agent.BUSY_MSG and busy[0]["services"]
    crisis = list(agent.chat_stream(body("I want to kill myself"), True, lambda t: None))
    assert crisis[0]["type"] == "danger"
    lock.release()
    ok = list(agent.chat_stream(body("what can I do"), True, lambda t: None))
    assert ok[-1]["type"] == "done" and any(e["type"] == "token" for e in ok) and not lock.locked()


def test_delete_chat_forgets_now_takes_the_turn_lock_and_never_logs(client, caplog):
    import logging
    import threading
    import time
    caplog.set_level(logging.DEBUG)
    sid = new_sid(client)
    agent.SESSIONS[sid]["history"].append({"role": "user", "content": "private words"})
    s = agent.SESSIONS[sid]
    lock = s.setdefault("lock", threading.Lock())
    lock.acquire()  # a turn of this session is still streaming
    t = threading.Timer(0.3, lock.release)
    t.start()
    t0 = time.time()
    assert client.delete(f"/api/session/{sid}").status_code == 204
    assert time.time() - t0 >= 0.25  # waited for the running turn before wiping
    assert sid not in agent.SESSIONS and s == {}
    gone = client.post("/api/chat", json={"sessionId": sid, "age": "adult", "message": "hello"})
    assert gone.status_code == 404 and gone.json()["detail"]["code"] == "session_unknown"
    server = " ".join(r.getMessage() for r in caplog.records if not r.name.startswith("httpx"))  # httpx = the test client
    assert sid not in server and "private words" not in server
    assert client.delete("/api/session/" + "b" * 32).status_code == 204  # unknown id: same answer


def test_delete_chat_is_rate_limited_but_crisis_is_not(client, monkeypatch):
    monkeypatch.setenv("RL_DELETE", "2")
    codes = [client.delete("/api/session/" + "c" * 32).status_code for _ in range(3)]
    assert codes == [204, 204, 429]
    r = client.post("/api/chat", json={"age": "adult", "message": "I want to kill myself"})
    assert r.status_code == 200 and '"danger"' in r.text


def test_vercel_client_ip_is_trusted_only_with_the_secret(monkeypatch):
    from types import SimpleNamespace as NS
    monkeypatch.setenv("PROXY_SECRET", "s3cret-value")
    via = lambda secret, ip="8.8.4.4": NS(headers={"x-proxy-secret": secret, "x-client-ip": ip,  # noqa: E731
                                                   "x-forwarded-for": "1.0.0.1"}, client=NS(host="127.0.0.1"))
    assert limits.client_ip(via("s3cret-value")) == "8.8.4.4"
    assert limits.client_ip(via("wrong")) == "1.0.0.1"  # wrong secret: today's rule (public XFF hop behind loopback)
    assert limits.client_ip(NS(headers={"x-client-ip": "8.8.4.4", "x-forwarded-for": "1.0.0.1"},
                               client=NS(host="127.0.0.1"))) == "1.0.0.1"  # missing secret
    assert limits.client_ip(via("s3cret-value", "not-an-ip")) == "127.0.0.1"  # junk never becomes a key
    monkeypatch.delenv("PROXY_SECRET")
    assert limits.client_ip(via("")) == "1.0.0.1"  # no secret configured: an empty header never matches


def test_two_phones_via_vercel_get_their_own_limits_and_crisis_is_never_limited(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    monkeypatch.setenv("PROXY_SECRET", "s3cret-value")
    monkeypatch.setenv("RL_CHAT", "1")
    proxy = TestClient(main.app, client=("127.0.0.1", 40000))
    # every request reaches the API from the same Vercel egress (same X-Forwarded-For); only X-Client-IP differs
    a = {"x-proxy-secret": "s3cret-value", "x-client-ip": "8.8.4.4", "x-forwarded-for": "3.3.3.3"}
    b = {**a, "x-client-ip": "1.0.0.1"}
    sa = proxy.post("/api/session", headers=a).json()["sessionId"]
    sb = proxy.post("/api/session", headers=b).json()["sessionId"]
    msg = "he is blackmailing me"
    assert proxy.post("/api/chat", json={"sessionId": sa, "age": "adult", "message": msg}, headers=a).status_code == 200
    assert proxy.post("/api/chat", json={"sessionId": sa, "age": "adult", "message": msg}, headers=a).status_code == 429
    assert proxy.post("/api/chat", json={"sessionId": sb, "age": "adult", "message": msg}, headers=b).status_code == 200
    r = proxy.post("/api/chat", json={"sessionId": sa, "age": "adult", "message": "he will kill me"}, headers=a)
    assert r.status_code == 200 and events(r)[0]["type"] == "danger"
