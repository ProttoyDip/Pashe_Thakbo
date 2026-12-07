"""MOCK=1 classifier: a tiny keyword stand-in for the ML service (no model needed).

Everything else in mock mode is real code on offline data: the library comes from db/seed/*.json and the
chat uses the template agent (no LLM, no network).
"""
import re

KEYWORDS = [
    ("sextortion", r"blackmail|sextort|taka (?:chay|chaitese|chacche)|ব্ল্যাকমেইল|টাকা চাইছে"),
    ("leaked_image", r"leak|viral|chhori|chori(?:ye)?|share(?:d)? my (?:photo|pic|video)|ছড়িয়ে|ভাইরাল"),
    ("deepfake", r"deepfake|edit(?:ed)? (?:photo|pic|video)|fake (?:photo|pic|video|nude)|এডিট|নকল ছবি"),
    ("fake_profile", r"fake (?:id|account|profile)|impersonat|bhuya|ভুয়া"),
    ("hacked", r"hack|password|হ্যাক"),
    ("stalking", r"stalk|follow(?:ing)? me|pichu|পিছু|নজর"),
    ("threats", r"threat|hhumki|humki|হুমকি"),
    ("doxxing", r"dox|address|thikana|ঠিকানা|personal info"),
]


def classify(text: str) -> dict:
    for code, pat in KEYWORDS:
        if re.search(pat, text, re.I):
            return {"label": code, "confidence": 0.9, "action": "confirm_with_user",
                    "top3": [{"label": code, "p": 0.9}, {"label": "unclear", "p": 0.06}, {"label": "threats", "p": 0.04}]}
    return {"label": "unclear", "confidence": 0.71, "action": "ask_or_show_cards",
            "top3": [{"label": "unclear", "p": 0.71}, {"label": "stalking", "p": 0.12}, {"label": "threats", "p": 0.05}]}
