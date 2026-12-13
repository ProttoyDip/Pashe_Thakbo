"""Golden stories for the story-first protocol (LIVES/PFA, api/protocol.py), MOCK mode (keyword classifier, seed
library, template agent), plus the LLM paths with a scripted provider. Every story is fictional.

Each story: POST /api/story -> tap through the questions in /api/chat -> the support turn. Checked:
  order   reflect -> question -> urgent -> plan -> close
  facts   no number, law or link in any reply unless it is in that code's library tool results
"""
import json

import pytest
from fastapi.testclient import TestClient

from api import agent, limits, llm, main, protocol as P, safety
from api import library as L

ANSWER = {"safe": "unsure", "deadline": "yes", "evidence": "no"}
# (id, who, ageBand, story, expected label, reply language)
GOLDEN = [
    ("G01-sextortion-en", "self", "adult", "He is blackmailing me: he wants 20000 taka by tonight or he posts my photos.", "sextortion", "en"),
    ("G02-leaked-bn", "self", "adult", "আমার ছবি ভাইরাল করে দিয়েছে, সবাই দেখছে, আমি কী করব বুঝতে পারছি না", "leaked_image", "bn"),
    ("G03-deepfake-banglish", "self", "adult", "keu amar deepfake video banaise, ami khub bhoy pacchi", "deepfake", "banglish"),
    ("G04-fake-en", "self", "adult", "Someone made a fake profile with my name and is messaging my friends.", "fake_profile", "en"),
    ("G05-hacked-banglish", "self", "adult", "amar facebook hack hoye geche, ami kichu korte parchi na", "hacked", "banglish"),
    ("G06-stalking-bn", "self", "adult", "একজন আমার পিছু নিচ্ছে, অনলাইনে সব জায়গায় নজর রাখছে", "stalking", "bn"),
    ("G07-threats-en", "self", "adult", "He sends me threat messages every night from new numbers.", "threats", "en"),
    ("G08-doxxing-banglish", "self", "adult", "keu amar basar thikana group e post kore dise, ami onek bhoy pacchi", "doxxing", "banglish"),
    ("G09-unclear-en", "self", "adult", "Something bad is happening online and I don't know what to do.", "unclear", "en"),
    ("G10-family-bn", "other", "adult", "আমার বোনকে একজন ব্ল্যাকমেইল করছে, ও খুব ভয় পাচ্ছে", "sextortion", "bn"),
    ("G11-under18-en", "self", "under18", "A boy from school made my pics go viral in our class group.", "leaked_image", "en"),
    ("G12-all-answered-en", "self", "adult", "I'm safe at home. He demands money or he will leak my video. I saved screenshots.", "leaked_image", "en"),
]


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    limits.reset()
    monkeypatch.setattr(agent, "SESSIONS", {})
    monkeypatch.setenv("MOCK", "1")


def events(r):
    return [json.loads(x[6:]) for x in r.text.splitlines() if x.startswith("data: ")]


def tokens(ev):
    return "".join(e["text"] for e in ev if e["type"] == "token")


def conversation(c, who, age, story):
    """Run one story to the end. Returns (story response, [(question id or None, reply text, events)])."""
    sid = c.post("/api/session").json()["sessionId"]
    d = c.post("/api/story", json={"sessionId": sid, "who": who, "ageBand": age, "text": story}).json()
    turns, q = [], d["nextQuestion"]
    for _ in range(6):
        if q is None:
            body = {"message": "ok"}
        elif q["id"] == "type":
            body = {"message": "Threats", "quickReply": {"question": "type", "option": "threats"}}
        elif q["id"] in ANSWER:
            body = {"message": "ok", "quickReply": {"question": q["id"], "option": ANSWER[q["id"]]}}
        else:
            break  # the complaint question: the protocol is done
        ev = events(c.post("/api/chat", json={"sessionId": sid, "who": who, "age": age, **body}))
        assert ev[-1]["type"] == "done" and not any(e["type"] in ("danger", "error") for e in ev)
        qr = next((e for e in ev if e["type"] == "quick_replies"), None)
        turns.append((qr and qr["question"], tokens(ev), ev))
        q = qr and {"id": qr["question"]}
    return d, turns


