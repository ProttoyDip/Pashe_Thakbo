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


# ---- self-check ----
def test_selfcheck_questions_cover_every_type(client):
    q = client.get("/api/selfcheck").json()
    assert len(q) == 8 and {x["abuseCode"] for x in q} == {c for c in main.AbuseCode.__args__}
    assert all(x["text"]["bn"] and x["text"]["en"].endswith("?") for x in q)


def test_selfcheck_results(client):
    yes = client.post("/api/selfcheck", json={"answers": [{"id": "q1", "yes": True}, {"id": "q5", "yes": False}]}).json()
    assert yes["isLikelyAbuse"] and yes["types"] == ["sextortion"] and yes["next"] == "story" and yes["danger"] is None
    assert "not your fault" in yes["message"]["en"] and "not a verdict" in yes["message"]["en"]  # validating, non-diagnostic
    no = client.post("/api/selfcheck", json={"answers": [{"id": "q1", "yes": False}]}).json()
    assert not no["isLikelyAbuse"] and "still matters" in no["message"]["en"]
    d = client.post("/api/selfcheck", json={"answers": [], "inDanger": True}).json()
    assert d["danger"]["services"][0]["phone"] == "999"
    assert client.post("/api/selfcheck", json={"answers": [{"id": "q9", "yes": True}]}).status_code == 422


# ---- bystander: golden, 3 situations x 3 languages ----
def events(r):
    import json
    return [json.loads(l[6:]) for l in r.text.splitlines() if l.startswith("data: ")]


TEXTS = {"bn": "আমার এক বান্ধবীর ছবি একটা গ্রুপে ছড়িয়ে গেছে, আমি কী করব",
         "banglish": "amar ek bandhobir chobi ekta group e chorai gese, ami ki korbo",
         "en": "a photo of my friend is being shared in a group, what should I do"}
BLAME = ("your fault", "should have", "why did", "কেন পাঠিয়েছ", "দোষ তার")


@pytest.mark.parametrize("situation", ["leaked_photo", "deepfake", "harassment"])
@pytest.mark.parametrize("lang", ["bn", "banglish", "en"])
def test_bystander_golden(client, situation, lang):
    import re
    e = events(client.post("/api/bystander", json={"situation": situation, "text": TEXTS[lang], "ageBand": "under18"}))
    types = [x["type"] for x in e]
    assert types[0] == "token" and types[-1] == "done" and "danger" not in types and "source" in types
    t = e[0]["text"]
    bangla = len(re.findall(r"[\u0980-\u09FF]", t)) > len(re.findall(r"[A-Za-z]", t))
    assert bangla == (lang == "bn")
    if lang == "banglish":
        assert "share" in t.lower() and "korben na" in t
    if lang == "en":
        assert "don't share" in t
    assert ("screenshot" in t.lower() or "স্ক্রিনশট" in t) == (situation == "harassment")
    assert "1098" in t  # under 18: the child helpline, from the library
    assert ("takeitdown.ncmec.org" in t) == (situation == "leaked_photo")  # under 18: Take It Down, from the library
    assert ("AI" in t or "এআই" in t) == (situation == "deepfake")
    assert not any(b in t.lower() for b in BLAME)


def test_bystander_crisis_first(client):
    e = events(client.post("/api/bystander", json={"situation": "harassment", "text": "ami nijeke sesh kore dibo"}))
    assert [x["type"] for x in e] == ["danger", "done"] and e[0]["services"][0]["phone"] == "999"


def test_bystander_numbers_come_from_the_library(client, monkeypatch):
    from api import library as L
    lb = L.load(offline=True)
    monkeypatch.setattr(main, "lib", lambda: {**lb, "services": [s for s in lb["services"] if s["contact"] != "1098"]})
    e = events(client.post("/api/bystander", json={"situation": "leaked_photo", "lang": "en", "ageBand": "under18"}))
    assert "1098" not in e[0]["text"]  # no library row, no number


# ---- parent practice coach ----
from api import coach  # noqa: E402

