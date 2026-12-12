"""Build the draft law library (v2) from the official law texts in data/legal/*.md (bdlaws.minlaw.gov.bd).

    python scripts/build_law_library.py                 write the migration + docs/LIBRARY_REVIEW.md
    python scripts/build_law_library.py --dump 1710 25  print a section (act number, section numbers)
    python scripts/build_law_library.py --index 1710    list an act's section numbers and headings

Nothing here touches Supabase. Every row is checked against the official text: a candidate is kept only when its
section is found AND its text contains the evidence named in MAPPINGS; the quote (<= 40 words) is copied from that
text, never written by hand. Penalties are copied from the section text or left empty.
"""
import json
import re
import uuid
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "db" / "seed"
BN = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
# a section starts a line: "২৫। " (Bangla) or "509. " (English), possibly after an amendment footnote mark "25["
SEC = re.compile(r"(?m)^ ?(?:\d+\[)?(?:([০-৯]+[ক-হ]?)।|(\d+[A-Z]{0,2})\.(?= |\())")


def load(paths) -> dict:
    """{act_no: {"title": str, "url": str, "text": str}} from the official file(s); NFC, whitespace collapsed."""
    acts = {}
    for p in paths:
        t = unicodedata.normalize("NFC", Path(p).read_text("utf-8"))
        heads = [(m.start(), int(m.group(1)), m.group(2).strip()) for m in re.finditer(r"(?m)^# ACT (\d+): (.*)$", t)]
        for i, (pos, n, title) in enumerate(heads):
            a = t[pos:heads[i + 1][0] if i + 1 < len(heads) else len(t)]
            url = re.search(r"(?m)^Source: (https://bdlaws\.minlaw\.gov\.bd/act-\d+\.html)", a)
            a = re.sub(r"\n\s*\n+", "\n", re.sub(r"[ \t ]+", " ", a))
            acts[n] = {"title": title, "url": url.group(1) if url else None, "text": a}
    return acts


def sections(text: str) -> dict:
    """{section number (ASCII digits, Bangla letter suffix kept): (marginal heading, full section text)}.
    The first occurrence wins (later matches are numbered lists inside sections or schedules)."""
    out, ms = {}, list(SEC.finditer(text))
    for j, m in enumerate(ms):
        num = (m.group(1) or m.group(2)).translate(BN)
        if num in out:
            continue
        end = ms[j + 1].start() if j + 1 < len(ms) else len(text)
        heading = text[:m.start()].rstrip("\n").rsplit("\n", 1)[-1].strip()
        out[num] = (heading, text[m.start():end].strip())
    return out




def clean(t: str) -> str:
    """Drop amendment footnote marks ("124[", "[***]", "]") so quotes read as the law reads."""
    return re.sub(r" {2,}", " ", re.sub(r"\d*\[(?:\*\*\*\])?|\]", "", t))


def clauses(text: str) -> list:
    """Lines, with inline numbered subsections ("...হইবেন। (২) ...") split apart; only after a sentence end, so a
    cross-reference such as "উপ-ধারা (১) এর" stays inside its clause."""
    return [c.strip() for line in text.split("\n")
            for c in re.split(r"(?<=[।;.]) (?=\((?:[০-৯]+|\d+)\) )", line) if c.strip()]


def window(clause: str, term: str, n: int, back: int) -> str:
    """At most n words of the clause around term, exact text, with an ellipsis where it was cut."""
    w = clause.split()
    start = max(0, len(clause[:clause.find(term)].split()) - back)
    end = min(len(w), start + n)
    return ("… " if start else "") + " ".join(w[start:end]) + (" …" if end < len(w) else "")


