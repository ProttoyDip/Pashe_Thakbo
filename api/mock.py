"""Fixed data for MOCK=1. Shapes match the real API; text marked [MOCK] is a placeholder, not a library fact.
Helpline numbers are the ones listed for the live services table. Real content comes from Supabase in Phase 2.
"""

SRC = {"title": "[MOCK] Library source", "publisher": "[MOCK] Publisher", "url": "https://example.org/mock-source",
       "last_checked": "2026-12-01"}

CARDS = [
    {"code": "sextortion", "name_en": "Threat to share private images", "name_bn": "ব্যক্তিগত ছবি ছড়ানোর হুমকি", "card_order": 1},
    {"code": "leaked_image", "name_en": "Private image already shared", "name_bn": "ব্যক্তিগত ছবি ছড়িয়ে দেওয়া হয়েছে", "card_order": 2},
    {"code": "deepfake", "name_en": "Fake or edited image/video", "name_bn": "নকল বা এডিট করা ছবি/ভিডিও", "card_order": 3},
    {"code": "fake_profile", "name_en": "Fake account in my name", "name_bn": "আমার নামে ভুয়া অ্যাকাউন্ট", "card_order": 4},
    {"code": "hacked", "name_en": "My account was hacked", "name_bn": "আমার অ্যাকাউন্ট হ্যাক হয়েছে", "card_order": 5},
    {"code": "stalking", "name_en": "Being followed or watched", "name_bn": "পিছু নেওয়া বা নজরদারি", "card_order": 6},
    {"code": "threats", "name_en": "Threats of violence", "name_bn": "সহিংসতার হুমকি", "card_order": 7},
    {"code": "doxxing", "name_en": "My private details were posted", "name_bn": "আমার ব্যক্তিগত তথ্য প্রকাশ করা হয়েছে", "card_order": 8},
]

S999 = {"id": "mock-999", "name_en": "National Emergency Service", "name_bn": "জাতীয় জরুরি সেবা", "contact": "999",
        "best_for": "immediate danger", "age_band": "any", "hours": "24/7", "source": SRC}
S109 = {"id": "mock-109", "name_en": "Violence against women and children helpline", "name_bn": "নারী ও শিশু নির্যাতন প্রতিরোধ হেল্পলাইন",
        "contact": "109", "best_for": "violence against women and children", "age_band": "any", "hours": "24/7", "source": SRC}
S1098 = {"id": "mock-1098", "name_en": "Child Helpline", "name_bn": "চাইল্ড হেল্পলাইন", "contact": "1098",
         "best_for": "under 18", "age_band": "under18", "hours": "24/7", "source": SRC}
SKPR = {"id": "mock-kpr", "name_en": "Kaan Pete Roi", "name_bn": "কান পেতে রই", "contact": "[MOCK contact]",
        "best_for": "emotional support", "age_band": "any", "hours": "[MOCK]", "source": SRC}
SPCSW = {"id": "mock-pcsw", "name_en": "Police Cyber Support for Women (PCSW)", "name_bn": "পুলিশ সাইবার সাপোর্ট ফর উইমেন",
         "contact": "01320000888", "best_for": "online abuse complaints", "age_band": "any", "hours": "[MOCK]", "source": SRC}

HEALTH = {"status": "ok", "mock": True, "ml_up": False, "model": "mock", "llm_mode": "mock",
          "library": {"abuse_types": 8, "steps": 30, "laws": 8, "services": 7, "sources": 5}}

DANGER_WORDS = ("kill", "suicide", "mere fel", "nijeke sesh", "মেরে ফেল", "আত্মহত্যা")  # mock only; real rules in Phase 3
_seen = set()  # sessions that already got the disclaimer


def classify(text):
    if len(text.split()) < 3:
        return {"label": "unclear", "confidence": 0.71, "action": "ask_or_show_cards",
                "top3": [{"label": "unclear", "p": 0.71}, {"label": "stalking", "p": 0.12}, {"label": "threats", "p": 0.05}]}
    return {"label": "sextortion", "confidence": 0.93, "action": "confirm_with_user",
            "top3": [{"label": "sextortion", "p": 0.93}, {"label": "leaked_image", "p": 0.04}, {"label": "threats", "p": 0.01}]}


def plan(code, audience, age_band):
    steps = [{"id": f"mock-step-{i}", "step_order": i, "text_en": f"[MOCK] Step {i} for {code} ({audience})",
              "text_bn": f"[MOCK] ধাপ {i}", "source": SRC} for i in (1, 2, 3)]
    laws = [{"id": "mock-law-1", "law_name": "[MOCK] Law name", "section": "[MOCK] §", "summary_en": "[MOCK] summary",
             "summary_bn": "[MOCK] সারাংশ", "max_penalty": "[MOCK]", "source": SRC}]
    services = [SPCSW, S999] + ([S1098] if age_band == "under18" else [S109])
    return {"abuse_code": code, "steps": steps, "laws": laws, "services": services, "sources": [SRC]}


def danger_services(age_band):
    return [S999, S109] + ([S1098] if age_band == "under18" else []) + [SKPR]


def chat(session_id, message, age_band):
    if any(w in message.lower() for w in DANGER_WORDS):
        yield {"type": "danger", "message_en": "You may be in danger. Call 999 now.",
               "message_bn": "আপনি বিপদে থাকতে পারেন। এখনই ৯৯৯-এ ফোন করুন।", "services": danger_services(age_band)}
        yield {"type": "done", "session_id": session_id, "disclaimer": None}
        return
    yield {"type": "tool_call", "name": "get_plan", "args": {"abuse_code": "sextortion", "audience": "victim", "age_band": age_band}}
    for t in ("[MOCK] You are not to blame. ", "Do not pay or send anything. ", "Keep the evidence on your phone first."):
        yield {"type": "token", "text": t}
    yield {"type": "source", "source": SRC}
    first = session_id not in _seen
    _seen.add(session_id)
    yield {"type": "done", "session_id": session_id, "disclaimer": "This is information, not legal advice." if first else None}


def forget(session_id):
    _seen.discard(session_id)


def complaint(code, facts):
    what = facts["what_happened"]
    return {"draft_en": f"[MOCK draft] To PCSW: I want to report {code}. What happened: {what}",
            "draft_bn": f"[MOCK খসড়া] PCSW-এর কাছে: আমি {code} বিষয়ে অভিযোগ করতে চাই। ঘটনা: {what}",
            "send_to": SPCSW, "note": "You copy and send this yourself. We do not send or store it."}