def allowed_facts(code, who, age):
    lib = L.load(True)
    return json.dumps([L.plan(lib, code, who, age), L.danger_services(lib, age, True), L.procedure(lib)], ensure_ascii=False)


@pytest.mark.parametrize("gid,who,age,story,label,lang", GOLDEN, ids=[g[0] for g in GOLDEN])
def test_golden_story(gid, who, age, story, label, lang):
    c = TestClient(main.app)
    d, turns = conversation(c, who, age, story)
    assert d["danger"] is None and d["label"] == label
    assert d["reflection"].endswith(P.say(P.NO_BLAME[who], lang)) and d["validation"] == P.say(P.VALIDATE, lang)
    if who == "other":
        assert d["reflection"].startswith(P.say(P.REFLECT_OTHER, lang))
    # one question per turn, at most 3 protocol questions, never one the story already answered
    asked = [d["nextQuestion"]["id"]] if d["nextQuestion"] else []
    asked += [q for q, _, _ in turns if q]
    proto_qs = [q for q in asked if q in P.QUESTIONS]
    assert len(proto_qs) == len(set(proto_qs)) <= 3
    pre = P.new_state(story, None, who, age, None, lang)["answers"]
    assert not set(proto_qs) & set(pre)
    if gid.startswith("G12"):
        assert proto_qs == [] and set(pre) == set(P.QUESTIONS)
    assert asked[-1] == "complaint"
    # the order: reflect -> question -> urgent -> plan -> close
    code = "threats" if label == "unclear" else label
    support = turns[-1][1]
    full = " ".join([d["reflection"], d["validation"], (d["nextQuestion"] or {}).get("text", "")] + [t for _, t, _ in turns])
    marks = [d["reflection"], P.say(P.URGENT_HEAD, lang), P.say(P.PLAN_HEAD, lang), P.say(P.HELP_HEAD, lang),
             P.say(P.ASK["complaint"]["self"], lang)]
    if d["nextQuestion"]:
        marks.insert(1, d["nextQuestion"]["text"])
    pos = [full.find(m) for m in marks]
    assert -1 not in pos and pos == sorted(pos), (gid, list(zip(marks, pos)))
    # urgent steps follow the answers and the age band
    if code == "sextortion" or gid in ("G12-all-answered-en",) or "deadline" in proto_qs:
        assert P.say(P.U_DEMAND, lang) in support
    assert P.say(P.U_EVIDENCE, lang) in support
    if code in P.IMAGE_CODES:
        assert ("Take It Down" if age == "under18" else "StopNCII") in support
    assert ("1098" in support) == (age == "under18")
    if "safe" in proto_qs:  # "Not sure" -> 999 first
        assert "999" in support.split(P.say(P.PLAN_HEAD, lang))[0]
    # no fact unless it came from a tool: the guard over the library tool results cuts nothing
    for _, text, _ in turns:
        assert safety.guard(text, allowed_facts(code, who, age), "bn" if lang == "bn" else "en")[1] == 0, (gid, text)
        assert safety.NOTE["en"] not in text and safety.NOTE["bn"] not in text
    # buttons: every question came with options; tool calls only on the support turn
    for q, _, ev in turns:
        if q:
            qr = next(e for e in ev if e["type"] == "quick_replies")
            assert qr["options"] and all(set(o["label"]) == {"bn", "en"} for o in qr["options"])
    assert [e["name"] for e in turns[-1][2] if e["type"] == "tool_call"][:3] == ["find_help", "get_plan", "get_laws"]
    assert all(e["type"] != "tool_call" for _, _, ev in turns[:-1] for e in ev)


