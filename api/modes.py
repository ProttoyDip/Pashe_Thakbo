"""The final's new modes: evidence log, self-check, device safety, case next step, bystander guidance, and the case file. Pure functions and data; the routes are in main.py.

Nothing here stores or logs what she sends: the evidence log is built from hashes and metadata computed on her
phone, returned to her, and forgotten.
"""
import hashlib
import json
import uuid
from datetime import datetime, timezone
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

UNVERIFIED_GUIDE = B("ডিজিটাল প্রমাণ আদালতে কীভাবে জমা দিতে হয়, তা একজন আইনজীবীর কাছে নিশ্চিত করুন (এখনো যাচাই করা হয়নি)।",
                     "Confirm with a lawyer how digital evidence is submitted in court (not yet verified).")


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
    plats = sorted({x["platform"].strip().lower() for x in items} & PLATFORM_TIPS.keys())
    law = evidence_source(lib)
    backed = bool(law and law["status"] == "general")  # the library row is the switch: a rejected row hides the quotes
    return {"log": {"rows": rows, "logHash": log_hash}, "legalNote": LEGAL_NOTE,
            "certificateGuide": CERTIFICATE_GUIDE if backed else UNVERIFIED_GUIDE,
            "quotes": QUOTES if backed else [], "law": law, "captureTips": CAPTURE_TIPS + [PLATFORM_TIPS[p] for p in plats],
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
# Every source page was opened and read on DEVICE_CHECKED and supports the step it backs (NNEDV Safety Net, Google
# and Apple help, Facebook Help). The wording is ours, not legal advice; needs_human_review until an advocate reviews it.
DEVICE_CHECKED = "2026-12-12"
SAFETY_FIRST = B("নিরাপত্তা আগে: কেউ যদি আপনার ফোন বা অ্যাকাউন্টে নজর রাখে, সে নিয়ন্ত্রণ হারাচ্ছে বুঝলে কিছু মানুষ আরও বিপজ্জনক আচরণ "
                 "করতে পারে। তাই অ্যাপ বা ট্র্যাকার সরানো বা পাসওয়ার্ড বদলানোর আগে ভাবুন সে কী করতে পারে। সম্ভব হলে অন্য একটি নিরাপদ "
                 "ফোন বা কম্পিউটার ব্যবহার করুন, এবং চাইলে আগে PCSW বা একজন সহায়তাকর্মীর সাথে কথা বলুন।",
                 "Safety first: if someone may be watching your phone or accounts, some abusive people become more dangerous "
                 "when they feel they have lost access. Before removing an app or tracker or changing passwords, think through "
                 "how they may respond. If you can, use a different, safer phone or computer, and if you want, talk to PCSW or "
                 "an advocate first.")


# ---- links (platform help pages, device safety): library rows in public.sources, keyed by a stable id ---------------
# key -> (title, publisher, offline fallback url, checked). The URL shown comes from the library row; this table is only
# the fallback when the library is unreachable (offline demo, or before db/migrations/2026_12_12_links_to_library.sql
# is applied). checked False = content never confirmed: shown as "not yet verified", with no link, in every mode.
LINKS = {
    "devsafety:nnedv": ("NNEDV Safety Net: Technology Safety Plan", "NNEDV Safety Net",
                        "https://www.techsafety.org/resources-survivors/technology-safety-plan", True),
    "devsafety:google_hacked": ("Google Account Help: Secure a hacked or compromised Google Account", "Google",
                                "https://support.google.com/accounts/answer/6294825", True),
    "devsafety:google_2sv": ("Google Account Help: Turn on 2-Step Verification", "Google",
                             "https://support.google.com/accounts/answer/185839", True),
    "devsafety:google_devices": ("Google Account Help: See devices with account access", "Google",
                                 "https://support.google.com/accounts/answer/3067630", True),
    "devsafety:google_recovery": ("Google Account Help: Set up recovery options", "Google",
                                  "https://support.google.com/accounts/answer/183723", True),
    "devsafety:google_location": ("Google Account Help: Manage your Location Sharing settings", "Google",
                                  "https://support.google.com/maps/answer/7326816", True),
    "devsafety:google_permissions": ("Google Play Help: Change app permissions on your Android phone", "Google",
                                     "https://support.google.com/googleplay/answer/9431959", True),
    "devsafety:apple_safety": ("Apple Personal Safety User Guide", "Apple", "https://support.apple.com/guide/personal-safety/welcome/web", True),
    "devsafety:apple_hacked": ("Apple Support: If you think your Apple Account has been compromised", "Apple",
                               "https://support.apple.com/en-us/102560", True),
    "devsafety:apple_2fa": ("Apple Support: Two-factor authentication for Apple Account", "Apple", "https://support.apple.com/en-us/102660", True),
    "help:facebook_hacked": ("Facebook Help Centre: Recover a hacked account", "Meta", "https://www.facebook.com/help/1216349518398524", True),
    "report:facebook:fake_profile:form": ("Facebook: report an impostor account (form)", "Meta",
                                          "https://www.facebook.com/help/contact/295309487309948/", True),
    "report:facebook:fake_profile": ("Facebook Help Centre: report a fake or impostor profile", "Meta",
                                     "https://www.facebook.com/help/174210519303259", True),
    "report:facebook:hacked:form": ("Facebook: recover a hacked account", "Meta", "https://www.facebook.com/hacked", True),
    "report:whatsapp": ("WhatsApp Help Center: how to block and report contacts", "Meta", "https://faq.whatsapp.com/1142481766359885", True),
    "report:youtube:privacy": ("YouTube Help: privacy complaint process", "Google", "https://support.google.com/youtube/answer/17071740", True),
    "report:youtube": ("YouTube Help: report inappropriate content", "Google", "https://support.google.com/youtube/answer/2802027", True),
    "report:instagram": ("Instagram Help Center: report content", "Meta", "https://help.instagram.com/192435014247952", False),
    "report:tiktok": ("TikTok Support: report a video", "TikTok",
                      "https://support.tiktok.com/en/safety-hc/report-a-problem/report-a-video", False),
}
LINKS_CHECKED = "2026-12-12"


def link_id(key: str) -> str:
    """Deterministic public.sources id, same scheme as scripts/build_law_library.py."""
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "pashe-thakbo/link/" + key))