def quote(cls: list, ev) -> str | None:
    evs = ev if isinstance(ev, tuple) else (ev,)
    parts = []
    for e in evs:
        c = next((c for c in cls if e in c), None)
        if c is None:
            return None
        parts.append(window(c, e, 40 // len(evs), min(8, 40 // len(evs) // 3)))
    return " … ".join(parts).replace("… … …", "…").replace("… …", "…")  # parts are not adjacent in the law


def penalty(cls: list, ev, terms) -> str | None:
    """Exact penalty words from the term to the end of its sentence (<= 30 words); the evidence clause is searched first."""
    first = ev[0] if isinstance(ev, tuple) else ev
    out = []
    for t in terms:
        c = next((c for c in sorted(cls, key=lambda c: first not in c) if t in c), None)
        if c is None:
            return None
        s = c[c.find(t):]
        m = re.search(r"।|; |\.(?: |$)", s)
        out.append(" ".join((s[:m.end()].strip() if m else s).split()[:30]))
    return " / ".join(out)


def words(s: str) -> int:
    return len([w for w in s.split() if w != "…"])


# ---- the mapping: every candidate from the brief, kept or dropped, with the reason ------------------------------
NAME = {1710: "Cyber Security Act 2026", 1091: "Pornography Control Act 2012",
        835: "Women and Children Repression Prevention Act 2000", 1119: "Children Act 2013",
        1063: "Domestic Violence (Prevention and Protection) Act 2010", 1692: "Personal Data Protection Act 2026",
        1086: "Prevention and Suppression of Human Trafficking Act 2012", 1674: "Legal Aid Services (Amendment) Act 2026",
        1736: "National Human Rights Commission Act 2026", 11: "Penal Code 1860", 75: "Code of Criminal Procedure 1898",
        24: "Evidence Act 1872"}
U18 = ("sextortion", "leaked_image", "deepfake")  # the "under18" rows are attached to these codes with age_band under18
GROUPS = ("sextortion", "leaked_image", "deepfake", "fake_profile", "hacked", "stalking", "threats", "doxxing",
          "under18", "trafficking", "procedure")


def M(code, act, sec, label, ev, en="", bn="", pen=(), kind="offence", keep=True, why=""):
    return dict(code=code, act=act, sec=sec, label=label, ev=ev, en=en, bn=bn, pen=pen, kind=kind, keep=keep, why=why)


CSA25_PEN = ("অনধিক ২ (দুই) বৎসর", "অনধিক ৫ (পাঁচ) বৎসর")
PC_PEN = ("imprisonment of either",)
PRIVACY_EN = "Intruding on a woman's privacy, or words or gestures meant to insult her modesty, is a crime."
PRIVACY_BN = "কোনো নারীর গোপনীয়তায় হস্তক্ষেপ, বা তার শালীনতার অবমাননার উদ্দেশ্যে কথা বা অঙ্গভঙ্গি অপরাধ।"
INTIM_EN = "Criminal intimidation: threatening harm to someone's body, reputation or property to frighten them or make them act."
INTIM_BN = "ভয় দেখাতে বা কিছু করাতে কারও শরীর, সুনাম বা সম্পত্তির ক্ষতির হুমকি দেওয়া অপরাধ।"
ERASE = dict(ev=("সকল ব্যক্তিগত উপাত্ত মুছিয়া ফেলিবেন", "বেআইনিভাবে প্রক্রিয়াকরণ করা হয়"), kind="remedy",
             en="You can ask whoever holds your personal data to erase it when it is being processed unlawfully.",
             bn="আপনার ব্যক্তিগত তথ্য বেআইনিভাবে ব্যবহার হলে, যার কাছে তথ্য আছে তাকে তা মুছে ফেলতে বলতে পারেন।")
DROP_386 = "only for fear of death or grievous hurt, or of a criminal accusation; not the usual threat to share images"

MAPPINGS = [
    # sextortion
    M("sextortion", 1710, "25", "25(1)–(3)", "সেক্সটর্শন", pen=CSA25_PEN, why="text names sextortion and threats to publish",
      en="Online blackmail or sextortion is a crime: sending, publishing or threatening to publish someone's private images or information. The penalty is higher when the victim is a woman or a child.",
      bn="অনলাইনে ব্ল্যাকমেইল বা সেক্সটর্শন অপরাধ: কারও ব্যক্তিগত ছবি বা তথ্য পাঠানো, প্রকাশ করা বা প্রকাশের হুমকি দেওয়া। ভুক্তভোগী নারী বা শিশু হলে শাস্তি বেশি।"),
    M("sextortion", 1091, "8", "8(2)", "ভয়ভীতির মাধ্যমে অর্থ আদায়", pen=("সর্বোচ্চ ৫ (পাঁচ) বৎসর",),
      why="text covers extorting money or a benefit through pornography and fear",
      en="Using sexual images or videos to frighten someone into giving money or favours, or to damage their dignity, is a crime.",
      bn="যৌন ছবি বা ভিডিও দিয়ে ভয় দেখিয়ে টাকা বা সুবিধা আদায় করা, বা সম্মানহানি করা অপরাধ।"),
    M("sextortion", 11, "383", "383", ("Whoever intentionally puts any person in fear", "threatens to publish"), why="defines extortion; its illustration (a) is a threat to publish",
      en="Extortion: making someone afraid of harm so that they hand over money or property.",
      bn="ক্ষতির ভয় দেখিয়ে কারও কাছ থেকে টাকা বা সম্পদ আদায় করা অপরাধ।"),
    M("sextortion", 11, "384", "384", "Whoever commits extortion", pen=PC_PEN, why="punishment for s383",
      en="The punishment for extortion.", bn="ভয় দেখিয়ে আদায়ের (চাঁদাবাজির) শাস্তি।"),
    M("sextortion", 11, "385", "385", "in order to the committing of extortion", pen=PC_PEN,
      why="threatening harm to extort is an offence even before payment",
      en="Threatening harm in order to extort is itself a crime, even before anything is paid.",
      bn="টাকা আদায়ের জন্য ক্ষতির ভয় দেখানোই অপরাধ, টাকা দেওয়ার আগেও।"),
    *[M("sextortion", 11, s, s, "fear of", keep=False, why=DROP_386) for s in ("386", "387", "388", "389")],
    # leaked_image
    M("leaked_image", 1710, "25", "25(1)–(3)", "রিভেঞ্জ পর্ন", pen=CSA25_PEN, why="text names revenge porn",
      en="Sharing or threatening to share someone's intimate images without consent (revenge porn) is a crime under this Act.",
      bn="অনুমতি ছাড়া কারও অন্তরঙ্গ ছবি ছড়ানো বা ছড়ানোর হুমকি (রিভেঞ্জ পর্ন) এই আইনে অপরাধ।"),
    M("leaked_image", 1710, "2", "2(র)", "“রিভেঞ্জ পর্ণ” অর্থ", kind="definition", why="definition used by s25",
      en="Defines revenge porn: spreading a person's intimate or private photos or videos, with any technology, without consent, to harm them.",
      bn="রিভেঞ্জ পর্নের সংজ্ঞা: ক্ষতি করার উদ্দেশ্যে অনুমতি ছাড়া কারও অন্তরঙ্গ বা ব্যক্তিগত ছবি বা ভিডিও যেকোনো প্রযুক্তিতে ছড়ানো।"),
    M("leaked_image", 1091, "8", "8(1)", "জ্ঞাতে বা অজ্ঞাতে স্থির চিত্র", pen=("সর্বোচ্চ ৭ (সাত) বৎসর",),
      why="covers capturing images of someone lured or forced, with or without their knowledge",
      en="Luring or forcing someone and recording sexual images or video of them, with or without their knowledge, is a crime.",
      bn="প্রলোভন দেখিয়ে বা জোর করে কারও জ্ঞাতে বা অজ্ঞাতে যৌন ছবি বা ভিডিও ধারণ করা অপরাধ।"),
    M("leaked_image", 1091, "8", "8(3)", "ইন্টারনেট বা ওয়েবসাইট বা মোবাইল ফোন", pen=("সর্বোচ্চ ৫ (পাঁচ) বৎসর",),
      why="covers supplying pornography through the internet or a phone",
      en="Supplying sexual images or videos through the internet, a website or a mobile phone is a crime.",
      bn="ইন্টারনেট, ওয়েবসাইট বা মোবাইল ফোনে যৌন ছবি বা ভিডিও সরবরাহ করা অপরাধ।"),
    M("leaked_image", 11, "509", "509", "intrudes upon the privacy", pen=("simple imprisonment",),
      why="covers intruding on a woman's privacy", en=PRIVACY_EN, bn=PRIVACY_BN),
    # deepfake
    M("deepfake", 1710, "25", "25(1)–(3)", "কৃত্রিম বুদ্ধিমত্তা দ্বারা নির্মিত", pen=CSA25_PEN, why="text names AI-made or edited content",
      en="Images or videos made or edited with artificial intelligence are covered: sending, publishing or threatening to publish them to blackmail or harass is a crime.",
      bn="কৃত্রিম বুদ্ধিমত্তা দিয়ে বানানো বা এডিট করা ছবি-ভিডিওও এর আওতায়: ব্ল্যাকমেইল বা হয়রানির জন্য তা পাঠানো, প্রকাশ বা প্রকাশের হুমকি অপরাধ।"),
    M("deepfake", 1091, "8", "8(2)", "ব্যক্তি মর্যাদা হানি", pen=("সর্বোচ্চ ৫ (পাঁচ) বৎসর",),
      why="covers harming dignity through pornography; whether an AI-made image is 'pornography' under s2 needs a lawyer",
      en="Damaging someone's social or personal dignity through pornography is a crime.",
      bn="পর্নোগ্রাফির মাধ্যমে কারও সামাজিক বা ব্যক্তিগত মর্যাদাহানি করা অপরাধ।"),
    M("deepfake", 11, "499", "499", "visible representations", why="defamation includes visible representations (images)",
      en="Defamation: publishing words or images meant to harm someone's reputation.",
      bn="মানহানি: কারও সুনাম নষ্ট করার উদ্দেশ্যে কথা বা ছবি প্রকাশ করা।"),
    M("deepfake", 11, "500", "500", "Whoever defames another", pen=("simple imprisonment",), why="punishment for s499",
      en="The punishment for defamation.", bn="মানহানির শাস্তি।"),
    # fake_profile
    M("fake_profile", 1710, "21", "21", "সাইবার স্পেস ব্যবহার করিয়া জালিয়াতি", pen=("অনধিক ২ (দুই) বৎসর",),
      why="forgery using cyberspace; whether a fake account fits the explanation needs a lawyer",
      en="Forgery using cyberspace, including by an AI agent, is a crime.",
      bn="সাইবার স্পেস ব্যবহার করে জালিয়াতি অপরাধ, কৃত্রিম বুদ্ধিমত্তা এজেন্ট দিয়ে করলেও।"),
    M("fake_profile", 1710, "22", "22", "সামাজিক যোগাযোগ মাধ্যমের", pen=("অনধিক ৫ (পাঁচ) বৎসর",),
      why="cyber fraud; the explanation names changing or adding information on social media",
      en="Cyber fraud, including changing or adding information on social media to deceive, is a crime.",
      bn="প্রতারণার উদ্দেশ্যে সামাজিক যোগাযোগ মাধ্যমে তথ্য বদলানো বা যোগ করাসহ সাইবার প্রতারণা অপরাধ।"),
    M("fake_profile", 11, "416", "416", "pretending to be some other person", why="cheating by personation, real or imaginary person",
      en="Cheating by pretending to be someone else, whether that person is real or imaginary, is a crime.",
      bn="অন্য কেউ সেজে প্রতারণা করা অপরাধ, সেই ব্যক্তি বাস্তব হোক বা কাল্পনিক।"),
    M("fake_profile", 11, "419", "419", "Whoever cheats by personation", pen=PC_PEN, why="punishment for s416",
      en="The punishment for cheating by personation.", bn="অন্য কেউ সেজে প্রতারণার শাস্তি।"),
    *[M("fake_profile", 11, s, s, "document", keep=False,
        why="forgery of a 'document'; the text does not say a social media profile is a document, and CSA s21 covers cyber forgery")
      for s in ("463", "464", "465", "466", "467", "468", "469", "470", "471")],
    # hacked
    M("hacked", 1710, "18", "18(1)–(2)", "বে-আইনি প্রবেশ (হ্যাকিং)",
      pen=("অনধিক ১ (এক) বৎসর", "অনধিক ২ (দুই) বৎসর", "অনধিক ৫ (পাঁচ) বৎসর"), why="all three tiers of illegal access, incl. hacking",
      en="Illegally getting into a computer, phone or account is a crime; hacking to steal, delete or change information carries the highest penalty.",
      bn="অনুমতি ছাড়া কম্পিউটার, ফোন বা অ্যাকাউন্টে ঢোকা অপরাধ; হ্যাক করে তথ্য চুরি, মুছে ফেলা বা বদলানোর শাস্তি সবচেয়ে বেশি।"),
    M("hacked", 1710, "19", "19", "অননুমোদিতভাবে, ক্ষতি সাধনের উদ্দেশ্যে", pen=("অনধিক ৫(পাঁচ) বৎসর",),
      why="unauthorised collection of data to cause harm",
      en="Collecting someone's data from a computer or online without permission, to cause harm, is a crime.",
      bn="ক্ষতি করার উদ্দেশ্যে অনুমতি ছাড়া কম্পিউটার বা অনলাইন থেকে কারও তথ্য সংগ্রহ করা অপরাধ।"),
    M("hacked", 1692, "31", "PDPA (all)", "উপাত্ত-জিম্মাদার বা প্রক্রিয়াকারী", keep=False,
      why="duties bind data controllers and processors, not an individual hacker; CSA s18/s19 cover hacking"),
    # stalking
    M("stalking", 11, "503", "503", "threatens another with any injury", why="applies when the stalking includes threats",
      en=INTIM_EN, bn=INTIM_BN),
    M("stalking", 11, "506", "506", "criminal intimidation", pen=PC_PEN, why="punishment for s503",
      en="The punishment for criminal intimidation.", bn="ভয় দেখানোর (হুমকির) শাস্তি।"),
    M("stalking", 11, "509", "509", "intrudes upon the privacy", pen=("simple imprisonment",), why="covers intruding on a woman's privacy",
      en=PRIVACY_EN, bn=PRIVACY_BN),
    M("stalking", 1063, "3", "3(খ)(আ)", "(আ) হয়রানি", kind="definition", why="partner or family only: harassment is mental abuse",
      en="When the person is a partner or family member, harassment counts as mental abuse, a form of domestic violence.",
      bn="স্বামী বা পরিবারের সদস্য হলে হয়রানি মানসিক নির্যাতন, যা পারিবারিক সহিংসতা।"),
    M("stalking", 1063, "11", "11", "প্রতিকার পাইবার জন্য আবেদন", kind="remedy", why="partner or family only: who can apply",
      en="She, or someone on her behalf, can apply to the court for protection under this Act.",
      bn="তিনি নিজে বা তার পক্ষে অন্য কেউ এই আইনে প্রতিকারের জন্য আদালতে আবেদন করতে পারেন।"),
    M("stalking", 1063, "14", "14(ঘ)", "ই-মেইল বা অন্য কোন উপায়ে যোগাযোগ", kind="remedy",
      why="partner or family only: a protection order can bar contact by phone, email or any means",
      en="The court can order the abuser not to contact her in person, in writing, by phone, mobile, email or any other way.",
      bn="আদালত নির্যাতনকারীকে সরাসরি, লিখিতভাবে, ফোন, মোবাইল, ই-মেইল বা অন্য কোনো উপায়ে যোগাযোগ না করার আদেশ দিতে পারে।"),
    M("stalking", 1710, "25", "25(1)–(3)", "যৌন হয়রানি", pen=CSA25_PEN, why="only when the stalking is sexual harassment",
      en="Sexual harassment through digital or electronic media is a crime under this Act.",
      bn="ডিজিটাল বা ইলেকট্রনিক মাধ্যমে যৌন হয়রানি এই আইনে অপরাধ।"),
    # threats
    M("threats", 11, "503", "503", "threatens another with any injury", why="defines criminal intimidation", en=INTIM_EN, bn=INTIM_BN),
    M("threats", 11, "506", "506", "impute unchastity to a woman", pen=PC_PEN,
      why="punishment; the higher limb names threats to impute unchastity to a woman",
      en="The punishment for criminal intimidation; higher if the threat is of death or serious hurt, or to accuse a woman of unchastity.",
      bn="হুমকির শাস্তি; হুমকি যদি মৃত্যু, গুরুতর আঘাত বা কোনো নারীর চরিত্রে কলঙ্ক দেওয়ার হয়, শাস্তি বেশি।"),
    M("threats", 11, "507", "507", "anonymous communication", pen=PC_PEN, why="anonymous threats",
      en="Threats sent anonymously, or with the sender's name hidden, carry an extra penalty.",
      bn="নাম গোপন করে বা বেনামে হুমকি দিলে অতিরিক্ত শাস্তি।"),
    M("threats", 1710, "25", "25(1)–(3)", "প্রচার করার হুমকি", pen=CSA25_PEN, why="a threat to send, publish or spread is itself the offence",
      en="Threatening to send, publish or spread someone's private images or information online is itself a crime.",
      bn="কারও ব্যক্তিগত ছবি বা তথ্য অনলাইনে পাঠানো, প্রকাশ বা ছড়ানোর হুমকি দেওয়াই অপরাধ।"),
    M("threats", 835, "9ক", "9ক", "আত্মহত্যা করিতে প্ররোচিত", kind="note",
      why="safety/legal background note only, per brief; not shown in the plan",
      en="The law treats it as a serious crime when someone's deliberate act against a woman's honour leads her to take her own life. Background only; support is there any time.",
      bn="কারও ইচ্ছাকৃত কাজে সম্ভ্রমহানির কারণে কোনো নারী আত্মহত্যা করলে আইন তা গুরুতর অপরাধ ধরে। এটি শুধু পটভূমি তথ্য; সাহায্য সবসময় আছে।"),
    # doxxing
    M("doxxing", 1692, "16", "16", "প্রকাশ (disclosure) করা যাইবে না", kind="remedy",
      why="binds whoever collected the data (platforms, organisations), not every individual",
      en="Personal data must not be disclosed, without consent, for any purpose other than the one it was collected for.",
      bn="সম্মতি ছাড়া, যে উদ্দেশ্যে সংগ্রহ করা হয়েছিল তার বাইরে কারও ব্যক্তিগত তথ্য প্রকাশ করা যাবে না।"),
    M("doxxing", 1692, "13", "13(2)(ঘ)", why="erasure right against the data holder", **ERASE),
    M("doxxing", 1692, "31", "31", "কর্তৃপক্ষের নিকট অভিযোগ দায়ের", kind="remedy", why="complaint route to the data protection authority",
      en="You can complain to the data protection authority if your data rights are violated.",
      bn="ব্যক্তিগত তথ্যের অধিকার লঙ্ঘন হলে কর্তৃপক্ষের কাছে অভিযোগ করতে পারেন।"),
    M("doxxing", 1710, "25", "25(1)–(3)", "যৌন হয়রানি", pen=CSA25_PEN, why="only if the exposed details are used for sexual harassment or blackmail",
      en="If the exposed details are used for sexual harassment or blackmail online, that is a crime under this Act.",
      bn="প্রকাশ করা তথ্য দিয়ে অনলাইনে যৌন হয়রানি বা ব্ল্যাকমেইল করা হলে তা এই আইনে অপরাধ।"),
    M("doxxing", 11, "509", "509", "intrudes upon the privacy", pen=("simple imprisonment",), why="covers intruding on a woman's privacy",
      en=PRIVACY_EN, bn=PRIVACY_BN),
    # under 18 (rows go to sextortion, leaked_image, deepfake with age_band under18)
    M("under18", 1710, "25", "25(3)", "অনূর্ধ্ব ১৮ (আঠারো) বৎসরের কোনো শিশুর", pen=("অনধিক ৫ (পাঁচ) বৎসর",), why="higher penalty for a child victim",
      en="When the victim is a child under 18, the penalty is higher.", bn="ভুক্তভোগী ১৮ বছরের কম বয়সী শিশু হলে শাস্তি বেশি।"),
    M("under18", 1710, "2", "2(থ)", "“ডিজিটাল শিশু যৌন নিপীড়ন সংক্রান্ত উপাদান” অর্থ", kind="definition", why="CSAM definition used by s25",
      en="Defines digital child sexual abuse material; section 25 makes sending, publishing or threatening to publish it a crime.",
      bn="ডিজিটাল শিশু যৌন নিপীড়ন সংক্রান্ত উপাদানের সংজ্ঞা; ধারা ২৫ অনুযায়ী এটি পাঠানো, প্রকাশ বা প্রকাশের হুমকি অপরাধ।"),
    M("under18", 1091, "8", "8(6)", "শিশু পর্নোগ্রাফি", pen=("সর্বোচ্চ ১০ (দশ) বৎসর",), why="child pornography",
      en="Making, distributing, selling or showing sexual images of a child is a crime with a heavier penalty.",
      bn="শিশুকে দিয়ে পর্নোগ্রাফি তৈরি, বিতরণ, বিক্রি বা প্রদর্শন অপরাধ; শাস্তি বেশি।"),
    M("under18", 1119, "81", "81", "শনাক্ত করা যায়", pen=("অনধিক ১ (এক) বৎসর",), why="no publishing that identifies a child in a case",
      en="While a case is going on, no report, photo or information that could identify the child may be published, including online.",
      bn="মামলা চলাকালে শিশুকে শনাক্ত করা যায় এমন কোনো প্রতিবেদন, ছবি বা তথ্য ইন্টারনেটসহ কোথাও প্রকাশ করা যাবে না।"),
    M("under18", 1119, "70", "70", "অশালীনভাবে প্রদর্শন", keep=False,
      why="only a person with custody or care of the child, and only when it causes the serious harm the section lists"),
    M("under18", 1119, "80", "80", None, keep=False, why="heading 'শিশুকে শোষণের দণ্ড' (exploitation); not about images or online abuse"),
    # trafficking (referral only)
    M("trafficking", 1086, "6", "6", "মানব পচার অপরাধ", pen=("অনধিক যাবজ্জীবন",), kind="referral", why="referral note only, per brief",
      en="Human trafficking is a serious crime. If someone is being moved, held or sold for sex or work, contact the police and specialist services.",
      bn="মানব পাচার গুরুতর অপরাধ। কাউকে যৌনকাজ বা শ্রমের জন্য সরানো, আটকে রাখা বা বিক্রি করা হলে পুলিশ ও বিশেষ সেবায় যোগাযোগ করুন।"),
    # procedure (one shared set, shown for every type)
    M("procedure", 1710, "40", "40(1)", "মামলা দায়ের করিতে পারিবে না", kind="procedure", why="who can file",
      en="Only the person harmed, someone she authorises in writing, or law enforcement can file a case under this Act.",
      bn="শুধু ক্ষতিগ্রস্ত ব্যক্তি, তার লিখিত অনুমতিপ্রাপ্ত কেউ, বা আইনশৃঙ্খলা বাহিনী এই আইনে মামলা করতে পারে।"),
    M("procedure", 1710, "40", "40(2)", "হলফনামা সহকারে", kind="procedure", why="tribunal route when the police station refuses",
      en="Go to the police first. If the police station refuses the complaint, she can file a sworn written complaint directly with the Cyber Tribunal.",
      bn="প্রথমে থানায় যান। থানা অভিযোগ না নিলে হলফনামাসহ সরাসরি সাইবার ট্রাইব্যুনালে লিখিত নালিশ করা যায়।"),
    M("procedure", 1710, "31", "31(3)–(4)", "২৪ (চব্বিশ) ঘণ্টার মধ্যে", kind="procedure", why="24-hour magistrate review for ss 21, 25, 26",
      en="For cases under sections 21, 25 and 26, the case file and any arrested person must go before a magistrate within 24 hours.",
      bn="ধারা ২১, ২৫ ও ২৬-এর মামলায় ২৪ ঘণ্টার মধ্যে মামলার নথি ও আটক ব্যক্তিকে ম্যাজিস্ট্রেটের কাছে হাজির করতে হয়।"),
    M("procedure", 1710, "32", "32", "৯০ (নব্বই) দিনের মধ্যে", kind="procedure", why="investigation time limits",
      en="Police should finish the investigation within 90 days; it can be extended by 15 days, then by 30 more with the Tribunal's permission.",
      bn="পুলিশকে ৯০ দিনের মধ্যে তদন্ত শেষ করতে হয়; ১৫ দিন, তারপর ট্রাইব্যুনালের অনুমতিতে আরও ৩০ দিন বাড়ানো যায়।"),
    M("procedure", 1710, "30", "30", "ক্ষতিপূরণ হিসাবে", kind="procedure", why="compensation order",
      en="The Tribunal can order the offender to pay compensation to the person harmed.",
      bn="ট্রাইব্যুনাল অপরাধীকে ক্ষতিগ্রস্ত ব্যক্তিকে ক্ষতিপূরণ দেওয়ার আদেশ দিতে পারে।"),
    M("procedure", 1710, "46", "46", ("ও ২৫ এ উল্লিখিত অপরাধসমূহ আমলযোগ্য", "আদালতের সম্মতিসাপেক্ষে আপোসযোগ্য"), kind="procedure",
      why="cognizable / bailable / compoundable status",
      en="Section 25 offences are cognizable (police can act without a warrant) and bailable, and can be settled only with the court's consent.",
      bn="ধারা ২৫-এর অপরাধ আমলযোগ্য (পুলিশ পরোয়ানা ছাড়া ব্যবস্থা নিতে পারে) ও জামিনযোগ্য; আদালতের সম্মতিতেই কেবল আপোস করা যায়।"),
    M("procedure", 75, "154", "154", "reduced to writing", kind="procedure", why="FIR at the police station",
      en="When you report a cognizable offence at a police station, the officer must write it down, read it back to you, and you sign it.",
      bn="থানায় আমলযোগ্য অপরাধের কথা জানালে কর্মকর্তা তা লিখে আপনাকে পড়ে শোনাবেন, তারপর আপনি সই করবেন।"),
    M("procedure", 75, "200", "200", "examine upon oath the complainant", kind="procedure", why="complaint to a magistrate",
      en="If you complain directly to a magistrate, the magistrate examines you on oath and records what you say.",
      bn="সরাসরি ম্যাজিস্ট্রেটের কাছে নালিশ করলে ম্যাজিস্ট্রেট শপথ নিয়ে আপনার বক্তব্য শুনে লিখে রাখেন।"),
    M("procedure", 24, "65B", "65A–65B", "shall be deemed to be also a document", kind="procedure", why="digital records as evidence",
      en="Printouts and copies of digital records, such as screenshots, can count as documents in court if the section's conditions are met.",
      bn="স্ক্রিনশটের মতো ডিজিটাল রেকর্ডের প্রিন্ট বা কপি শর্ত পূরণ হলে আদালতে দলিল হিসেবে গণ্য হতে পারে।"),
    M("procedure", 1674, "3", "3 (new s2(খ))", ("আর্থিকভাবে অসচ্ছল", "যেকোনো আবেদনকারীকে আইনি তথ্য ও পরামর্শসেবা প্রদান"), kind="procedure",
      why="who gets legal aid (the 2026 amendment replaces s2 of the 2000 Act)",
      en="Free legal aid is for people who cannot afford to get justice; legal information and advice are for any applicant.",
      bn="বিচার পেতে অসমর্থ আর্থিকভাবে অসচ্ছল মানুষ বিনা খরচে আইনগত সহায়তা পান; আইনি তথ্য ও পরামর্শ যেকোনো আবেদনকারী পেতে পারেন।"),
    M("procedure", 1736, "14", "14", ("কোনো প্রকার ফি প্রদান ব্যতীত", "৬ (ছয়) মাসের মধ্যে"), kind="procedure", why="NHRC complaint route",
      en="You can complain to the National Human Rights Commission free of charge, within 6 months; the Commission can excuse a delay.",
      bn="জাতীয় মানবাধিকার কমিশনে বিনা ফিতে ৬ মাসের মধ্যে অভিযোগ করা যায়; কমিশন দেরি মওকুফ করতে পারে।"),
]

# ---- services: what the brief asked for; only the ones confirmed on an official page are active -----------------
CHECKED = "2026-12-12"
SVC_SOURCES = [  # (key, title, publisher, url, last_checked, checked_by)
    ("pcsw", "Police Cyber Support for Women", "Bangladesh Police", "https://www.police.gov.bd/en/police_cyber_support_for_women",
     CHECKED, "web fetch 2026-12-12, number seen verbatim"),
    ("dmp", "DMP contact us", "Dhaka Metropolitan Police", "https://dmp.gov.bd/contact-us/", CHECKED,
     "web fetch 2026-12-12, number seen verbatim"),
    ("nlaso", "National helpline 16699", "Bangladesh Legal Aid Directorate",
     "https://nlaso.gov.bd/pages/static-pages/69ca4e8234fc363bf320ca55", CHECKED, "project lead on the official site (page updated 2026-03-30)"),
    ("cid", "Hot line number for cyber complain", "Criminal Investigation Department",
     "https://www.cid.gov.bd/hot-line-number-for-cyber-complain", CHECKED, "project lead on the official site"),
]
PCSW_ID = "c8eccdc9-f1aa-49ba-b8cf-af03521b7b1e"  # existing row; it had no source, so the app hid it
SERVICES = [  # (name_en, name_bn, contact, best_for, hours, source key, active, note)
    ("DMP Cyber Crime Investigation Division", "ডিএমপি সাইবার ক্রাইম ইনভেস্টিগেশন বিভাগ", "01320046470",
     "Cyber crime in the Dhaka Metropolitan area", None, "dmp", True,
     "DC (Cyber Crime Investigation) ০১৩২০-০৪৬৪৭০ on the DMP contact page; DC (Cyber and Special Crime) ০১৩২০-০৪৬২২০ also listed"),
    ("National Legal Aid helpline", "জাতীয় আইনগত সহায়তা হেল্পলাইন", "16699", "Free legal advice", None, "nlaso", True,
     "\"জাতীয় হেল্পলাইন ১৬৬৯৯\" on the Legal Aid Directorate page"),
    ("CID Cyber Police Centre", "সিআইডি সাইবার পুলিশ সেন্টার", "01320010146",
     "Cyber crime complaints; also 01320010147, 01320010148, cyber@police.gov.bd, facebook.com/cpccidbdpolice", None, "cid", True,
     "hotlines 01320010146/47/48, email cyber@police.gov.bd, facebook.com/cpccidbdpolice on the CID page"),
]
BACKUPS = ("laws", "services", "sources", "steps")
SUFFIX = "_backup_20261212"


def step_source(text_en: str, sk: dict, src_999):
    """Helpline steps get the source of the helpline they name, so the app never hides them."""
    if "NLASO" in text_en or "legal aid" in text_en.lower():
        return sk["nlaso"]
    if "PCSW" in text_en or "01320000888" in text_en:
        return sk["pcsw"]
    if re.search(r"\b999\b", text_en):
        return src_999
    return None


def step_updates(seed: dict, sk: dict) -> tuple[dict, list]:
    """{step id: source id} for sourceless steps that name a helpline, and the ids left for human review."""
    ok = {s["id"] for s in seed["sources"] if s.get("url") and s.get("last_checked")}
    src_999 = next(r["source_id"] for r in seed["services"] if r.get("contact") == "999")
    attach, review_ids = {}, []
    for r in seed["steps"]:
        sid = step_source(r["text_en"], sk, src_999)
        # also matches a step the seed export already fixed, so a re-run writes the same SQL (guarded by "is null")
        if sid and (r.get("source_id") not in ok or r.get("source_id") == sid):
            attach[r["id"]] = sid
        elif r.get("source_id") not in ok:
            review_ids.append(r["id"])
    return attach, review_ids


def uid(*parts) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "pashe-thakbo/" + "/".join(map(str, parts))))


