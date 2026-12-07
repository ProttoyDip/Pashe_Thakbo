import json

import pytest
from fastapi.testclient import TestClient

from api import agent, llm, main


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    return TestClient(main.app)


def events(r):
    return [json.loads(l[6:]) for l in r.text.splitlines() if l.startswith("data: ")]


def chat(client, msg, sid="sess-0001", **kw):
    return events(client.post("/api/chat", json={"sessionId": sid, "who": "self", "age": "adult", "message": msg, **kw}))


def text(ev):
    return "".join(e["text"] for e in ev if e["type"] == "token")


def test_mock_endpoints(client):
    h = client.get("/api/health").json()
    assert h["mock"] is True and h["libraryOrigin"] == "seed" and h["library"]["laws"] == 8 and len(h["gaps"]) == 2
    cards = client.get("/api/cards").json()
    assert [c["order"] for c in cards] == list(range(1, 9)) and set(cards[0]["name"]) == {"bn", "en"}
    c = client.post("/api/classify", json={"text": "he is blackmailing me"}).json()
    assert c["action"] == "confirm_with_user" and len(c["top3"]) == 3
    assert client.post("/api/classify", json={"text": "help"}).json()["action"] == "ask_or_show_cards"
    p = client.post("/api/plan", json={"abuseCode": "leaked_image", "who": "other", "age": "under18"}).json()
    assert any(s["phone"] == "1098" for s in p["services"]) and p["laws"][0]["name"] == "Cyber Security Act 2026"
    assert any(s["status"] == "general" and s["source"]["url"] for s in p["steps"])  # Take It Down step is sourced
    assert any(s["status"] == "missing_source" and s["source"] is None for s in p["steps"])
    d = client.post("/api/complaint/draft", json={"abuseCode": "hacked", "facts": {
        "summary": "x", "platform": "Facebook", "from": "2026-12-01", "to": "2026-12-05"}}).json()
    assert d["sendTo"]["phone"] == "01320000888" and "2026-12-01 – 2026-12-05" in d["draft"]["en"]
    assert client.delete("/api/session/abcdefgh").status_code == 204


def test_legal_endpoints_shapes(client):
    entries = client.get("/api/legal/entries").json()
    laws = [e for e in entries if e["id"].startswith("law-")]
    assert len(laws) == 8 and all(e["status"] == "general" and e["source"]["url"] and e["checkedOn"] for e in laws)
    assert {"ncii", "fake"} <= {t for e in entries for t in e["topicIds"]}
    svc = client.get("/api/legal/services").json()
    pcsw = next(s for s in svc if s["phone"] == "01320000888")
    assert pcsw["status"] == "missing_source"  # library row has no source
    assert next(s for s in svc if "Kaan" in s["name"]["en"])["website"].startswith("https://")
    assert client.get("/api/legal/documents").json() == [] and client.get("/api/legal/faq").json() == []


def test_bad_input_rejected(client):
    assert client.post("/api/plan", json={"abuseCode": "unclear", "age": "adult"}).status_code == 422
    assert client.post("/api/classify", json={"text": ""}).status_code == 422
    assert client.post("/api/chat", json={"sessionId": "../../x", "age": "adult", "message": "hi"}).status_code == 422


def test_chat_stream_sources_and_disclaimer_once(client):
    e1 = chat(client, "he is blackmailing me")
    kinds = [e["type"] for e in e1]
    assert kinds[0] == "tool_call" and "token" in kinds and kinds[-1] == "done" and e1[-1]["disclaimer"]["en"]
    assert kinds.index("source") > max(i for i, k in enumerate(kinds) if k == "token")  # sources after the reply
    assert chat(client, "he is blackmailing me")[-1]["disclaimer"] is None
    client.delete("/api/session/sess-0001")
    assert chat(client, "he is blackmailing me")[-1]["disclaimer"]


def test_chat_danger_first(client):
    e = chat(client, "ami nijeke sesh kore dibo", sid="sess-0002", age="under18")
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

    monkeypatch.setattr(main.httpx, "post", lambda *a, **k: R())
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
    ev = events(TestClient(main.app).post("/api/chat", json={
        "sessionId": "sess-real1", "age": "adult", "message": "my facebook got hacked"}))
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
    ev = events(TestClient(main.app).post("/api/chat", json={"sessionId": "sess-real2", "age": "adult", "message": "hacked"}))
    assert "Change all passwords" in text(ev) and ev[-1]["type"] == "done"


def test_session_ttl_expires(client):
    chat(client, "he is blackmailing me", sid="sess-ttl01")
    agent.SESSIONS["sess-ttl01"]["t"] -= agent.SESSION_TTL + 1
    agent.session("other-session")
    assert "sess-ttl01" not in agent.SESSIONS


def test_openapi_has_chat_events(client):
    comps = client.get("/openapi.json").json()["components"]["schemas"]
    assert {"ChatEvent", "DangerEvent", "DoneEvent", "LegalEntry", "LegalService"} <= comps.keys()
