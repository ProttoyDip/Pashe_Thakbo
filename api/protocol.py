"""First-reply counselling protocol, from WHO LIVES (first-line support, WHO/RHR/14.26) and WHO Psychological First
Aid (2011). See docs/GUIDANCE_PROTOCOL.md for the mapping and citations.

  L Listen    reflect her story back (1-2 sentences, no blame)
  I Inquire   at most 3 questions, ONE per turn, quick replies, skipping any her story already answered:
              safe -> deadline/demand/threat -> evidence
  V Validate  "You did the right thing by asking for help."
  E Enhance   urgent steps first (demand: don't pay/send/reply; evidence BEFORE blocking; takedown; under 18: 1098)
  S Support   plan -> legal options -> how to file -> who can help -> "Would you like help writing the complaint?"

Every phone number, organisation and law in these texts comes from tool results passed in by the caller; the fixed
texts here hold none (999/1098 are inserted from the emergency services list). Text is per language: bn, banglish, en.
"""
import re

from api.safety import _fold

QUESTIONS = ("safe", "deadline", "evidence")
IMAGE_CODES = {"sextortion", "leaked_image", "deepfake"}


def say(d: dict, lang: str) -> str:
    return d.get(lang) or d["en"]


REFLECT = {
    "sextortion": {"en": "It sounds like someone is using your private photos or messages to pressure you and is asking you for something.",
                   "bn": "মনে হচ্ছে কেউ আপনার ব্যক্তিগত ছবি বা মেসেজ দিয়ে আপনাকে চাপ দিচ্ছে আর কিছু চাইছে।",
                   "banglish": "Mone hocche keu apnar personal chobi ba message diye apnake chap dicche ar kichu chaiche."},
    "leaked_image": {"en": "It sounds like private photos or videos of you were shared without your consent.",
                     "bn": "মনে হচ্ছে আপনার সম্মতি ছাড়া আপনার ব্যক্তিগত ছবি বা ভিডিও ছড়িয়ে দেওয়া হয়েছে।",
                     "banglish": "Mone hocche apnar onumoti chhara apnar personal chobi ba video chhoriye deya hoyeche."},
    "deepfake": {"en": "It sounds like someone made or edited fake pictures or videos of you.",
                 "bn": "মনে হচ্ছে কেউ আপনার নকল বা এডিট করা ছবি বা ভিডিও বানিয়েছে।",
                 "banglish": "Mone hocche keu apnar nokol ba edit kora chobi ba video baniyeche."},
    "fake_profile": {"en": "It sounds like someone is pretending to be you with a fake account.",
                     "bn": "মনে হচ্ছে কেউ ভুয়া অ্যাকাউন্ট খুলে আপনার পরিচয়ে চলছে।",
                     "banglish": "Mone hocche keu bhuya account khule apnar porichoye cholche."},
    "hacked": {"en": "It sounds like someone got into your account without your permission.",
               "bn": "মনে হচ্ছে কেউ আপনার অনুমতি ছাড়া আপনার অ্যাকাউন্টে ঢুকেছে।",
               "banglish": "Mone hocche keu apnar onumoti chhara apnar account e dhukeche."},
    "stalking": {"en": "It sounds like someone is following or watching you, and that is frightening.",
                 "bn": "মনে হচ্ছে কেউ আপনার পিছু নিচ্ছে বা নজর রাখছে, আর এটা ভয়ের।",
                 "banglish": "Mone hocche keu apnar pichu nicche ba nojor rakhche, ar eta bhoyer."},
    "threats": {"en": "It sounds like someone is threatening you, and that is frightening.",
                "bn": "মনে হচ্ছে কেউ আপনাকে হুমকি দিচ্ছে, আর এটা ভয়ের।",
                "banglish": "Mone hocche keu apnake humki dicche, ar eta bhoyer."},
    "doxxing": {"en": "It sounds like someone shared your personal details, like where you live, without your consent.",
                "bn": "মনে হচ্ছে কেউ আপনার সম্মতি ছাড়া আপনার ঠিকানার মতো ব্যক্তিগত তথ্য ছড়িয়েছে।",
                "banglish": "Mone hocche keu apnar onumoti chhara apnar thikana-r moto personal tottho chhoriyeche."},
    None: {"en": "Thank you for telling me what is happening; it sounds like this has been really hard.",
           "bn": "কী ঘটছে তা আমাকে বলার জন্য ধন্যবাদ; মনে হচ্ছে সময়টা আপনার জন্য খুব কঠিন।",
           "banglish": "Ki ghotche ta amake bolar jonno dhonnobad; mone hocche shomoyta apnar jonno khub kothin."},
}
REFLECT_OTHER = {"en": "It sounds like someone you care about is going through something hard, and you want to help.",
                 "bn": "মনে হচ্ছে আপনার কাছের কেউ কঠিন সময়ের মধ্যে দিয়ে যাচ্ছে, আর আপনি তাকে সাহায্য করতে চান।",
                 "banglish": "Mone hocche apnar kacher keu kothin shomoyer moddhe diye jacche, ar apni take sahajjo korte chan."}