def link(lib, key: str) -> dict:
    """{authority, url, status, checkedOn}. Live row with a url -> its url; a row without a url, inactive or rejected
    -> no url ("not yet verified"); no row at all (library unreachable or migration not applied) -> the checked
    in-code url, or none."""
    title, _, fallback, checked = LINKS[key]
    sid = link_id(key)
    row = next((r for r in lib["sources"] if r["id"] == sid), None)
    if row and row.get("url"):
        return {"authority": row["title"], "url": row["url"], "status": "general", "checkedOn": row.get("last_checked")}
    if row or sid in lib.get("hidden_sources", ()) or not checked:
        return {"authority": title, "url": None, "status": "under_review", "checkedOn": None}
    return {"authority": title, "url": fallback, "status": "general", "checkedOn": LINKS_CHECKED}


NNEDV, GOOGLE_HACKED, GOOGLE_2SV, GOOGLE_DEVICES = "devsafety:nnedv", "devsafety:google_hacked", "devsafety:google_2sv", "devsafety:google_devices"
GOOGLE_RECOVERY, GOOGLE_LOCATION, GOOGLE_PERMS = "devsafety:google_recovery", "devsafety:google_location", "devsafety:google_permissions"
APPLE_SAFETY, APPLE_HACKED, APPLE_2FA, FB_HACKED = "devsafety:apple_safety", "devsafety:apple_hacked", "devsafety:apple_2fa", "help:facebook_hacked"

