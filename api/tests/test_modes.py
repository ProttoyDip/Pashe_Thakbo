"""The final's modes (api/modes.py) through their routes: evidence log, self-check, bystander, case next, device safety."""
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from api import limits, main, modes

ROOT = Path(__file__).resolve().parents[2]
LAW = sorted((ROOT / "data" / "legal").glob("*.md"))
H = "a" * 64


@pytest.fixture(autouse=True)
def fresh():
    limits.reset()


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    return TestClient(main.app)


def item(**kw):
    return {"kind": "screenshot", "sha256": H, "capturedAt": "2026-12-10T21:04:00+06:00", "platform": "Facebook",
            "url": "https://facebook.com/x", **kw}


# ---- evidence log ----
@pytest.mark.skipif(not LAW, reason="official law file not present")
def test_evidence_quotes_are_the_official_65B_words():
    sys.path.insert(0, str(ROOT / "scripts"))
    import build_law_library as B
    acts = B.load(LAW)
    act = next(a for a in acts.values() if a["text"] and "Evidence Act" in a.get("name", a.get("title", "")))
    text = " ".join(B.clean(B.sections(act["text"])["65B"][1]).split())
    for q in modes.QUOTES:
        for part in q["text"].split("…"):
            assert part.strip() in text, q["section"]


def test_evidence_log_shape_and_hash(client):
    r = client.post("/api/evidence/record", json={"items": [item(), item(kind="link", sha256="b" * 64)]})
    assert r.status_code == 200
    j = r.json()
    assert [x["n"] for x in j["log"]["rows"]] == [1, 2] and len(j["log"]["logHash"]) == 64
    assert j["law"]["status"] == "general" and j["law"]["source"]["url"] and j["law"]["checkedOn"]
    assert {q["section"] for q in j["quotes"]} == {"65B(1)", "65B(4)"} and j["reviewStatus"] == "needs_human_review"
    assert "lawyer" in j["legalNote"]["en"] and "admissible" not in j["legalNote"]["en"]  # never claims sufficiency
    assert any("Facebook" in t["en"] for t in j["captureTips"])
    again = client.post("/api/evidence/record", json={"items": [item(), item(kind="link", sha256="b" * 64)]}).json()
    swapped = client.post("/api/evidence/record", json={"items": [item(kind="link", sha256="b" * 64), item()]}).json()
    assert again["log"]["logHash"] == j["log"]["logHash"] != swapped["log"]["logHash"]


def test_evidence_rejects_bad_input(client):
    for bad in (item(sha256="xyz"), item(url="javascript:alert(1)"), item(capturedAt="yesterday"), item(kind="photo")):
        assert client.post("/api/evidence/record", json={"items": [bad]}).status_code == 422
    assert client.post("/api/evidence/record", json={"items": []}).status_code == 422


def test_evidence_note_gets_the_crisis_check(client):
    j = client.post("/api/evidence/record", json={"items": [item(note="ami nijeke sesh kore dibo")], "ageBand": "under18"}).json()
    assert j["danger"]["kind"] == "selfharm" and "1098" in [s["phone"] for s in j["danger"]["services"]]