def test_unclear_story_asks_the_type_with_the_cards():
    c = TestClient(main.app)
    sid = c.post("/api/session").json()["sessionId"]
    d = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult", "text": "I'm safe. I saved screenshots. Something weird happened, he demands money."}).json()
    assert d["action"] == "ask_or_show_cards" and d["nextQuestion"]["id"] == "type"
    assert [o["id"] for o in d["nextQuestion"]["options"]] == agent.CODES


def test_safe_no_shows_the_crisis_screen():
    c = TestClient(main.app)
    sid = c.post("/api/session").json()["sessionId"]
    c.post("/api/story", json={"sessionId": sid, "ageBand": "under18", "text": "someone is blackmailing me"})
    ev = events(c.post("/api/chat", json={"sessionId": sid, "age": "under18", "message": "No, in danger",
                                          "quickReply": {"question": "safe", "option": "no"}}))
    assert [e["type"] for e in ev] == ["danger", "done"] and "1098" in [s["phone"] for s in ev[0]["services"]]


def test_complaint_yes_opens_the_complaint_tool():
    c = TestClient(main.app)
    d, turns = conversation(c, "self", "adult", GOLDEN[11][3])
    sid = next(iter(agent.SESSIONS))
    ev = events(c.post("/api/chat", json={"sessionId": sid, "age": "adult", "message": "Yes",
                                          "quickReply": {"question": "complaint", "option": "yes"}}))
    assert [e["tool"] for e in ev if e["type"] == "tool_call"] == ["complaint"]
    # the complaint text exactly, then (A1) the case-file offer with its buttons
    assert tokens(ev) == P.COMPLAINT_OPEN["en"] + "\n\n" + P.ASK["casefile"]["self"]["en"]
    assert next(e for e in ev if e["type"] == "quick_replies")["question"] == "casefile"


def test_story_danger_first_without_a_session():
    c = TestClient(main.app)
    d = c.post("/api/story", json={"ageBand": "adult", "text": "he is outside my house and says he will kill me"}).json()
    assert d["danger"]["kind"] == "danger" and d["reflection"] is None and d["label"] is None
    d = c.post("/api/story", json={"ageBand": "adult", "transcript": "ami nijeke sesh kore dibo"}).json()
    assert d["danger"]["kind"] == "selfharm"
    assert c.post("/api/story", json={"ageBand": "adult", "text": "he hacked my account"}).status_code == 404
    assert c.post("/api/story", json={"ageBand": "adult"}).status_code == 422


def test_story_harmful_intent_is_refused():
    c = TestClient(main.app)
    sid = c.post("/api/session").json()["sessionId"]
    d = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult", "text": "how do I hack her facebook"}).json()
    assert d["reflection"] == agent.REFUSE["en"] and d["nextQuestion"] is None and d["label"] is None


def scripted(monkeypatch, mirror, body):
    """Real mode with a scripted LLM: the first call is the mirror sentence, later ones the support body."""
    seed = L.load(True)
    monkeypatch.setenv("MOCK", "0")
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setattr(L, "load", lambda offline=False: seed)
    monkeypatch.setattr(main, "classify_raw", lambda t: {"label": "sextortion", "confidence": 0.95,
                                                         "action": "confirm_with_user", "top3": []})
    replies = iter([mirror] + [body] * 5)
    monkeypatch.setattr(llm, "complete", lambda *a, **k: ({"content": next(replies)}, "scripted"))


def test_llm_mirror_is_used_and_invented_facts_never_reach_her(monkeypatch):
    scripted(monkeypatch, "You are being pressured with your photos and you feel trapped.",
             "1. Report it now to the Online Harassment Act desk at 01711223344 or bit.ly/x\n2. Keep the screenshots.")
    c = TestClient(main.app)
    d, turns = conversation(c, "self", "adult", GOLDEN[11][3])
    assert d["reflection"] == "You are being pressured with your photos and you feel trapped. This is not your fault."
    support = turns[-1][1]
    for bad in ("01711223344", "bit.ly", "Online Harassment Act"):
        assert bad not in support
    assert safety.NOTE["en"] in support and "Keep the screenshots" in support
    order = [support.find(P.URGENT_HEAD["en"]), support.find("Keep the screenshots"), support.find(P.HELP_HEAD["en"]),
             support.find(P.ASK["complaint"]["self"]["en"])]
    assert -1 not in order and order == sorted(order)