def build(acts: dict) -> list:
    """Each mapping checked against the official text: kept only if its section exists and contains the evidence.
    A kept row with no quote, an over-long summary, or a penalty term that is not in the text stops the build on
    purpose (BuildError, also under python -O): a row is never written with a missing or invented penalty."""
    out, cache = [], {}
    for m in MAPPINGS:
        r = dict(m, name=NAME[m["act"]], url=acts[m["act"]]["url"], quote=None, penalty=None)
        if m["act"] not in cache:
            cache[m["act"]] = {k: (h, clean(t)) for k, (h, t) in sections(acts[m["act"]]["text"]).items()}
        sec = cache[m["act"]].get(m["sec"])
        if sec is None:
            r.update(keep=False, why=f"section {m['sec']} not found in the official text")
        elif m["ev"]:
            cls = clauses(sec[1])
            r["quote"] = quote(cls, m["ev"])
            if r["quote"] is None and m["keep"]:
                r.update(keep=False, why=f"evidence '{m['ev']}' not found in the section text")
            elif m["keep"] and m["pen"]:
                r["penalty"] = penalty(cls, m["ev"], m["pen"])
        out.append(r)
    for r in out:  # self-check: the rules the brief sets for every kept row
        if not r["keep"]:
            continue
        if not (r["quote"] and words(r["quote"]) <= 40):
            raise BuildError(f"{r['label']}: no quote, or over 40 words")
        if not (r["en"] and r["bn"] and words(r["en"]) <= 40 and words(r["bn"]) <= 40):
            raise BuildError(f"{r['label']}: summary missing or over 40 words")
        if r["pen"] and not r["penalty"]:
            raise BuildError(f"{r['label']}: penalty term not found in the official text")
    return out