STEPS = {
    "safer_device": (B("সম্ভব হলে অন্য একটি নিরাপদ ফোন বা কম্পিউটার থেকে নিচের কাজগুলো করুন।",
                       "If you can, do the steps below from a different, safer phone or computer."), NNEDV),
    "evidence": (B("কিছু বদলানোর আগে যা দেখছেন তার স্ক্রিনশট রাখুন।", "Before changing anything, screenshot what you see."), NNEDV),
    "reset_pw": (B("নিরাপদ ডিভাইস থেকে পাসওয়ার্ড বদলান; নতুন পাসওয়ার্ড অন্য কোথাও ব্যবহার করবেন না।",
                   "Change the password from a safe device; use a strong one you don't use anywhere else."), None),
    "2fa": (B("টু-স্টেপ ভেরিফিকেশন (2FA) চালু করুন।", "Turn on two-step verification (2FA)."), None),
    "sessions": (B("কোন কোন ডিভাইসে অ্যাকাউন্ট খোলা আছে দেখুন, অচেনাগুলো থেকে লগ আউট করুন।",
                   "Check which devices are signed in to your account and sign out of the ones you don't recognise."), None),
    "recovery": (B("রিকভারি ইমেইল ও ফোন নম্বর আপনারই আছে কিনা দেখুন।",
                   "Check that the recovery email and phone number are still yours."), None),
    "fb_hacked": (B("ফেসবুক হ্যাক হলে ফেসবুক হেল্প সেন্টারের ধাপ মেনে অ্যাকাউন্ট ফেরত পাওয়ার চেষ্টা করুন।",
                    "If Facebook was hacked, follow the Facebook Help Centre steps to recover it."), FB_HACKED),
    "location": (B("লোকেশন শেয়ারিং কার সাথে চালু আছে দেখুন; বন্ধ করার আগে নিরাপত্তার কথা ভাবুন।",
                   "Check who you are sharing your location with; think about safety before you stop it."), None),
    "apps": (B("অ্যাপের অনুমতি (লোকেশন, মাইক্রোফোন, ক্যামেরা) দেখুন; অচেনা অ্যাপ লক্ষ্য করুন, তবে মুছে ফেলার আগে ভাবুন সে কী করতে পারে।",
               "Review app permissions (location, microphone, camera); notice apps you don't recognise, but think through how the person may respond before removing one."), None),
}
PLATFORM_SRC = {"android": {"reset_pw": GOOGLE_HACKED, "2fa": GOOGLE_2SV, "sessions": GOOGLE_DEVICES,
                            "recovery": GOOGLE_RECOVERY, "location": GOOGLE_LOCATION, "apps": GOOGLE_PERMS},
                "ios": {"reset_pw": APPLE_HACKED, "2fa": APPLE_2FA, "sessions": APPLE_SAFETY, "recovery": APPLE_HACKED,
                        "location": APPLE_SAFETY, "apps": APPLE_SAFETY}}
ORDER = {"hacked": ("safer_device", "evidence", "reset_pw", "2fa", "sessions", "recovery", "fb_hacked"),
         "tracked": ("safer_device", "evidence", "location", "apps", "sessions", "reset_pw", "2fa")}


def device_safety(lib, platform: str, concern: str) -> dict:
    steps = []
    for k in ORDER[concern]:
        text, key = STEPS[k]
        ln = link(lib, key or PLATFORM_SRC[platform][k])
        steps.append({"id": k, "text": text, "source": {"authority": ln["authority"], "url": ln["url"]}, "status": ln["status"],
                      "checkedOn": ln["checkedOn"]})
    first = link(lib, NNEDV)
    pcsw = next((L.service(lib, r) for r in lib["services"] if r.get("contact") == "01320000888"), None)
    return {"platform": platform, "concern": concern,
            "safetyFirst": {"text": SAFETY_FIRST, "source": {"authority": first["authority"], "url": first["url"]},
                            "checkedOn": first["checkedOn"]},
            "steps": steps, "contacts": [pcsw] if pcsw else [], "reviewStatus": "needs_human_review"}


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


ESC_LAW = {"tribunal": ("Cyber Security Act 2026", "s40(2)"), "legal_aid": ("Cyber Security Act 2026", "s32")}


def law_card(lib, name: str, section: str) -> dict | None:
    r = next((r for r in lib["laws"] if r["law_name"] == name and r.get("section") == section), None)
    return L.law(lib, r) if r else None


