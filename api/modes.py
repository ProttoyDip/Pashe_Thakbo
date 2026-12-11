"""The final's new modes: evidence log, self-check, device safety, case next step, bystander guidance, and the MOCK=1
fixtures for coach / case build / voice until those are built. Pure functions and data; the routes are in main.py.

Nothing here stores or logs what she sends: the evidence log is built from hashes and metadata computed on her
phone, returned to her, and forgotten.
"""
import hashlib
import json
from typing import Literal, Optional

from pydantic import BaseModel, Field

from api import library as L
from api import protocol as P


def B(bn: str, en: str) -> dict:
    return {"bn": bn, "en": en}


# ---- evidence log (A4) -----------------------------------------------------------------------------------------
EVIDENCE_ACT = "https://bdlaws.minlaw.gov.bd/act-24.html"
# exact words of the Evidence Act 1872 s65B (data/legal); "…" marks a cut. api/tests checks they are in the official text.
QUOTES = [
    {"section": "65B(1)", "url": EVIDENCE_ACT,
     "text": "any information contained in a digital record which is printed on a paper, stored, recorded or copied in "
             "optical or magnetic media produced by a computer … shall be deemed to be also a document, if the conditions "
             "mentioned in this section are satisfied"},
    {"section": "65B(4)", "url": EVIDENCE_ACT,
     "text": "a certificate containing any of the following things, that is to say,- (a) identifying the digital record "
             "containing the statement and describing the manner in which it was produced; … purporting to be signed by a "
             "person occupying a responsible official position"},
]
LEGAL_NOTE = B(
    "এই তালিকা আপনার প্রমাণের একটি সাজানো রেকর্ড: কোন ছবি বা লিংক কখন, কীভাবে সংরক্ষণ করেছেন, আর প্রতিটি ফাইলের ডিজিটাল "
    "ছাপ (SHA-256)। পরে ফাইল বদলালে ছাপ মিলবে না, তাই এটি দেখায় যে প্রমাণ বদলানো হয়নি। সাক্ষ্য আইনের ধারা ৬৫খ অনুযায়ী "
    "ডিজিটাল রেকর্ডের প্রিন্ট বা কপি শর্ত পূরণ হলে দলিল হিসেবে গণ্য হতে পারে। এই তালিকা নিজে আদালতে যথেষ্ট কিনা তা একজন "
    "আইনজীবী বা তদন্ত কর্মকর্তা বলবেন।",
    "This log is an organised record of your evidence: what you saved, when and how, and a digital fingerprint "
    "(SHA-256) of each file. If a file is changed later its fingerprint will not match, so the log helps show the "
    "evidence was not altered (authenticity, chain of custody). Under section 65B of the Evidence Act, printouts or "
    "copies of digital records can count as documents if its conditions are met. Whether this log is enough for a "
    "court is for a lawyer or the investigating officer to say.")
CERTIFICATE_GUIDE = B(
    "ধারা ৬৫খ(৪) একটি সার্টিফিকেটের কথা বলে: এতে ডিজিটাল রেকর্ডটি চিহ্নিত করা হয়, কীভাবে তৈরি হয়েছে ও কোন যন্ত্রে তা বলা হয়, "
    "এবং সংশ্লিষ্ট যন্ত্র পরিচালনা বা সংশ্লিষ্ট কাজ ব্যবস্থাপনার ক্ষেত্রে দায়িত্বশীল পদে থাকা একজন ব্যক্তি সই করেন। ধারা ৬৫খ(২) "
    "কিছু শর্তও দেয়, যেমন যন্ত্রটি তখন ঠিকভাবে চলছিল। কে সই করবেন ও কী লিখবেন, তা একজন আইনজীবী বা তদন্ত কর্মকর্তা আপনাকে "
    "দেখিয়ে দেবেন। এই তালিকা তাদের দেখান; মূল ফাইলগুলো ফোনে অপরিবর্তিত রাখুন।",
    "Section 65B(4) describes a certificate that identifies the digital record, describes how it was produced and the "
    "device involved, and is signed by a person occupying a responsible official position in relation to the "
    "operation of the relevant device or the management of the relevant activities. Section 65B(2) also sets "
    "conditions, for example that the device was operating properly. A lawyer or the investigating officer will guide "
    "you on who signs it and what it says. Show them this log, and keep the original files unchanged on your phone.")