class BuildError(Exception):
    """A kept row breaks a library rule; the build stops instead of writing it."""


def lit(v) -> str:
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    return "'" + str(v).replace("'", "''") + "'"


def is_bn(s: str) -> bool:
    return bool(re.search(r"[\u0980-\u09FF]", s or ""))


def law_rows(rows: list) -> list:
    out = []
    for r in (r for r in rows if r["keep"]):
        codes = U18 if r["code"] == "under18" else (None,) if r["code"] in ("procedure", "trafficking") else (r["code"],)
        for c in codes:
            out.append({"id": uid("law", c or r["code"], r["act"], r["label"]), "abuse_code": c,
                        "law_name": r["name"], "section": "s" + r["label"], "summary_en": r["en"], "summary_bn": r["bn"],
                        "max_penalty": r["penalty"], "source_id": uid("source", r["url"]), "is_active": True,
                        "quote_bn": r["quote"] if is_bn(r["quote"]) else None,
                        "quote_en": None if is_bn(r["quote"]) else r["quote"], "source_url": r["url"],
                        "verified_on": CHECKED, "review_status": "needs_human_review", "kind": r["kind"],
                        "age_band": "under18" if r["code"] == "under18" else "any"})
    return out


def upsert(table: str, row: dict) -> str:
    cols = list(row)
    return (f"insert into public.{table} ({', '.join(cols)}) values ({', '.join(lit(row[c]) for c in cols)})\n"
            f"  on conflict (id) do update set {', '.join(f'{c} = excluded.{c}' for c in cols if c != 'id')};")