NO_BLAME = {"self": {"en": "This is not your fault.", "bn": "এটা আপনার দোষ নয়।", "banglish": "Eta apnar dosh na."},
            "other": {"en": "This is not their fault, and it is not yours.", "bn": "এটা তার দোষ নয়, আপনারও নয়।",
                      "banglish": "Eta tar dosh na, apnar o na."}}
VALIDATE = {"en": "You did the right thing by asking for help.", "bn": "সাহায্য চেয়ে আপনি ঠিক কাজটিই করেছেন।",
            "banglish": "Sahajjo cheye apni thik kajtai korechen."}

_YES, _NO = {"bn": "হ্যাঁ", "en": "Yes"}, {"bn": "না", "en": "No"}
ASK = {
    "safe": {"self": {"en": "Are you safe right now?", "bn": "আপনি কি এই মুহূর্তে নিরাপদ?", "banglish": "Apni ki ekhon nirapod?"},
             "other": {"en": "Is the person you are helping safe right now?", "bn": "যাকে সাহায্য করছেন, তিনি কি এই মুহূর্তে নিরাপদ?",
                       "banglish": "Jake sahajjo korchen, uni ki ekhon nirapod?"},
             "options": [("yes", {"bn": "হ্যাঁ, নিরাপদ", "en": "Yes, safe"}), ("unsure", {"bn": "নিশ্চিত নই", "en": "Not sure"}),
                         ("no", {"bn": "না, বিপদে", "en": "No, in danger"})]},
    "deadline": {"self": {"en": "Has anyone set a deadline, made a demand, or threatened to share something?",
                          "bn": "কেউ কি কোনো সময়সীমা দিয়েছে, কিছু দাবি করেছে, বা কিছু ছড়িয়ে দেওয়ার হুমকি দিয়েছে?",
                          "banglish": "Keu ki kono deadline diyeche, kichu chaiche, ba kichu chhoriye deyar humki diyeche?"},
                 "options": [("yes", _YES), ("no", _NO), ("unsure", {"bn": "জানি না", "en": "I don't know"})]},
    "evidence": {"self": {"en": "Do you still have the messages, links or screenshots?",
                          "bn": "মেসেজ, লিংক বা স্ক্রিনশটগুলো কি এখনও আপনার কাছে আছে?",
                          "banglish": "Message, link ba screenshot gulo ki ekhono apnar kache ache?"},
                 "options": [("yes", {"bn": "হ্যাঁ, আছে", "en": "Yes"}), ("some", {"bn": "কিছু আছে", "en": "Some"}),
                             ("no", {"bn": "না, নেই", "en": "No"})]},
    "type": {"self": {"en": "Which of these is closest to what is happening?", "bn": "কোনটি সবচেয়ে কাছাকাছি?",
                      "banglish": "Konta shobcheye kachakachi?"}},
    "complaint": {"self": {"en": "Would you like help writing the complaint?", "bn": "আপনি কি অভিযোগটি লিখতে সাহায্য চান?",
                           "banglish": "Apni ki complaint likhte sahajjo chan?"},
                  "options": [("yes", {"bn": "হ্যাঁ, লিখে দিন", "en": "Yes, help me write it"}), ("no", {"bn": "এখন না", "en": "Not now"})]},
    "casefile": {"self": {"en": "Shall I help you build your case file? It puts your timeline, evidence log and complaint drafts in one place for you to download.",
                          "bn": "আপনার কেস ফাইল তৈরি করতে সাহায্য করব? এতে ঘটনার সময়রেখা, প্রমাণের তালিকা আর অভিযোগের খসড়া এক জায়গায় থাকবে, আপনি নিজে ডাউনলোড করবেন।",
                          "banglish": "Apnar case file banate sahajjo korbo? Ete ghotonar timeline, proman er list ar obhijog er draft ek jaygay thakbe, apni nije download korben."},
                 "other": {"en": "Shall I help you build a case file for them? It puts the timeline, evidence log and complaint drafts in one place to download.",
                           "bn": "তার জন্য একটি কেস ফাইল তৈরি করতে সাহায্য করব? এতে সময়রেখা, প্রমাণের তালিকা আর অভিযোগের খসড়া এক জায়গায় থাকবে।",
                           "banglish": "Tar jonno ekta case file banate sahajjo korbo? Ete timeline, proman er list ar obhijog er draft ek jaygay thakbe."},
                 "options": [("yes", {"bn": "হ্যাঁ, কেস ফাইল বানাই", "en": "Yes, build it"}), ("no", {"bn": "এখন না", "en": "Not now"})]},
}