CAPTURE_TIPS = [
    B("পুরো স্ক্রিনের স্ক্রিনশট নিন, যাতে প্রোফাইলের নাম বা লিংক এবং তারিখ ও সময় দেখা যায়।",
      "Take full-screen screenshots that show the profile name or link and the date and time."),
    B("পোস্ট, প্রোফাইল ও মেসেজের লিংক কপি করে রাখুন।", "Copy and save the links to the post, profile and messages."),
    B("ছবি এডিট, ক্রপ বা ফিল্টার করবেন না; মূল ফাইল রাখুন।", "Do not edit, crop or filter the images; keep the originals."),
    B("প্রমাণ অন্য কাউকে ফরোয়ার্ড করবেন না।", "Do not forward the evidence to other people."),
    B("চ্যাট মুছবেন না, ব্লক করার আগে প্রমাণ সংরক্ষণ করুন।", "Do not delete the chat; save the evidence before you block."),
    B("একটি নিরাপদ জায়গায় ব্যাকআপ রাখুন (যেমন নিজের ইমেইল বা পাসওয়ার্ড-সুরক্ষিত ড্রাইভ)।",
      "Back it up somewhere safe (for example your own email or a password-protected drive)."),
]
PLATFORM_TIPS = {
    "facebook": B("ফেসবুক: প্রোফাইলে গিয়ে লিংক কপি করুন; মেসেঞ্জারে সময় দেখা যায় এমন স্ক্রিনশট নিন।",
                  "Facebook: copy the profile link from the profile page; in Messenger, screenshot so the time shows."),
    "whatsapp": B("হোয়াটসঅ্যাপ: নম্বরসহ চ্যাটের স্ক্রিনশট নিন; চ্যাট মুছবেন না।",
                  "WhatsApp: screenshot the chat with the phone number visible; do not delete the chat."),
    "instagram": B("ইনস্টাগ্রাম: ইউজারনেম দেখা যায় এমন স্ক্রিনশট নিন এবং প্রোফাইল লিংক কপি করুন।",
                   "Instagram: screenshot with the username visible and copy the profile link."),
    "tiktok": B("টিকটক: ভিডিওর লিংক কপি করুন এবং অ্যাকাউন্টের নামসহ স্ক্রিনশট নিন।",
                "TikTok: copy the video link and screenshot it with the account name."),
}

def evidence_source(lib) -> dict | None:
    """The library's Evidence Act row (s65A–65B, procedure): its source and check date back the quotes."""
    r = next((r for r in lib["laws"] if r["law_name"].startswith("Evidence Act") and L.kind(r) == "procedure"), None)
    return L.law(lib, r) if r else None