def parts(rows: list, acts: dict, seed: dict) -> dict:
    """Everything the migration and the seed export write, computed once."""
    used = sorted({r["act"] for r in rows if r["keep"]})
    src = [{"id": uid("source", acts[a]["url"]), "title": NAME[a], "publisher": "Bangladesh Code (bdlaws.minlaw.gov.bd)",
            "url": acts[a]["url"], "published_on": None, "last_checked": CHECKED,
            "checked_by": "build_law_library.py (official text)"} for a in used]
    src += [{"id": uid("source", u), "title": t, "publisher": p, "url": u, "published_on": None, "last_checked": d,
             "checked_by": by} for _, t, p, u, d, by in SVC_SOURCES]
    sk = {k: uid("source", u) for k, _, _, u, _, _ in SVC_SOURCES}
    svc = [{"id": uid("service", n), "name_en": n, "name_bn": b, "contact": c, "best_for": f, "age_band": "any", "hours": h,
            "source_id": sk[k], "is_active": a, "review_status": "needs_human_review"} for n, b, c, f, h, k, a, _ in SERVICES]
    attach, review_ids = step_updates(seed, sk)
    return {"laws": law_rows(rows), "src": src, "sk": sk, "svc": svc, "attach": attach, "review_ids": review_ids}


def sql(rows: list, acts: dict, seed: dict) -> str:
    p = parts(rows, acts, seed)
    laws, src, sk, svc = p["laws"], p["src"], p["sk"], p["svc"]
    backup = []
    for t in BACKUPS:  # a copy of each table as it was, taken once (a re-run keeps the first copy); never readable by anon
        b = f"public.{t}{SUFFIX}"
        backup += [f"create table if not exists {b} as table public.{t};",
                   f"alter table {b} enable row level security;", f"revoke all on {b} from anon, authenticated;"]
    return "\n".join([
        "-- APPLIED 2026-12-12 by the project lead (Supabase SQL editor), verified: 62 active laws, 8 old rows off, 10 services sourced. Generated by scripts/build_law_library.py",
        "-- from data/legal/*.md; see docs/LIBRARY_REVIEW.md. ONE transaction, idempotent (safe to run twice).",
        "-- Undo: db/migrations/2026_12_12_library_v2_rollback.sql (restores from the backup tables made in step 0).",
        f"-- {len(laws)} law rows, {len(src)} sources, {len(svc)} new services, {len(p['attach'])} steps get a source, "
        f"{len(p['review_ids'])} steps marked needs_human_review.",
        "begin;", "",
        "-- 0. backups of the current tables (before any change)", *backup, "",
        "-- 1. columns: the exact quote, where it came from, when, and whether a person has reviewed it",
        "alter table public.laws",
        "  add column if not exists quote_bn text,", "  add column if not exists quote_en text,",
        "  add column if not exists source_url text,", "  add column if not exists verified_on date,",
        "  add column if not exists review_status text not null default 'needs_human_review',",
        "  add column if not exists kind text not null default 'offence',",
        "  add column if not exists age_band text not null default 'any';",
        "-- procedure and referral rows apply to every type, so they have no abuse_code (the FK to abuse_types stays)",
        "alter table public.laws alter column abuse_code drop not null;",
        "alter table public.services add column if not exists review_status text;",
        "alter table public.steps add column if not exists review_status text;",
        "do $$ begin",
        "  if not exists (select 1 from pg_constraint where conname = 'laws_v2_check') then",
        "    alter table public.laws add constraint laws_v2_check check (",
        "      review_status in ('needs_human_review', 'approved', 'rejected')",
        "      and kind in ('offence', 'definition', 'remedy', 'procedure', 'referral', 'note')",
        "      and age_band in ('any', 'under18')",
        "      and (abuse_code is not null or kind in ('procedure', 'referral')));",
        "  end if;",
        "end $$;", "",
        "-- 2. sources (official act pages, helpline pages)", *[upsert("sources", s) for s in src], "",
        "-- 3. law rows (each quote copied from the official text)", *[upsert("laws", r) for r in laws], "",
        "-- 4. services: PCSW gets its official source; NLASO 16699, CID and DMP cyber units (all verified 2026-12-12)",
        f"update public.services set source_id = {lit(sk['pcsw'])} where id = {lit(PCSW_ID)};",
        *[upsert("services", s) for s in svc], "",
        "-- 5. retire the v1 law rows (summaries from a secondary source); switched OFF, not deleted.",
        f"update public.laws set is_active = false where id not in ({', '.join(lit(r['id']) for r in laws)});", "",
        "-- 6. steps without a source: helpline steps get that helpline's source (never hidden); the rest are marked for review",
        *[f"update public.steps set source_id = {lit(s)} where id = {lit(i)} and source_id is null;"
          for i, s in p["attach"].items()],
        "update public.steps set review_status = 'needs_human_review' where source_id is null;", "",
        "commit;", ""])


