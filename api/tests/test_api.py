import json

import pytest
from fastapi.testclient import TestClient

from api import main


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    return TestClient(main.app)


def events(r):
    return [json.loads(l[6:]) for l in r.text.splitlines() if l.startswith("data: ")]


def test_mock_endpoints(client):
    assert client.get("/api/health").json()["mock"] is True
    cards = client.get("/api/cards").json()
    assert [c["card_order"] for c in cards] == list(range(1, 9))
    c = client.post("/api/classify", json={"text": "he wants money or he posts my photos"}).json()
    assert c["action"] == "confirm_with_user" and len(c["top3"]) == 3
    assert client.post("/api/classify", json={"text": "help"}).json()["action"] == "ask_or_show_cards"
    p = client.post("/api/plan", json={"abuse_code": "hacked", "audience": "family", "age_band": "under18"}).json()
    assert all(s["source"]["url"] for s in p["steps"]) and any(s["contact"] == "1098" for s in p["services"])
    d = client.post("/api/complaint/draft", json={"abuse_code": "hacked", "facts": {"what_happened": "x"}}).json()
    assert d["send_to"]["contact"] == "01320000888"
    assert client.delete("/api/session/abcdefgh").status_code == 204


def test_bad_input_rejected(client):
    assert client.post("/api/plan", json={"abuse_code": "unclear", "audience": "victim", "age_band": "adult"}).status_code == 422
    assert client.post("/api/classify", json={"text": ""}).status_code == 422


def test_chat_stream_and_disclaimer_once(client):
    body = {"session_id": "sess-0001", "path": "victim", "age_band": "adult", "message": "he is blackmailing me"}
    e1 = events(client.post("/api/chat", json=body))
    assert e1[0]["type"] == "tool_call" and e1[-1]["type"] == "done" and e1[-1]["disclaimer"]
    assert events(client.post("/api/chat", json=body))[-1]["disclaimer"] is None
    client.delete("/api/session/sess-0001")
    assert events(client.post("/api/chat", json=body))[-1]["disclaimer"]


def test_chat_danger_first(client):
    body = {"session_id": "sess-0002", "path": "victim", "age_band": "under18", "message": "ami nijeke sesh kore dibo"}
    e = events(client.post("/api/chat", json=body))
    assert e[0]["type"] == "danger" and {"999", "1098"} <= {s["contact"] for s in e[0]["services"]}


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


def test_openapi_has_chat_events(client):
    comps = client.get("/openapi.json").json()["components"]["schemas"]
    assert {"ChatEvent", "DangerEvent", "DoneEvent"} <= comps.keys()