def evidence_log(items: list[dict], lib) -> dict:
    rows = [{"n": i + 1, "kind": x["kind"], "platform": x["platform"], "url": x.get("url"), "capturedAt": x["capturedAt"],
             "capturedHow": x.get("capturedHow"), "sha256": x["sha256"], "note": x.get("note")}
            for i, x in enumerate(items)]
    # hash of the canonical log: any later change to a row (or its order) changes it
    log_hash = hashlib.sha256(json.dumps(rows, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    plats = sorted({x["platform"].lower() for x in items} & PLATFORM_TIPS.keys())
    return {"log": {"rows": rows, "logHash": log_hash}, "legalNote": LEGAL_NOTE, "certificateGuide": CERTIFICATE_GUIDE,
            "quotes": QUOTES, "law": evidence_source(lib), "captureTips": CAPTURE_TIPS + [PLATFORM_TIPS[p] for p in plats],
            "reviewStatus": "needs_human_review"}


# ---- "is this abuse?" self-check (A6) ----------------------------------------------------------------------------
SELFCHECK = [
    ("q1", "sextortion", B("কেউ কি আপনার ব্যক্তিগত ছবি বা ভিডিও ছড়িয়ে দেওয়ার ভয় দেখিয়ে টাকা, আরও ছবি বা কিছু করতে বলছে?",
                         "Has someone threatened to share private photos or videos of you unless you pay, send more, or do something?")),
    ("q2", "leaked_image", B("আপনার কোনো ব্যক্তিগত ছবি বা ভিডিও কি আপনার অনুমতি ছাড়া ছড়ানো হয়েছে?",
                           "Has a private photo or video of you been shared without your consent?")),
    ("q3", "deepfake", B("আপনার মতো দেখতে কোনো বানানো বা এডিট করা (এআই দিয়ে) অশালীন ছবি বা ভিডিও কি দেখেছেন?",
                       "Have you seen a fake or edited (AI-made) indecent image or video that looks like you?")),
    ("q4", "fake_profile", B("কেউ কি আপনার নামে বা আপনার ছবি দিয়ে ভুয়া অ্যাকাউন্ট খুলেছে?",
                           "Has someone made an account pretending to be you, or using your photos?")),
    ("q5", "hacked", B("কেউ কি অনুমতি ছাড়া আপনার অ্যাকাউন্টে ঢুকেছে, পাসওয়ার্ড বদলেছে বা মেসেজ পড়েছে?",
                     "Has someone got into your account, changed your password, or read your messages without permission?")),
    ("q6", "stalking", B("কেউ কি অনলাইনে বারবার আপনার পিছু নিচ্ছে, লোকেশন দেখছে বা আপনি কী করছেন নজর রাখছে?",
                       "Does someone keep following you online, tracking your location, or watching what you do?")),
    ("q7", "threats", B("আপনি কি এমন মেসেজ পাচ্ছেন যা হুমকি দেয়, ভয় দেখায় বা হয়রানি করে?",
                      "Are you getting messages that threaten, frighten or harass you?")),
    ("q8", "doxxing", B("কেউ কি ক্ষতি করার জন্য আপনার ফোন নম্বর, ঠিকানা বা অন্য ব্যক্তিগত তথ্য প্রকাশ করেছে?",
                      "Has someone posted your phone number, address or other personal details to harm you?")),
]
SELFCHECK_YES = B("আপনি যা বলছেন তা অনলাইন নির্যাতনের মতো শোনাচ্ছে। এতে আপনার কোনো দোষ নেই, এবং আপনি সাহায্য পাওয়ার যোগ্য। "
                  "এটি কোনো রায় বা রোগনির্ণয় নয়। চাইলে নিজের ভাষায় বলুন কী হয়েছে, আমরা একসাথে পরের ধাপ দেখব।",
                  "What you describe sounds like online abuse. It's not your fault, and you deserve help. This is not a verdict "
                  "or a diagnosis. If you like, tell us in your own words what happened, and we'll look at next steps together.")
SELFCHECK_NO = B("আপনার উত্তর এই তালিকার কোনোটির সাথে মেলেনি, তবে অনলাইনে কিছু যদি আপনাকে অনিরাপদ বোধ করায়, সেটাও গুরুত্বপূর্ণ। "
                 "চাইলে নিজের ভাষায় বলুন কী হয়েছে।",
                 "Your answers did not match this list, but if something online makes you feel unsafe, it still matters. "
                 "If you like, tell us in your own words what happened.")


class SelfAnswer(BaseModel):
    id: Literal["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8"]
    yes: bool


class SelfCheckIn(BaseModel):
    answers: list[SelfAnswer] = Field(max_length=8)
    inDanger: bool = Field(False, description="The 'Are you in danger right now?' toggle: true -> crisis screen")
    ageBand: Literal["adult", "under18"] = "adult"


def selfcheck_questions() -> list:
    return [{"id": i, "abuseCode": c, "text": t} for i, c, t in SELFCHECK]


def selfcheck(answers: list[dict]) -> dict:
    """Not a diagnosis: any yes points to the matching type(s) and to story-first; the story still decides."""
    yes = {a["id"] for a in answers if a["yes"]}
    types = [c for i, c, _ in SELFCHECK if i in yes]
    return {"isLikelyAbuse": bool(types), "types": types, "message": SELFCHECK_YES if types else SELFCHECK_NO,
            "next": "story"}


# ---- device / account safety (A7) --------------------------------------------------------------------------------
# shortcut: source URLs are official help pages written from knowledge; status under_review until a person opens each
SAFETY_FIRST = B("নিরাপত্তা আগে: কেউ যদি আপনার ফোনে নজর রাখে, হঠাৎ অ্যাপ মুছে ফেলা বা পাসওয়ার্ড বদলানো তাকে সতর্ক করতে পারে "
                 "এবং ঝুঁকি বাড়াতে পারে। সম্ভব হলে অন্য একটি নিরাপদ ফোন বা কম্পিউটার ব্যবহার করুন, এবং পরিবর্তনের আগে PCSW বা "
                 "একজন সহায়তাকর্মীর সাথে কথা বলুন।",
                 "Safety first: if someone may be watching your phone, suddenly removing an app or changing passwords can alert "
                 "them and may make things more dangerous. If you can, use a different, safer phone or computer, and talk to "
                 "PCSW or an advocate before you change things.")
NNEDV = {"authority": "NNEDV Safety Net (techsafety.org)", "url": "https://www.techsafety.org/resources-survivors"}
GOOGLE_HACKED = {"authority": "Google Account Help", "url": "https://support.google.com/accounts/answer/6294825"}
GOOGLE_CHECKUP = {"authority": "Google", "url": "https://myaccount.google.com/security-checkup"}
GOOGLE_LOCATION = {"authority": "Google Maps Help", "url": "https://support.google.com/maps/answer/7326816"}
GOOGLE_PERMS = {"authority": "Google Play Help", "url": "https://support.google.com/googleplay/answer/9431959"}
APPLE_SAFETY = {"authority": "Apple Personal Safety User Guide", "url": "https://support.apple.com/guide/personal-safety/welcome/web"}
APPLE_ID = {"authority": "Apple Support", "url": "https://support.apple.com/en-us/102560"}
FB_HACKED = {"authority": "Facebook Help", "url": "https://www.facebook.com/hacked"}

STEPS = {
    "safer_device": (B("সম্ভব হলে অন্য একটি নিরাপদ ফোন বা কম্পিউটার থেকে নিচের কাজগুলো করুন।",
                       "If you can, do the steps below from a different, safer phone or computer."), NNEDV),
    "evidence": (B("কিছু বদলানোর আগে যা দেখছেন তার স্ক্রিনশট রাখুন।", "Before changing anything, screenshot what you see."), NNEDV),
    "reset_pw": (B("নিরাপদ ডিভাইস থেকে পাসওয়ার্ড বদলান; নতুন পাসওয়ার্ড অন্য কোথাও ব্যবহার করবেন না।",
                   "Change the password from a safe device; do not reuse it anywhere else."), None),
    "2fa": (B("টু-স্টেপ ভেরিফিকেশন (2FA) চালু করুন।", "Turn on two-step verification (2FA)."), None),
    "sessions": (B("কোন কোন ডিভাইসে অ্যাকাউন্ট খোলা আছে দেখুন, অচেনাগুলো থেকে লগ আউট করুন।",
                   "Check which devices are logged in to your account and log out the ones you do not recognise."), None),
    "recovery": (B("রিকভারি ইমেইল ও ফোন নম্বর আপনারই আছে কিনা দেখুন।",
                   "Check that the recovery email and phone number are still yours."), None),
    "fb_hacked": (B("ফেসবুক হ্যাক হলে facebook.com/hacked থেকে অ্যাকাউন্ট ফেরত পাওয়ার চেষ্টা করুন।",
                    "If Facebook was hacked, use facebook.com/hacked to try to recover it."), FB_HACKED),
    "location": (B("লোকেশন শেয়ারিং কার সাথে চালু আছে দেখুন।", "Check who you are sharing your location with."), None),
    "apps": (B("অ্যাপের অনুমতি (লোকেশন, মাইক্রোফোন, ক্যামেরা) দেখুন; অচেনা অ্যাপ লক্ষ্য করুন, তবে মুছে ফেলার আগে নিরাপত্তার কথা ভাবুন।",
               "Review app permissions (location, microphone, camera); notice unknown apps, but think about safety before removing one."), None),
}
PLATFORM_SRC = {"android": {"reset_pw": GOOGLE_HACKED, "2fa": GOOGLE_CHECKUP, "sessions": GOOGLE_CHECKUP,
                            "recovery": GOOGLE_CHECKUP, "location": GOOGLE_LOCATION, "apps": GOOGLE_PERMS},
                "ios": {"reset_pw": APPLE_ID, "2fa": APPLE_ID, "sessions": APPLE_SAFETY, "recovery": APPLE_ID,
                        "location": APPLE_SAFETY, "apps": APPLE_SAFETY}}
ORDER = {"hacked": ("safer_device", "evidence", "reset_pw", "2fa", "sessions", "recovery", "fb_hacked"),
         "tracked": ("safer_device", "evidence", "location", "apps", "sessions", "reset_pw", "2fa")}


def device_safety(platform: str, concern: str) -> dict:
    steps = []
    for k in ORDER[concern]:
        text, src = STEPS[k]
        steps.append({"id": k, "text": text, "source": src or PLATFORM_SRC[platform][k], "status": "under_review",
                      "checkedOn": None})
    return {"platform": platform, "concern": concern, "safetyFirst": {"text": SAFETY_FIRST, "source": NNEDV},
            "steps": steps, "reviewStatus": "needs_human_review"}


# ---- case next step (A9, pure rules) ----------------------------------------------------------------------------
CaseStatus = Literal["not_started", "evidence_saved", "reported_platform", "reported_police", "police_refused",
                     "case_filed"]


class CaseNextIn(BaseModel):
    status: CaseStatus
    daysSince: int = Field(ge=0, le=3650)
    abuseCode: Literal["sextortion", "leaked_image", "deepfake", "fake_profile", "hacked", "stalking", "threats", "doxxing"]
    ageBand: Literal["adult", "under18"] = "adult"


NEXT = {
    "not_started": B("প্রথমে প্রমাণ সংরক্ষণ করুন: তারিখ ও লিংকসহ স্ক্রিনশট। তারপর প্ল্যাটফর্মে রিপোর্ট করুন।",
                     "First save the evidence: screenshots with the date and link. Then report it to the platform."),
    "evidence_saved": B("এবার প্ল্যাটফর্মে রিপোর্ট করুন, আর চাইলে PCSW-তে জানান।",
                        "Now report it to the platform, and if you want, tell PCSW."),
    "reported_platform": B("প্ল্যাটফর্মের উত্তরের অপেক্ষা করুন; রিপোর্ট নম্বর বা স্ক্রিনশট রাখুন।",
                           "Wait for the platform's reply; keep the report number or a screenshot of it."),
    "reported_police": B("তদন্ত কর্মকর্তার নাম ও মামলার নম্বর লিখে রাখুন, এবং নিয়মিত আপডেট চান।",
                         "Write down the investigating officer's name and the case number, and ask for updates."),
    "police_refused": B("থানা অভিযোগ না নিলেও আপনার পথ আছে। একজন আইনজীবী বা বিনামূল্যের আইনগত সহায়তা আপনাকে পরের ধাপ দেখাতে পারে।",
                        "If the police station refused, you still have options. A lawyer or free legal aid can show you the next step."),
    "case_filed": B("প্রমাণ নিরাপদে রাখুন এবং শুনানির তারিখগুলো লিখে রাখুন।", "Keep your evidence safe and note the hearing dates."),
}


def case_next(lib, st: str, days: int, code: str, age: str) -> dict:
    esc = None
    if st == "reported_platform" and days >= 2:
        esc = {"to": "pcsw", "reason": B("২ দিন বা বেশি হয়ে গেছে: কন্টেন্ট এখনও থাকলে PCSW-তে জানান।",
                                         "It has been 2 days or more: if the content is still up, tell PCSW.")}
    elif st == "police_refused":
        esc = {"to": "tribunal", "reason": B("থানা অভিযোগ না নিলে সরাসরি সাইবার ট্রাইব্যুনালে নালিশ করার পথ আছে; একজন আইনজীবী সাহায্য করবেন।",
                                             "When the police refuse, there is a route to complain directly to the Cyber Tribunal; a lawyer can help.")}
    elif st == "reported_police" and days >= 90:
        esc = {"to": "legal_aid", "reason": B("অনেক দিন হয়ে গেছে; তদন্তের সময়সীমা নিয়ে একজন আইনজীবীকে জিজ্ঞেস করুন।",
                                              "It has been a long time; ask a lawyer about the investigation time limit.")}
    elif st == "not_started" and code == "sextortion":
        esc = {"to": "pcsw", "reason": B("টাকা চাওয়া বা হুমকি থাকলে দেরি না করে PCSW-তে জানান।",
                                         "If there is a demand or a threat, tell PCSW without waiting.")}
    want = ["01320000888", "109"] + (["1098"] if age == "under18" else [])
    by = {r.get("contact"): r for r in lib["services"]}
    contacts = [L.service(lib, by[c]) for c in want if c in by]
    step = NEXT[st]
    if age == "under18":
        step = B(step["bn"] + " একজন বিশ্বস্ত বড় মানুষকে সাথে রাখুন।", step["en"] + " Have a trusted adult with you.")
    return {"nextStep": step, "escalate": esc, "contacts": contacts}


# ---- bystander (A5): template guidance; the route runs the crisis check first ------------------------------------
Situation = Literal["leaked_photo", "deepfake", "harassment"]
BYSTANDER = {
    "dont": {"bn": "এগিয়ে এসেছেন, এটা ভালো কাজ। ছবি বা পোস্ট শেয়ার, ডাউনলোড বা কমেন্ট করবেন না।",
             "banglish": "Apni egiye eshechen, eta bhalo kaj. Chobi ba post share, download ba comment korben na.",
             "en": "Thank you for stepping in. Please don't share, download or comment on the photo or post."},
    "report": {"bn": "প্ল্যাটফর্মে পোস্ট বা প্রোফাইলটি রিপোর্ট বোতাম দিয়ে রিপোর্ট করুন।",
               "banglish": "Platform-e post ba profile-ta report button diye report korun.",
               "en": "Report the post or profile to the platform using its report button."},
    "tell": {"bn": "যার সাথে ঘটেছে, ঠিক মনে হলে তাকে একান্তে ও নরমভাবে জানান। দোষ দেবেন না; বলুন আপনি পাশে আছেন, সিদ্ধান্ত তার।",
             "banglish": "Jar sathe hoyeche, thik mone hole take ekante, norom bhabe janan. Dosh deben na; bolun apni pashe achen, siddhanto tar.",
             "en": "If it feels right, tell the person privately and gently. Don't blame them; say you're there for them and the choices are theirs."},
    "harass": {"bn": "হয়রানির স্ক্রিনশট রাখতে পারেন, তবে তা শুধু তাকেই দিন, অন্য কাউকে নয়।",
               "banglish": "Harassment-er screenshot rakhte paren, kintu shudhu takei din, onno karo ke na.",
               "en": "You can keep screenshots of the harassment, but give them only to that person, no one else."},
    "fake": {"bn": "এটি এআই দিয়ে বানানো হতে পারে। 'আসল কিনা' জিজ্ঞেস করবেন না বা আলোচনা করবেন না; বলুন, যেটা ছড়ানো হচ্ছে তাতে তার দোষ নেই।",
             "banglish": "Eta AI diye banano hote pare. 'Ashol kina' jiggesh korben na ba alochona korben na; bolun, ja chorano hocche tate tar dosh nei.",
             "en": "It may be AI-made. Don't ask or debate whether it's real; tell them that what is being spread is not their fault."},
    "ncii": {"bn": "তাকে জানাতে পারেন: {name} ({url}) দিয়ে ছবিটি আরও ছড়ানো আটকানোর চেষ্টা করা যায়, ছবি নিজের ফোন থেকে না পাঠিয়েই।",
             "banglish": "Take janate paren: {name} ({url}) diye chobi-ta aro chorano atkanor cheshta kora jay, chobi nijer phone theke na pathiyei.",
             "en": "You can tell them: {name} ({url}) can help stop the image spreading further, without the image leaving their phone."},
    "child": {"bn": "সে ১৮ বছরের কম হলে একজন বিশ্বস্ত বড় মানুষকে জানান; শিশু হেল্পলাইন {n}-এ কল করা যায়।",
              "banglish": "Se 18 bochorer kom hole ekjon bishwasto boro manush-ke janan; child helpline {n}-e call kora jay.",
              "en": "If they are under 18, tell a trusted adult; you can also call the Child Helpline {n}."},
}


class BystanderIn(BaseModel):
    sessionId: Optional[str] = Field(None, pattern=r"^[0-9a-f]{32}$")
    situation: Situation
    ageBand: Literal["adult", "under18"] = "adult"
    text: Optional[str] = Field(None, max_length=4000, description="What they saw, optional: crisis-checked, never stored")
    lang: Optional[Literal["bn", "banglish", "en"]] = Field(None, description="Default: detected from text, else bn")


def bystander_reply(lib, situation: str, age: str, lang: str) -> tuple[str, list]:
    keys = ["dont", "report", "tell"] + {"harassment": ["harass"], "deepfake": ["fake"]}.get(situation, [])
    lines = [P.say(BYSTANDER[k], lang) for k in keys]
    if situation == "leaked_photo":  # the hash-matching service for her age, only if the library has it (sourced)
        host = "takeitdown" if age == "under18" else "stopncii"
        svc = next((L.service(lib, r) for r in lib["services"] if host in (r.get("contact") or "")), None)
        if svc and svc["status"] == "general":
            lines.append(P.say(BYSTANDER["ncii"], lang).format(name=svc["name"]["en"], url=svc["website"]))
    services = L.danger_services(lib, age, child=age == "under18")
    n = next((s["phone"] for s in services if s.get("phone") == "1098"), None)
    if age == "under18" and n:
        lines.append(P.say(BYSTANDER["child"], lang).format(n=n))
    return "\n".join(f"- {x}" for x in lines), services


# ---- MOCK=1 fixtures (the shapes are the contract; the real versions replace these) -------------------------------
COACH_SCENARIOS = [
    {"id": "leaked_photo_school", "title": B("স্কুলে ছবি ছড়িয়ে গেছে", "A photo spread at school"), "ageBand": "under18"},
    {"id": "sextortion_demand", "title": B("ছবি দিয়ে টাকা চাইছে", "Someone is demanding money over photos"), "ageBand": "under18"},
    {"id": "fake_account", "title": B("নামে ভুয়া আইডি", "A fake account in her name"), "ageBand": "under18"},
    {"id": "hacked_account", "title": B("অ্যাকাউন্ট হ্যাক", "Her account was hacked"), "ageBand": "under18"},
    {"id": "harassing_messages", "title": B("হুমকির মেসেজ", "Threatening messages"), "ageBand": "under18"},
    {"id": "deepfake_rumour", "title": B("এআই দিয়ে বানানো ছবি", "An AI-made image"), "ageBand": "under18"},
]
COACH_LESSONS = [
    {"id": "be_there", "title": B("শর্তহীনভাবে পাশে থাকুন", "Be there unconditionally"),
     "pairs": [{"insteadOf": B("তুমি ছবি পাঠালে কেন?", "Why did you send the photo?"),
                "say": B("তুমি আমাকে বলেছ, আমি খুশি। আমরা একসাথে এটা সামলাব।", "I'm glad you told me. We'll handle this together.")}]},
]


def mock_coach_events() -> list:
    return [{"type": "teen", "text": B("আমি ভয় পাচ্ছি, তুমি রাগ করবে না তো?", "I'm scared. You won't be angry, will you?")},
            {"type": "feedback", "helped": [B("আপনি শান্ত ছিলেন", "You stayed calm")], "mightHurt": [],
             "trySaying": [B("তুমি বলেছ, এটা সাহসের কাজ।", "Telling me was brave.")]},
            {"type": "done", "sessionId": None, "disclaimer": None}]


def mock_case_file(code: str = "sextortion") -> dict:
    return {"questions": None, "caseFile": {
        "abuseCode": code,
        "timeline": [{"when": "2026-12-10", "what": B("প্রথম হুমকির মেসেজ", "First threatening message")}],
        "platforms": ["facebook"], "links": ["https://www.facebook.com/example.profile"], "evidence": [],
        "actionsDone": [B("স্ক্রিনশট সংরক্ষণ", "Screenshots saved")],
        "complaintDrafts": {"pcsw": B("(খসড়া)", "(draft)"), "police": B("(খসড়া)", "(draft)")},
        "reportPack": [{"platform": "facebook", "formUrl": "https://www.facebook.com/help/contact/567360146613371",
                        "sourceUrl": "https://www.facebook.com/help/", "checkedOn": None, "status": "under_review",
                        "reportText": B("(রিপোর্টের লেখা)", "(report text)")}],
        "summary": B("(সারসংক্ষেপ)", "(summary)")}}