# columns the forward migrations added (not in the backups), and laws.is_active, which step 5 set on every v1 row
ADDED = {"laws": ("quote_bn", "quote_en", "source_url", "verified_on", "review_status", "kind", "age_band", "is_active"),
         "steps": ("review_status",), "services": ("review_status",), "sources": ("is_active", "review_status")}
UUID = r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"


def made_by(applied_sql: str) -> dict:
    """Ids of the rows the forward migration inserted or updated by id, per table (read from the applied file)."""
    out = {t: set() for t in ADDED}
    for t, i in re.findall(r"insert into public\.(\w+) \([^)]*\) values \('" + UUID, applied_sql):
        out.setdefault(t, set()).add(i)
    for t, i in re.findall(r"update public\.(\w+) set [^;]*? where id = '" + UUID, applied_sql):
        out.setdefault(t, set()).add(i)
    return out


def rollback(applied_sql: str) -> str:
    made = made_by(applied_sql)
    restore = []
    for t in ("sources", "services", "steps", "laws"):  # parents first on the way back in
        restore.append(f"insert into public.{t} select * from public.{t}{SUFFIX};")
    checks = []
    for t in ("laws", "steps", "services", "sources"):
        strip = "array[" + ", ".join(lit(c) for c in ADDED[t]) + "]"
        skip = ", ".join(lit(i) for i in sorted(made[t])) or "''"
        checks += [
            f"  select count(*) into n from (select id::text, to_jsonb(x) - {strip} j from public.{t} x) cur",
            f"    full join (select id::text, to_jsonb(b) - {strip} j from public.{t}{SUFFIX} b) bak using (id)",
            f"    where id not in ({skip}) and cur.j is distinct from bak.j;",
            f"  if n > 0 and not forced then raise exception 'rollback refused: % {t} rows changed since the backup "
            f"(not by library_v2); set pashe.force_rollback to override', n; end if;"]
    return "\n".join([
        "-- Rollback for 2026_12_12_library_v2.sql: puts laws, services, sources and steps back exactly as they were",
        "-- (from the backup tables made in its step 0) and removes the added columns. ONE transaction.",
        "-- WARNING: this replaces all four tables with their 12 Dec backups. Any row added or edited since then (other",
        "-- than by library_v2 itself), e.g. the links_to_library sources or a reviewer's change, would be lost, so the",
        "-- pre-check below refuses. To roll back anyway, add this line right after `begin;`:",
        "--   select set_config('pashe.force_rollback', 'on', true);",
        "-- The backup tables are kept; drop them by hand once you are sure.",
        "begin;",
        "do $$ declare n int; forced bool := coalesce(current_setting('pashe.force_rollback', true), '') = 'on'; begin",
        f"  if to_regclass('public.laws{SUFFIX}') is null then raise exception 'no backup tables: nothing to roll back'; end if;",
        *checks,
        "end $$;",
        "alter table public.laws drop constraint if exists laws_v2_check;",
        "alter table public.laws drop column if exists quote_bn, drop column if exists quote_en, drop column if exists source_url,",
        "  drop column if exists verified_on, drop column if exists review_status, drop column if exists kind,",
        "  drop column if exists age_band;",
        "alter table public.services drop column if exists review_status;",
        "alter table public.steps drop column if exists review_status;",
        "delete from public.laws;", "delete from public.steps;", "delete from public.services;", "delete from public.sources;",
        *restore,
        "alter table public.laws alter column abuse_code set not null;",
        "commit;", ""])


