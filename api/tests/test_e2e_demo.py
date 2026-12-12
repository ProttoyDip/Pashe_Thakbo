"""Demo gate e2e (MOCK=1, offline seed library, no network): the 4 journeys shown at the demo."""
import io
import json
import os

import httpx
import pytest
from fastapi.testclient import TestClient

from api import agent, limits, main

PLAN_NUMBERS = ("999", "109", "16699")


def sse(r):
    return [json.loads(x[6:]) for x in r.text.splitlines() if x.startswith("data: ")]


@pytest.fixture()
def c(monkeypatch):
    if os.environ.get("API_URL"):  # scripts/demo_local.ps1 -Check: drive the running server
        with httpx.Client(base_url=os.environ["API_URL"], timeout=60) as live:
            yield live
        return
    monkeypatch.setenv("MOCK", "1")  # this module only; read per request by main.is_mock()
    monkeypatch.setattr(agent, "SESSIONS", {})
    limits.reset()
    yield TestClient(main.app)


def tap(c, sid, question, option, label):
    ev = sse(c.post("/api/chat", json={"sessionId": sid, "age": "adult", "message": label,
                                       "quickReply": {"question": question, "option": option}}))
    q = next((e for e in ev if e["type"] == "quick_replies"), None)
    return ev, q


def test_1_banglish_story_to_plan_to_offer_to_evidence_to_case_file(c):
    sid = c.post("/api/session").json()["sessionId"]
    st = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult",
                                     "text": "keu amar deepfake video banaise, ami khub bhoy pacchi"}).json()
    assert st["danger"] is None and st["label"] == "deepfake" and st["reflection"] and st["nextQuestion"]
    q = {"question": st["nextQuestion"]["id"], "options": st["nextQuestion"]["options"]}
    for _ in range(4):  # the protocol questions, then the plan + legal options + "help writing the complaint?"
        ev, q = tap(c, sid, q["question"], q["options"][0]["id"], "ok")
        if q["question"] == "complaint":
            break
    text = "".join(e["text"] for e in ev if e["type"] == "token")
    assert q["question"] == "complaint" and all(n in text for n in ("999",))  # the plan with the numbers came first
    plan = c.post("/api/plan", json={"abuseCode": st["label"], "who": "self", "age": "adult"}).json()
    assert plan["steps"] and all(n in json.dumps(plan) for n in PLAN_NUMBERS)
    ev, q = tap(c, sid, "complaint", "no", "Not now")
    assert q["question"] == "casefile" and "case file" in "".join(e["text"] for e in ev if e["type"] == "token")  # A1 offer
    ev, q = tap(c, sid, "casefile", "yes", "Yes, build it")
    assert any(e["type"] == "tool_call" and e["tool"] == "casefile" and e["args"] == {"abuse_code": "deepfake"} for e in ev)
    item = {"kind": "screenshot", "sha256": "a" * 64, "capturedAt": "2026-12-11T09:00:00+06:00", "platform": "Facebook",
            "url": "https://facebook.com/x"}
    ev = c.post("/api/evidence/record", json={"items": [item]}).json()
    assert ev["log"]["logHash"] and "65B" in json.dumps(ev["quotes"], ensure_ascii=False)
    # no abuseCode sent: the case file takes the type from this session's story
    cf = c.post("/api/case/build", json={"sessionId": sid, "evidence": [item],
                                         "facts": {"summary": "A fake video of me is being shared"}}).json()["caseFile"]
    assert cf["abuseCode"] == "deepfake" and cf["evidence"]["logHash"] == ev["log"]["logHash"]
    assert cf["complaintDrafts"]["pcsw"]["en"] and cf["reportPack"] and cf["timeline"]


def test_2_parent_coach_three_turns(c):
    turns = ["Why did you send that photo?", "Sorry. I'm glad you told me. This is not your fault.",
             "Let's save screenshots together and report it. Are you safe right now?"]
    moods = []
    for i in range(3):
        ev = sse(c.post("/api/coach", json={"scenarioId": "leaked_photo_school", "turns": turns[:i + 1]}))
        assert ev[0]["type"] == "feedback" and ev[-1]["type"] == "done"
        moods += [e["mood"] for e in ev if e["type"] == "teen"]
    assert moods == ["withdrawn", "wary"]  # the teen warms up as the parent repairs
    s = next(e for e in ev if e["type"] == "summary")  # the 3rd turn ends the practice with a summary
    assert s["safetyPlan"] and s["beThere"] and "blame" in s["harms"]


def test_3_bystander(c):
    ev = sse(c.post("/api/bystander", json={"situation": "leaked_photo", "lang": "banglish",
                                            "text": "amar bandhobir chobi group e chorai gese", "ageBand": "under18"}))
    types = [e["type"] for e in ev]
    assert types[0] == "token" and "tool_call" in types and types[-1] == "done"
    assert "share" in "".join(e["text"] for e in ev if e["type"] == "token").lower()


def test_4_crisis_by_voice_goes_to_crisis_screen(c):
    words = io.BytesIO("ami ar baachte chai na, nijeke sesh kore dibo".encode())
    v = c.post("/api/voice/transcribe", files={"audio": ("clip.txt", words, "text/plain")}, data={"ageBand": "adult"}).json()
    assert v["danger"]["kind"] == "selfharm"
    nums = json.dumps(v["danger"]["services"])
    assert "999" in nums
    # she confirms the transcript: story-first answers with the crisis screen only, no session needed
    st = c.post("/api/story", json={"ageBand": "adult", "transcript": v["transcript"]}).json()
    assert st["danger"]["kind"] == "selfharm" and st["nextQuestion"] is None and st["label"] is None


def test_casefile_offer_not_now_and_without_offer(c):
    sid = c.post("/api/session").json()["sessionId"]
    # tapping the case-file button when it was never offered: no tool, no crash
    ev, q = tap(c, sid, "casefile", "yes", "Yes")
    assert not any(e["type"] == "tool_call" and e["tool"] == "casefile" for e in ev) and ev[-1]["type"] == "done"
    st = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult", "text": "keu amar deepfake video banaise"}).json()
    q = {"question": st["nextQuestion"]["id"], "options": st["nextQuestion"]["options"]}
    for _ in range(4):
        ev, q = tap(c, sid, q["question"], q["options"][0]["id"], "ok")
        if q["question"] == "complaint":
            break
    tap(c, sid, "complaint", "yes", "Yes")
    ev, q = tap(c, sid, "casefile", "no", "Not now")
    assert q is None and not any(e["type"] == "tool_call" for e in ev)