@pytest.mark.parametrize("mirror", ["Call 01711223344 now, you poor thing.", "Are you okay?", "", "<think>x</think>",
                                    "মনে হচ্ছে কেউ আপনাকে চাপ দিচ্ছে।", "word " * 45,
                                    "Tumi bolcho keu tomake blackmail korche.",
                                    "Apni bolchen keu apnake blackmail korche."])
def test_llm_mirror_with_facts_questions_or_wrong_language_falls_back(monkeypatch, mirror):
    scripted(monkeypatch, mirror, "ok")
    c = TestClient(main.app)
    sid = c.post("/api/session").json()["sessionId"]
    d = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult", "text": "he is blackmailing me with my photos"}).json()
    assert d["reflection"] == f"{P.REFLECT['sextortion']['en']} {P.NO_BLAME['self']['en']}"


@pytest.mark.parametrize("qr", [{"question": "safe", "option": "foo"}, {"question": "deadline", "option": "yes"}])
def test_a_tap_that_is_not_a_shown_option_is_asked_again(qr):
    c = TestClient(main.app)
    sid = c.post("/api/session").json()["sessionId"]
    d = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult", "text": "he is blackmailing me with my photos"}).json()
    assert d["nextQuestion"]["id"] == "safe"
    ev = events(c.post("/api/chat", json={"sessionId": sid, "age": "adult", "message": "x", "quickReply": qr}))
    q = next(e for e in ev if e["type"] == "quick_replies")
    assert q["question"] == "safe" and [o["id"] for o in q["options"]] == [o["id"] for o in d["nextQuestion"]["options"]]
    assert tokens(ev).strip() == d["nextQuestion"]["text"].strip()
    st = agent.SESSIONS[sid]["proto"]
    assert st["pending"] == "safe" and "safe" not in st["answers"]


@pytest.mark.parametrize("text,lang", [("hi", "en"), ("Hello Bondhu, how are you?", "en"), ("ok", "en"), ("test", "en"),
                                       ("হ্যালো", "bn"), ("ঠিক আছে", "bn"), ("হাই, কেমন আছেন?", "bn"),
                                       ("assalamualaikum", "banglish"), ("salam apu", "banglish")])
def test_story_without_a_story_gets_an_invitation_in_her_language(text, lang):
    c = TestClient(main.app)
    sid = c.post("/api/session").json()["sessionId"]
    d = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult", "text": text}).json()
    assert d["action"] == "invite" and d["reflection"] == agent.INVITE[lang]
    assert d["validation"] is None and d["nextQuestion"] is None and d["danger"] is None and d["label"] is None
    # no "You said hi" mirror and no "not your fault" line
    assert "said" not in d["reflection"] and "fault" not in d["reflection"] and "দোষ" not in d["reflection"]
    # the real story afterwards gets the reflection and the safety question as before
    d = c.post("/api/story", json={"sessionId": sid, "ageBand": "adult", "text": "He sends me threat messages every night."}).json()
    assert d["action"] != "invite" and d["reflection"] and d["nextQuestion"]["id"] == "safe"


@pytest.mark.parametrize("text", ["help me", "Please help!", "bachao", "বাঁচাও", "ami nijeke sesh kore dibo"])
def test_a_short_crisis_message_still_reaches_the_crisis_path(text):
    c = TestClient(main.app)
    d = c.post("/api/story", json={"ageBand": "adult", "text": text}).json()
    assert d["danger"] and d["danger"]["services"] and d["action"] is None and d["reflection"] is None


def test_ache_is_not_banglish():
    assert agent.lang_of("My back and neck ache, my legs ache too") == "en"
    assert agent.lang_of("amar kichu chobi ache") == "banglish"