def write_seed(rows: list, acts: dict, seed: dict) -> None:
    """The offline library (db/seed, used in MOCK=1 and when Supabase is down) as it will be after the migration."""
    p = parts(rows, acts, seed)

    def upsert_rows(table, new):
        ids = {r["id"] for r in new}
        seed[table] = [r for r in seed[table] if r["id"] not in ids] + new

    upsert_rows("sources", p["src"])
    keep = {r["id"] for r in p["laws"]}
    for r in seed["laws"]:
        if r["id"] not in keep:
            r["is_active"] = False
    upsert_rows("laws", p["laws"])
    for r in seed["services"]:
        if r["id"] == PCSW_ID:
            r["source_id"] = p["sk"]["pcsw"]
    upsert_rows("services", p["svc"])
    for r in seed["steps"]:
        r["source_id"] = p["attach"].get(r["id"], r.get("source_id"))
        if r["id"] in p["review_ids"]:
            r["review_status"] = "needs_human_review"
    for t in ("sources", "laws", "services", "steps"):
        (SEED / f"{t}.json").write_text(json.dumps(seed[t], ensure_ascii=False, indent=2) + "\n", "utf-8", newline="\n")


def cell(s) -> str:
    return (s or "").replace("|", "\\|").replace("\n", " ")


def review(rows: list) -> str:
    out = ["# Law library v2: review sheet", "",
           "Generated by `scripts/build_law_library.py` from `data/legal/pashe_thakbo_bd_laws_official_2026-12-11.md`",
           "(official texts from bdlaws.minlaw.gov.bd). **Approved with changes on 2026-12-12; the project lead applies it.** Every kept row goes in with",
           "`review_status = 'needs_human_review'`; the app shows those with a \"confirm with a lawyer\" note.", "",
           "How a row is checked: the section must exist in the official text and contain the evidence words; the quote",
           "(at most 40 words, `…` where cut) is copied from that text, never written by hand. Amendment footnote marks",
           "such as `124[` are removed. Penalties are copied from the text or left empty. Summaries are plain-language and",
           "need a lawyer's eye.", "", "## Counts", "", "| Type | Kept | Dropped |", "|---|---|---|"]
    for g in GROUPS:
        k = sum(1 for r in rows if r["code"] == g and r["keep"])
        d = sum(1 for r in rows if r["code"] == g and not r["keep"])
        out.append(f"| {g} | {k} | {d} |")
    out += ["", f"SQL rows: {len(law_rows(rows))} (the {sum(1 for r in rows if r['code'] == 'under18' and r['keep'])} "
            f"under18 rows are attached to {', '.join(U18)} with `age_band = 'under18'`; procedure and trafficking rows "
            "have no abuse_code).", ""]
    for g in GROUPS:
        out += [f"## {g}", "", "| Law | Section | Result | Quote (official text) | Summary (en) | Max penalty (copied) | Reason | URL |",
                "|---|---|---|---|---|---|---|---|"]
        for r in (r for r in rows if r["code"] == g):
            out.append(f"| {r['name']} | {r['label']} | {'kept' if r['keep'] else '**dropped**'} | {cell(r['quote'])} | "
                       f"{cell(r['en'])} | {cell(r['penalty'])} | {cell(r['why'])} | {r['url']} |")
        out.append("")
    out += ["## Services", "", "| Service | Contact | Active | Source | Checked | Note |", "|---|---|---|---|---|---|",
            f"| Police Cyber Support for Women (existing row) | 01320000888 | yes | {SVC_SOURCES[0][3]} | {CHECKED} | "
            "number seen verbatim on the page; the row had no source, so the app hid it until now |"]
    src = {k: (u, d) for k, _, _, u, d, _ in SVC_SOURCES}
    for n, _, c, _, _, k, a, note in SERVICES:
        out.append(f"| {n} | {c} | {'yes' if a else 'no'} | {src[k][0]} | {src[k][1] or 'not checked'} | {cell(note)} |")
    out += ["", "Unchanged and kept: 999, 109, 1098, StopNCII, Take It Down, Kaan Pete Roi.", ""]
    return "\n".join(out)