# her story may already answer a question (folded, case-insensitive): skip it
PRE = {
    "safe": re.compile(_fold(r"\b(?:i'?m|i am|we are|she is|she's) safe\b|nirapod(?:e)? (?:achi|asi|ache)|নিরাপদে? আছ"), re.I),
    "deadline": re.compile(_fold(
        r"deadline|by (?:tonight|tomorrow|today)|\bdemand|\bpay\b|money|\btaka\b|টাকা|ঘণ্টার মধ্যে|ajker moddhe|"
        r"threaten(?:s|ed|ing)? to (?:share|post|leak|send|upload)|viral kore dibe|chhere dibe|chhoriye dibe|"
        r"ছড়িয়ে দেবে|ভাইরাল করে দেবে|ছেড়ে দেবে|নাহলে"), re.I),
    "evidence": re.compile(_fold(r"screenshot|স্ক্রিনশট|\bsaved\b|save kore|rekhechi|রেখেছি|সেভ কর"), re.I),
}

URGENT_HEAD = {"en": "First, the urgent things:", "bn": "প্রথমে জরুরি কাজগুলো:", "banglish": "Prothome joruri kajgulo:"}
U_DANGER = {"en": "If you feel in danger at any moment, call {n} now.", "bn": "যেকোনো মুহূর্তে বিপদ মনে হলে এখনই {n} নম্বরে ফোন করুন।",
            "banglish": "Jekono muhurte bipod mone hole ekhoni {n} e phone korun."}
U_DEMAND = {"en": "Do not pay, do not send anything more, and do not reply to the demand.",
            "bn": "টাকা দেবেন না, আর কিছু পাঠাবেন না, এবং দাবির কোনো উত্তর দেবেন না।",
            "banglish": "Taka diben na, ar kichu pathaben na, ebong dabir kono uttor diben na."}
U_EVIDENCE = {"en": "Save the evidence BEFORE you block or report: screenshots with the date, time and profile link.",
              "bn": "ব্লক বা রিপোর্ট করার আগেই প্রমাণ রাখুন: তারিখ, সময় ও প্রোফাইল লিংকসহ স্ক্রিনশট।",
              "banglish": "Block ba report korar agei proman rakhun: tarikh, shomoy o profile link shoho screenshot."}
U_NO_EVIDENCE = {"en": "If the messages are gone, you can still report: save whatever you can still see now.",
                 "bn": "মেসেজ মুছে গেলেও অভিযোগ করা যায়: এখন যা দেখা যাচ্ছে তা সেভ করে রাখুন।",
                 "banglish": "Message muche gele o obhijog kora jay: ekhon ja dekha jacche ta save kore rakhun."}
U_TAKEDOWN = {"en": "To stop the images spreading: {s}. Never send the images to anyone, including us.",
              "bn": "ছবি ছড়ানো থামাতে: {s}। ছবিগুলো কাউকে পাঠাবেন না, আমাদেরও না।",
              "banglish": "Chobi chhorano thamate: {s}. Chobigulo kauke pathaben na, amader o na."}
U_CHILD = {"en": "Tell a trusted adult today, and call {n}.", "bn": "আজই একজন বিশ্বস্ত বড় কাউকে জানান, এবং {n} নম্বরে ফোন করুন।",
           "banglish": "Ajkei ekjon bisshosto boro kauke janan, ebong {n} e phone korun."}
PLAN_HEAD = {"en": "Your plan:", "bn": "আপনার পরিকল্পনা:", "banglish": "Apnar porikolpona:"}
LAWS_HEAD = {"en": "Legal options (information, not legal advice; confirm with a lawyer):",
             "bn": "আইনি উপায় (তথ্য, আইনি পরামর্শ নয়; একজন আইনজীবীর সাথে নিশ্চিত হোন):",
             "banglish": "Aini upay (tottho, aini poramorsho na; ekjon lawyer er sathe nishchit hon):"}
FILE_HEAD = {"en": "How to file:", "bn": "কীভাবে অভিযোগ করবেন:", "banglish": "Kivabe obhijog korben:"}
FILE_GENERIC = {"en": "You can report to the police or to PCSW. If the police do not take the complaint, a lawyer or free legal aid can help you file it with the court.",
                "bn": "আপনি পুলিশ বা PCSW-তে অভিযোগ করতে পারেন। পুলিশ অভিযোগ না নিলে একজন আইনজীবী বা বিনামূল্যে আইনি সহায়তা আদালতে অভিযোগ করতে সাহায্য করতে পারে।",
                "banglish": "Apni police ba PCSW te obhijog korte paren. Police obhijog na nile ekjon lawyer ba free legal aid court e obhijog korte sahajjo korte pare."}