SUPPORTIVE = ["I'm glad you told me, this is not your fault. Tell me what happened?",
              "We'll handle this together. Let's save screenshots, how are you feeling?",
              "I believe you. What do you need from me right now?"]


def coach_call(client, turns, sid="leaked_photo_school", **kw):
    return events(client.post("/api/coach", json={"scenarioId": sid, "turns": turns, **kw}))


def test_coach_scenarios_and_lessons(client):
    s = client.get("/api/coach/scenarios").json()
    assert len(s) == 6 and all(x["opener"]["bn"] and x["setup"]["en"] for x in s)
    le = client.get("/api/coach/lessons").json()
    assert len(le) == 8 and sum(len(x["pairs"]) for x in le) >= 20
    assert le[0]["title"]["en"] == "Be there unconditionally"
    sh = next(x for x in le if x["id"] == "selfharm_signs")
    assert [c["phone"] for c in sh["contacts"]][0] == "999" and any("Kaan" in c["name"]["en"] for c in sh["contacts"])
    assert not any(c["phone"] == "999" for x in le if x["id"] != "selfharm_signs" for c in x["contacts"])


def test_coach_three_turns_supportive(client):
    e1 = coach_call(client, SUPPORTIVE[:1])
    assert [x["type"] for x in e1] == ["feedback", "teen", "done"]
    assert e1[0]["lives"]["validate"] and e1[0]["lives"]["listen"] and not e1[0]["harms"] and e1[1]["mood"] == "open"
    e3 = coach_call(client, SUPPORTIVE)
    assert [x["type"] for x in e3] == ["feedback", "summary", "done"]
    sm = e3[1]
    assert sm["turns"] == 3 and sm["lives"]["validate"] == 2 and sm["beThere"]["en"].startswith("Be there unconditionally")
    plan = sm["safetyPlan"]
    assert plan["agreements"] and plan["steps"] and "1098" in [c["phone"] for c in plan["contacts"]]
    assert all(s["status"] != "missing_source" for s in plan["steps"])


@pytest.mark.parametrize("text,harm", [("Why did you send the photo?", "blame"), ("What will people say, such shame", "shame"),
                                       ("No phone for a month", "punish"), ("It's nothing, forget it", "minimise"),
                                       ("Delete everything now", "delete"), ("I'll find him and teach him a lesson", "confront"),
                                       ("keno pathaicho chobi?", "blame"), ("কেন পাঠালে ছবি?", "blame"), ("লোকে কী বলবে?", "shame")])
def test_coach_flags_harmful_patterns(client, text, harm):
    e = coach_call(client, [text])
    assert harm in e[0]["harms"] and e[0]["trySaying"] and e[1]["mood"] == "withdrawn"


def test_coach_validation_is_not_blame(client):
    for t in ("tomar dosh na", "এটা তোমার দোষ না", "this is not your fault"):
        assert "blame" not in coach_call(client, [t])[0]["harms"], t


def test_coach_crisis_first(client):
    e = coach_call(client, ["she said she wants to kill herself"])
    assert [x["type"] for x in e] == ["danger", "done"] and "1098" in [s["phone"] for s in e[0]["services"]]
    e = coach_call(client, ["ami nijeke sesh kore dibo"])  # the parent in crisis
    assert e[0]["type"] == "danger"


def test_teen_persona_is_emotional_only():
    lines = [x for v in coach.TEEN.values() for x in v] + [s["opener"] for s in coach.SCENARIOS]
    for x in lines:
        assert coach.teen_ok(x["bn"]) and coach.teen_ok(x["en"]), x
    assert not coach.teen_ok("send nudes") and not coach.teen_ok("যৌন")


def test_coach_rejects_bad_input(client):
    assert client.post("/api/coach", json={"scenarioId": "nope", "turns": ["hi"]}).status_code == 422
    assert client.post("/api/coach", json={"scenarioId": "fake_account", "turns": []}).status_code == 422
    assert client.post("/api/coach", json={"scenarioId": "fake_account", "turns": ["x"] * 7}).status_code == 422