def case_next(lib, st: str, days: int, code: str, age: str) -> dict:
    """Pure rules. Each legal claim in an escalation is backed by its library row (`law`: source, checked date);
    without that row the escalation is not shown."""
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
    if esc and esc["to"] in ESC_LAW:
        esc["law"] = law_card(lib, *ESC_LAW[esc["to"]])
        if not esc["law"] or esc["law"]["status"] != "general":
            esc = None  # no sourced row, no legal claim
    want = ["01320000888", "109"] + (["1098"] if age == "under18" else []) + \
        (["16699"] if esc and esc["to"] in ("tribunal", "legal_aid") else [])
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


# ---- case file (A9) --------------------------------------------------------------------------------------------------
CHECKED = "2026-12-12"
# Platform help pages (keys into LINKS). Instagram and TikTok help pages render only with JavaScript, so their content
# could not be confirmed: they show as under_review with no link.
REPORT = {
    "facebook": [
        {"for": ("fake_profile",), "form": "report:facebook:fake_profile:form", "source": "report:facebook:fake_profile",
         "how": B("প্রোফাইলের ⋯ মেনু থেকে 'Report profile' চাপুন; অ্যাকাউন্ট না থাকলে ফর্মটি ব্যবহার করুন।",
                  "Use 'Report profile' in the profile's ⋯ menu; if you have no account or lost access, use the form.")},
        {"for": ("hacked",), "form": "report:facebook:hacked:form", "source": "help:facebook_hacked", "how": B("হ্যাক হওয়া অ্যাকাউন্ট ফেরত পেতে লিংকটি খুলুন।", "Open the link to recover the hacked account.")}],
    "whatsapp": [{"for": None, "form": None, "source": "report:whatsapp",
                  "how": B("চ্যাটে নাম বা মেনু > Report চাপুন (শেষ ৫টি মেসেজ হোয়াটসঅ্যাপে যায়)। আগে স্ক্রিনশট রাখুন।",
                           "In the chat, tap the name or menu > Report (the last 5 messages go to WhatsApp). Screenshot first.")}],
    "youtube": [{"for": ("leaked_image", "sextortion", "deepfake"), "form": None, "source": "report:youtube:privacy",
                 "how": B("ভিডিওর ⋯ মেনু > Report; বা প্রাইভেসি অভিযোগের পথ ব্যবহার করুন।",
                          "Use the video's ⋯ menu > Report, or the privacy complaint process.")},
                {"for": None, "form": None, "source": "report:youtube",
                 "how": B("ভিডিও, কমেন্ট বা চ্যানেলের ⋯ মেনু > Report।", "Use the ⋯ menu > Report on the video, comment or channel.")}],
    "instagram": [{"for": None, "form": None, "source": "report:instagram",
                   "how": B("পোস্ট বা প্রোফাইলের ⋯ মেনু > Report।", "Use the ⋯ menu > Report on the post or profile.")}],
    "tiktok": [{"for": None, "form": None, "source": "report:tiktok", "how": B("ভিডিওতে চেপে ধরে Report চাপুন।", "Press and hold the video, then tap Report.")}],
}
IMAGE_CODES = ("sextortion", "leaked_image", "deepfake")
REPORT_TEXT = B("আমি এই কন্টেন্ট/অ্যাকাউন্টটি রিপোর্ট করছি: {type}। এটি আমার অনুমতি ছাড়া এবং আমার ক্ষতি করছে। লিংক: {links}। "
                "দয়া করে দ্রুত সরিয়ে দিন।",
                "I am reporting this content/account: {type}. It was done without my consent and is harming me. "
                "Links: {links}. Please remove it quickly.")