def review_steps(seed: dict) -> str:
    sk = {k: uid("source", u) for k, _, _, u, _, _ in SVC_SOURCES}
    names = {v: k for k, v in sk.items()}
    src_999 = next(r["source_id"] for r in seed["services"] if r.get("contact") == "999")
    names[src_999] = "999 service source"
    attach, review_ids = step_updates(seed, sk)
    out = ["## Steps without a source", "",
           "Helpline steps get the source of the helpline they name, so the app always shows them; the rest are marked",
           "`needs_human_review` (the app shows them behind a review notice instead of hiding them).", "",
           "| Step | Type | Order | Text (en) | Result |", "|---|---|---|---|---|"]
    for r in seed["steps"]:
        if r["id"] in attach or r["id"] in review_ids:
            res = f"source: {names[attach[r['id']]]}" if r["id"] in attach else "needs_human_review"
            out.append(f"| {r['id'][:8]} | {r['abuse_code']} | {r['step_order']} | {cell(r['text_en'])} | {res} |")
    return "\n".join(out + [""])


LAWYER_FIRST = ("lawyer", "only", "partner or family", "background")


def review_lawyer(rows: list) -> str:
    """Every new summary is unreviewed; these read the law most loosely, so a lawyer should look first."""
    out = ["## Summaries for a lawyer", "",
           "All kept summaries are plain-language paraphrases and are `needs_human_review`. Look at these first: each",
           "depends on a condition or an interpretation.", "", "| Type | Law | Section | Summary (en) | Why |", "|---|---|---|---|---|"]
    for r in rows:
        if r["keep"] and any(w in r["why"] for w in LAWYER_FIRST):
            out.append(f"| {r['code']} | {r['name']} | {r['label']} | {cell(r['en'])} | {cell(r['why'])} |")
    return "\n".join(out + [""])


if __name__ == "__main__":
    A = load(sorted((ROOT / "data" / "legal").glob("*.md")))
    if len(sys.argv) > 2 and sys.argv[1] in ("--dump", "--index"):
        S = sections(A[int(sys.argv[2])]["text"])
        for k in (S if sys.argv[1] == "--index" else sys.argv[3:]):
            h, x = S.get(k, ("MISSING", ""))
            print(f"{k} | {h[:100]}" if sys.argv[1] == "--index" else f"=== act {sys.argv[2]} s{k} | {h}\n{x[:2500]}\n")
        sys.exit()
    R = build(A)
    SEED_DATA = {t: json.loads((SEED / f"{t}.json").read_text("utf-8")) for t in ("sources", "laws", "services", "steps")}
    fwd = ROOT / "db" / "migrations" / "2026_12_12_library_v2.sql"
    if not fwd.read_text("utf-8").startswith("-- APPLIED"):  # an applied migration is the record: never rewritten
        fwd.write_text(sql(R, A, SEED_DATA), "utf-8", newline="\n")
    (ROOT / "db" / "migrations" / "2026_12_12_library_v2_rollback.sql").write_text(
        rollback(fwd.read_text("utf-8")), "utf-8", newline="\n")
    if "--seed" in sys.argv:
        write_seed(R, A, SEED_DATA)
    (ROOT / "docs" / "LIBRARY_REVIEW.md").write_text(
        "\n".join([review(R), review_steps(SEED_DATA), review_lawyer(R)]), "utf-8", newline="\n")
    for g in GROUPS:
        print(f"{g:13} kept {sum(1 for r in R if r['code'] == g and r['keep']):2}  "
              f"dropped {sum(1 for r in R if r['code'] == g and not r['keep']):2}")
    print("sql law rows:", len(law_rows(R)))