HELP_HEAD = {"en": "Who can help:", "bn": "কে সাহায্য করতে পারে:", "banglish": "Ke sahajjo korte pare:"}
COMPLAINT_OPEN = {"en": "Open 'Write a complaint' below: I've started a draft you can edit, copy and send yourself. Nothing is sent or stored.",
                  "bn": "নিচের ‘অভিযোগ লিখুন’ খুলুন: একটি খসড়া তৈরি আছে, আপনি নিজে ঠিক করে কপি করে পাঠাবেন। কিছুই পাঠানো বা সংরক্ষণ করা হয় না।",
                  "banglish": "Nicher 'Write a complaint' khulun: ekta draft toiri ache, apni nije thik kore copy kore pathaben. Kichui pathano ba rakha hoy na."}
CASEFILE_OPEN = {"en": "Open 'Case file' below: add the evidence you saved (only its fingerprint and date leave your phone). Nothing is sent or stored.",
                 "bn": "নিচের ‘কেস ফাইল’ খুলুন: যে প্রমাণ রেখেছেন তা যোগ করুন (শুধু তার ডিজিটাল ছাপ ও তারিখ ফোন থেকে যায়)। কিছুই পাঠানো বা সংরক্ষণ করা হয় না।",
                 "banglish": "Nicher 'Case file' khulun: je proman rekhechen ta jog korun (shudhu tar digital chhap ar tarikh phone theke jay). Kichui pathano ba rakha hoy na."}
COMPLAINT_LATER = {"en": "That's fine. I'm here whenever you want to continue.", "bn": "ঠিক আছে। যখন চান, আমি এখানেই আছি।",
                   "banglish": "Thik ache. Jokhon chan, ami ekhanei achi."}


def new_state(text: str, code, who: str, age: str, safety, lang: str) -> dict:
    """Protocol state for one session, seeded with what her story already answers."""
    t = _fold(text)
    answers = {q: "yes" for q, rx in PRE.items() if rx.search(t)}
    if safety in ("safe", "unsure"):
        answers["safe"] = "yes" if safety == "safe" else "unsure"
    return {"code": code, "who": who, "age": age, "lang": lang, "answers": answers, "pending": None, "stage": "inquire"}


def next_question(st: dict):
    """The first unanswered question id (at most 3 in all), or None."""
    return next((q for q in QUESTIONS if q not in st["answers"]), None)


def question(qid: str, st: dict, cards=None) -> dict:
    """{id, text, options}: text in her language, option labels as Bi for the UI."""
    a = ASK[qid]
    text = say(a.get(st["who"], a["self"]), st["lang"])
    opts = [{"id": i, "label": lab} for i, lab in a.get("options", [])]
    if qid == "type":
        opts = [{"id": c["code"], "label": c["name"]} for c in (cards or [])]
    return {"id": qid, "text": text, "options": opts}


def reflection(st: dict, mirror: str | None = None) -> str:
    """1-2 sentences: a mirror of her story (the LLM's, already guarded, or the template) + no blame."""
    m = mirror or say(REFLECT_OTHER if st["who"] == "other" else REFLECT.get(st["code"], REFLECT[None]), st["lang"])
    return f"{m} {say(NO_BLAME[st['who']], st['lang'])}"


def opening(st: dict, mirror: str | None = None) -> str:
    return f"{reflection(st, mirror)} {say(VALIDATE, st['lang'])}"


def _phone(services, number):
    return next((s["phone"] for s in services if s.get("phone") == number), None)


def urgent(st: dict, help_services: list, takedown: list) -> list[str]:
    """Enhance safety: the urgent steps, in order. Numbers and names only from the services passed in."""
    lang, a, code = st["lang"], st["answers"], st["code"]
    out = []
    n999 = _phone(help_services, "999")
    if a.get("safe") in ("unsure", "no") and n999:
        out.append(say(U_DANGER, lang).format(n=n999))
    if a.get("deadline") == "yes" or code == "sextortion":
        out.append(say(U_DEMAND, lang))
    out.append(say(U_EVIDENCE, lang))
    if a.get("evidence") == "no":
        out.append(say(U_NO_EVIDENCE, lang))
    names = [s["name"]["en"] for s in takedown]
    if code in IMAGE_CODES and names:
        out.append(say(U_TAKEDOWN, lang).format(s=", ".join(names)))
    n1098 = _phone(help_services, "1098")
    if st["age"] == "under18" and n1098:
        out.append(say(U_CHILD, lang).format(n=n1098))
    return out


def numbered(head: dict, lines: list[str], lang: str) -> list[str]:
    return [say(head, lang)] + [f"{i}. {x}" for i, x in enumerate(lines, 1)] if lines else []