def report_pack(lib, code: str, platforms: list[str], links: list[str], age: str) -> list:
    a = next((r for r in lib["abuse_types"] if r["code"] == code), {"name_en": code, "name_bn": code})
    ls = ", ".join(links) or "-"
    text = {"bn": REPORT_TEXT["bn"].format(type=a["name_bn"], links=ls), "en": REPORT_TEXT["en"].format(type=a["name_en"], links=ls)}
    out = []
    for p in platforms:
        rows = [r for r in REPORT.get(p, []) if r["for"] is None or code in r["for"]]
        for r in rows[:1]:  # the most specific page for this type
            src = link(lib, r["source"])
            form = link(lib, r["form"])["url"] if r["form"] and src["url"] else None
            out.append({"platform": p, "formUrl": form, "sourceUrl": src["url"], "checkedOn": src["checkedOn"],
                        "status": src["status"], "how": r["how"], "reportText": text})
    if code in IMAGE_CODES:  # hash-matching services, from the library (sourced rows only)
        host = "takeitdown" if age == "under18" else "stopncii"
        svc = next((L.service(lib, r) for r in lib["services"] if host in (r.get("contact") or "")), None)
        if svc and svc["status"] == "general":
            out.append({"platform": svc["name"]["en"], "formUrl": svc["website"], "sourceUrl": svc["source"]["url"],
                        "checkedOn": svc["checkedOn"], "status": "general",
                        "how": B("ছবিটি ফোন থেকে না পাঠিয়েই এর ডিজিটাল ছাপ জমা দিন, যাতে অংশীদার প্ল্যাটফর্মগুলো তা আটকাতে পারে।",
                                 "Submit the image's digital fingerprint without the image leaving your phone, so partner platforms can block it."),
                        "reportText": text})
    return out


def captured_utc(s: str) -> datetime:
    """capturedAt as a UTC instant, for ordering only (the raw string is what she sees). No offset = taken as given."""
    d = datetime.fromisoformat(s)
    return d.astimezone(timezone.utc) if d.tzinfo else d.replace(tzinfo=timezone.utc)


def case_file(lib, code: str, items: list[dict], facts: dict, age: str, complaint) -> dict:
    """Everything she has, in one place, to copy, download or take to the police. Nothing is sent or stored."""
    items = sorted(items, key=lambda x: captured_utc(x["capturedAt"]))
    log = evidence_log(items, lib) if items else None
    platforms = sorted({x["platform"].strip().lower() for x in items})
    links = [x["url"] for x in items if x.get("url")]
    n = len(items)
    period = [items[0]["capturedAt"][:10], items[-1]["capturedAt"][:10]] if items else [facts.get("from"), facts.get("to")]
    f = {"summary": facts.get("summary") or "", "platform": ", ".join(platforms) or None, "from": period[0], "to": period[1],
         "evidence": f"{n} items; evidence log SHA-256 {log['log']['logHash']}" if log else None}
    a = next((r for r in lib["abuse_types"] if r["code"] == code), {"name_en": code, "name_bn": code})
    return {
        "abuseCode": code,
        "timeline": [{"when": x["capturedAt"], "what": B(f"{x['kind']} সংরক্ষণ ({x['platform']})", f"Saved {x['kind']} ({x['platform']})")}
                     for x in items],
        "platforms": platforms, "links": links, "evidence": log["log"] if log else None,
        "actionsDone": [B(f"{n}টি প্রমাণ সংরক্ষণ ও তালিকাভুক্ত", f"{n} pieces of evidence saved and logged")] if n else [],
        "complaintDrafts": {"pcsw": complaint(lib, code, f | {"service": "pcsw"})["draft"],
                            "police": complaint(lib, code, f | {"service": "cid"})["draft"]},
        "reportPack": report_pack(lib, code, platforms, links, age),
        "summary": B(f"ধরন: {a['name_bn']}। {n}টি প্রমাণ" + (f", {', '.join(platforms)}" if platforms else "") + "। আপনি নিজে কপি করে পাঠাবেন; আমরা কিছু পাঠাই না বা রাখি না।",
                     f"Type: {a['name_en']}. {n} pieces of evidence" + (f" from {', '.join(platforms)}" if platforms else "") +
                     ". You copy and send these yourself; we send and keep nothing."),
        "legalNote": LEGAL_NOTE}


CASE_QUESTIONS = {
    "abuseCode": {"id": "abuseCode", "text": B("কোন ধরনের হয়রানি হচ্ছে?", "What kind of abuse is it?")},
    "facts": {"id": "facts", "text": B("কী ঘটেছে তা এক-দুই লাইনে লিখুন, অথবা প্রমাণ যোগ করুন।",
                                       "Write a line or two about what happened, or add your evidence.")},
}
