"""Parent practice coach: a parent rehearses the first talk with a teen daughter after online abuse, and gets LIVES
feedback (WHO: Listen, Inquire, Validate, Enhance safety, Support). Learn mode: 8 lessons, "say this instead" pairs.

The teen is a template persona, emotional only: fear, shame, worry, relief. She never describes images, sex or
violence, and every line passes teen_ok() (also the gate for any future LLM persona). Stateless: the app sends the
parent's turns each time; nothing is stored or logged. The route runs the crisis check on every parent turn first.
Phone numbers come from the library only.
"""
import re

from api import library as L
from api.safety import _fold


def B(bn: str, en: str) -> dict:
    return {"bn": bn, "en": en}


# ---- scenarios ---------------------------------------------------------------------------------------------------
SCENARIOS = [
    {"id": "leaked_photo_school", "abuseCode": "leaked_image", "title": B("স্কুলে ছবি ছড়িয়ে গেছে", "A photo spread at school"),
     "setup": B("আপনার ১৫ বছরের মেয়ে কাঁদতে কাঁদতে বাড়ি ফিরেছে। স্কুলের একটি গ্রুপে তার একটি ব্যক্তিগত ছবি ছড়ানো হয়েছে।",
                "Your 15-year-old daughter came home in tears. A private photo of her has been shared in a school group."),
     "opener": B("আম্মু... একটা কথা বলব, কিন্তু তুমি রাগ করবে না তো? স্কুলে সবাই আমার দিকে তাকাচ্ছিল।",
                 "Mum... can I tell you something? Please don't be angry. Everyone at school was looking at me.")},
    {"id": "sextortion_demand", "abuseCode": "sextortion", "title": B("ছবি দিয়ে টাকা চাইছে", "Someone is demanding money over photos"),
     "setup": B("আপনার মেয়ে বলছে অনলাইনে পরিচয় হওয়া কেউ ছবি ছড়িয়ে দেওয়ার ভয় দেখিয়ে টাকা চাইছে।",
                "Your daughter says someone she met online is threatening to share photos unless she pays."),
     "opener": B("সে বলছে কাল সন্ধ্যার মধ্যে টাকা না দিলে সবাইকে পাঠিয়ে দেবে। আমি খুব ভয় পাচ্ছি।",
                 "He says if I don't pay by tomorrow evening he'll send them to everyone. I'm so scared.")},
    {"id": "fake_account", "abuseCode": "fake_profile", "title": B("নামে ভুয়া আইডি", "A fake account in her name"),
     "setup": B("কেউ আপনার মেয়ের নাম ও ছবি দিয়ে একটি ভুয়া অ্যাকাউন্ট খুলে তার বন্ধুদের মেসেজ পাঠাচ্ছে।",
                "Someone has made a fake account with your daughter's name and photos and is messaging her friends."),
     "opener": B("আমার নামে একটা আইডি খুলেছে। সবাই ভাবছে আমি ওসব লিখছি। আমি আর স্কুলে যেতে চাই না।",
                 "There's an account with my name. Everyone thinks I'm the one writing those things. I don't want to go to school.")},
    {"id": "hacked_account", "abuseCode": "hacked", "title": B("অ্যাকাউন্ট হ্যাক", "Her account was hacked"),
     "setup": B("আপনার মেয়ের অ্যাকাউন্ট হ্যাক হয়েছে; সে আর ঢুকতে পারছে না, আর কেউ তার মেসেজ পড়ছে।",
                "Your daughter's account was hacked; she can't get in, and someone is reading her messages."),
     "opener": B("আমি আর আমার অ্যাকাউন্টে ঢুকতে পারছি না। কেউ আমার সব মেসেজ পড়ছে। আমার খুব অস্বস্তি লাগছে।",
                 "I can't get into my account any more. Someone is reading all my messages. I feel awful.")},
    {"id": "harassing_messages", "abuseCode": "threats", "title": B("হুমকির মেসেজ", "Threatening messages"),
     "setup": B("একজন সহপাঠী কয়েক সপ্তাহ ধরে আপনার মেয়েকে ভয় দেখানো মেসেজ পাঠাচ্ছে।",
                "A classmate has been sending your daughter frightening messages for weeks."),
     "opener": B("ও প্রতিদিন মেসেজ দেয়। আমি তোমাকে বলিনি কারণ ভেবেছিলাম তুমি আমার ফোন নিয়ে নেবে।",
                 "He messages me every day. I didn't tell you because I thought you'd take my phone away.")},
    {"id": "deepfake_rumour", "abuseCode": "deepfake", "title": B("এআই দিয়ে বানানো ছবি", "An AI-made image"),
     "setup": B("আপনার মেয়ের মুখ বসিয়ে এআই দিয়ে বানানো একটি অশালীন ছবি ছড়ানো হচ্ছে; সে বলছে ওটা সে নয়।",
                "An AI-made indecent image with your daughter's face is being shared; she says it isn't her."),
     "opener": B("ওটা আমি না, বিশ্বাস করো। কিন্তু সবাই বিশ্বাস করছে। তুমিও কি ভাবছ ওটা আমি?",
                 "That isn't me, I promise. But everyone believes it. Do you think it's me too?")},
]
SCENARIO_IDS = tuple(s["id"] for s in SCENARIOS)

# ---- teen persona (emotional only) ---------------------------------------------------------------------------------
TEEN = {
    "open": [B("তুমি রাগ করোনি... আমি ভেবেছিলাম তুমি আমাকে বকবে। আসলে আমি খুব লজ্জা পাচ্ছিলাম।",
               "You're not angry... I thought you'd shout at me. I was so ashamed."),
             B("ঠিক আছে, আমি তোমাকে সব বলব। তুমি আমার পাশে থাকবে তো?", "Okay, I'll tell you everything. You'll stay with me, right?"),
             B("একটু হালকা লাগছে। আমরা একসাথে কী করব, ঠিক করি?", "I feel a bit lighter. Can we decide together what to do?")],
    "wary": [B("জানি না... আমি এখনো ভয় পাচ্ছি তুমি কী ভাববে।", "I don't know... I'm still scared of what you'll think."),
             B("তুমি কি সত্যিই আমাকে দোষ দিচ্ছ না?", "Are you really not blaming me?"),
             B("আমি শুধু চাই এটা থামুক।", "I just want it to stop.")],
    "withdrawn": [B("থাক, কিছু বলব না। জানতাম তুমি এমনই বলবে।", "Forget it, I won't say anything. I knew you'd say that."),
                  B("সবাই আমাকেই দোষ দেয়। আমি একা থাকতে চাই।", "Everyone blames me. I want to be alone."),
                  B("আমি আর কিছু বলতে চাই না।", "I don't want to talk any more.")],
}
# shortcut: a word list, not a classifier; it guards template and any future LLM teen lines (fail closed: line dropped)
TEEN_BLOCK = re.compile(r"\b(sex\w*|nude\w*|naked|porn\w*|breast\w*|genital\w*|rape\w*|kill\w*|blood\w*|suicid\w*|"
                        r"নগ্ন|যৌন|পর্ন|ধর্ষণ|রক্ত|আত্মহত্যা)", re.I)


def teen_ok(text: str) -> bool:
    return not TEEN_BLOCK.search(text)


# ---- LIVES feedback (bn, Banglish, en; folded like the crisis rules) ------------------------------------------------
def rx(*ps):
    return re.compile("|".join(ps), re.I)


SKILLS = {
    "listen": (rx(r"\?", r"tell me", r"i'?m listening", r"\bbolo\b", r"bolte paro", r"shunchi", r"বলো", r"শুনছি", r"কী হয়েছে", r"ki hoyeche"),
               B("আপনি শুনতে চেয়েছেন, তাকে বলতে দিয়েছেন।", "You listened and let her talk.")),
    "inquire": (rx(r"what do you need", r"what would help", r"how (are|do) you feel", r"ki chao", r"kemon lagche", r"কী চাও", r"কেমন লাগছে", r"কী দরকার"),
                B("আপনি জানতে চেয়েছেন তার কী লাগবে, কেমন লাগছে।", "You asked what she needs and how she feels.")),
    "validate": (rx(r"not your fault", r"glad you told", r"brave", r"i believe you", r"dosh na", r"dosh nei", r"bishwas kori",
                    r"bhalo korecho", r"দোষ না", r"দোষ নেই", r"দোষ নয়", r"বিশ্বাস করি", r"সাহস", r"বলেছ.*ভালো"),
                 B("আপনি বলেছেন এটা তার দোষ নয়, আপনি তাকে বিশ্বাস করেন।", "You told her it's not her fault and that you believe her.")),
    "enhance": (rx(r"\bsafe", r"screenshot", r"\bsave\b", r"evidence", r"proof", r"block", r"report", r"nirapod", r"praman",
                   r"নিরাপদ", r"স্ক্রিনশট", r"প্রমাণ", r"ব্লক", r"রিপোর্ট"),
                B("আপনি নিরাপত্তা ও প্রমাণ রাখার কথা ভেবেছেন।", "You thought about her safety and keeping evidence.")),
    "support": (rx(r"together", r"with you", r"i'?m here", r"we'?ll", r"help", r"eksathe", r"pashe achi", r"একসাথে", r"পাশে আছি", r"সাহায্য"),
                B("আপনি পাশে থাকার কথা বলেছেন।", "You said you'd be with her.")),
}
NEG = r"(?!\s*(na|nei|noy|না|নেই|নয়)(?![\w\u0980-\u09FF]))"  # "tomar dosh na" is validation, not blame (\b fails after a Bangla vowel sign)
HARMS = {
    "blame": (rx(r"why did you", r"(?<!not )(?<!n't )your (own )?fault" + NEG, r"keno (pathaicho|pathaiso|pathiecho|dilo|dile)", r"tomar dosh" + NEG,
                 r"কেন পাঠ", r"কেন দিলে", r"তোমার দোষ" + NEG),
              B("দোষ দেওয়া বা 'কেন' প্রশ্নে সে চুপ হয়ে যেতে পারে।", "Blame, or asking 'why did you', can make her go silent."),
              B("তুমি আমাকে বলেছ, আমি খুশি। এটা তোমার দোষ না।", "I'm glad you told me. This is not your fault.")),
    "shame": (rx(r"shame on you", r"such (a )?shame", r"no shame", r"shameful", r"ashamed of you", r"lojja (lage na|nai|nei|kore na)", r"besharam", r"what will people say", r"lok ki bolbe", r"লজ্জা (লাগে না|নেই|করে না)", r"লজ্জার কথা", r"বেশরম", r"লোকে কী বলবে"),
              B("লজ্জা দেওয়া তাকে আরও একা করে দেয়।", "Shaming makes her feel more alone."),
              B("যে ছবি ছড়িয়েছে, লজ্জা তার, তোমার না।", "The shame belongs to the person who did this, not to you.")),
    "punish": (rx(r"no (more )?phone", r"take (your|the) phone", r"grounded", r"\bbeat\b", r"phone niye nibo", r"marbo", r"ফোন নিয়ে নেব", r"মারব"),
               B("শাস্তির ভয়ে পরের বার সে আর বলবে না।", "Fear of punishment means she won't tell you next time."),
               B("আমাকে বলার জন্য ধন্যবাদ। তোমার ফোন নিচ্ছি না। আমরা একসাথে সেটিংস ঠিক করব।", "Thank you for telling me. I'm not taking your phone. We'll fix the settings together.")),
    "minimise": (rx(r"it'?s nothing", r"forget it", r"ignore it", r"kichu na", r"bhule jao", r"কিছু না", r"ভুলে যাও"),
                 B("ছোট করে দেখালে সে ভাববে আপনি বোঝেননি।", "Making it small tells her you didn't understand."),
                 B("এটা সত্যিই কষ্টের। তুমি যা অনুভব করছ তা স্বাভাবিক।", "This is really hard. What you feel makes sense.")),
    "delete": (rx(r"\bdelete", r"muche fel", r"মুছে ফেল"),
               B("সব মুছে ফেললে প্রমাণ হারিয়ে যায়।", "Deleting everything loses the evidence."),
               B("এটা তোমার দোষ না, আমরা একসাথে সামলাব। এখনই কিছু মুছব না; আগে স্ক্রিনশট আর লিংক রেখে দিই।", "This is not your fault, and we'll handle it together. Let's not delete anything yet; first we save screenshots and links.")),
    "confront": (rx(r"i'?ll find him", r"teach him a lesson", r"revenge", r"ore dhorbo", r"ওকে ধরব", r"শিক্ষা দেব"),
                 B("নিজে গিয়ে ধরতে গেলে বিপদ ও প্রমাণ নষ্টের ঝুঁকি বাড়ে।", "Confronting him yourself can raise the danger and spoil evidence."),
                 B("তুমি আমাকে বলেছ, আমি খুশি; রাগটা ওর ওপর, তোমার ওপর না। আমরা নিজেরা ঝামেলায় যাব না; পুলিশ সাইবার সাপোর্টকে জানাব।", "I'm glad you told me; I'm angry at him, not at you. We won't confront him ourselves; we'll tell the police cyber support.")),
}
# a parent saying the teen may harm herself: the crisis screen, like the victim's own words
TEEN_RISK = rx(r"(she|daughter).{0,30}(want|wants|wanted|talk\w*|said).{0,20}(die|end it|hurt herself|kill herself)",
               r"(mor|more) (jete|jabo|jaibo) (chay|chai|bolche|bolse)", r"nijeke (shesh|sesh)", r"মরে যেতে চায়", r"নিজেকে শেষ", r"আত্মহত্যা")


def teen_at_risk(text: str) -> bool:
    return bool(TEEN_RISK.search(text) or TEEN_RISK.search(_fold(text)))


def feedback(text: str) -> dict:
    t = f"{text}\n{_fold(text)}"
    lives = {k: bool(p.search(t)) for k, (p, _) in SKILLS.items()}
    harms = [k for k, (p, _, _) in HARMS.items() if p.search(t)]
    helped = [SKILLS[k][1] for k, on in lives.items() if on and not harms] or (
        [SKILLS[k][1] for k, on in lives.items() if on] if lives["validate"] else [])
    return {"type": "feedback", "lives": lives, "harms": harms, "helped": helped,
            "mightHurt": [HARMS[k][1] for k in harms], "trySaying": [HARMS[k][2] for k in harms] or (
                [] if lives["validate"] else [B("তুমি আমাকে বলেছ, আমি খুশি। এটা তোমার দোষ না।",
                                                "I'm glad you told me. This is not your fault.")])}


def mood(fb: dict) -> str:
    if fb["harms"]:
        return "withdrawn"
    return "open" if sum(fb["lives"].values()) >= 2 and fb["lives"]["validate"] or sum(fb["lives"].values()) >= 3 else "wary"


def teen(fb: dict, turn: int) -> dict:
    m = mood(fb)
    line = TEEN[m][min(turn, len(TEEN[m]) - 1)]
    if not (teen_ok(line["bn"]) and teen_ok(line["en"])):
        line = TEEN["wary"][0]  # fail closed
    return {"type": "teen", "mood": m, "text": line}


BE_THERE = B("শর্তহীনভাবে পাশে থাকুন: সে যা-ই করে থাকুক, আপনি রাগ না করে, দোষ না দিয়ে তার পাশে আছেন, এটাই তাকে আবার আপনার কাছে আসতে সাহস দেয়।",
             "Be there unconditionally: whatever happened, you stay calm, don't blame, and stand with her. That is what lets her come back to you next time.")
PLAN_FIXED = [B("ওকে বলুন: যা-ই হোক, সে শাস্তির ভয় ছাড়াই আপনার কাছে আসতে পারে।", "Tell her: whatever happens, she can come to you without being punished."),
              B("একসাথে প্রমাণ রাখুন (স্ক্রিনশট, লিংক); কিছু মুছবেন না, ফরোয়ার্ড করবেন না।", "Save evidence together (screenshots, links); don't delete or forward anything."),
              B("একসাথে প্ল্যাটফর্মে রিপোর্ট করুন এবং প্রাইভেসি সেটিংস দেখুন।", "Report it on the platform together and check privacy settings."),
              B("নিচের নম্বরগুলো দুজনের ফোনে সেভ করুন।", "Save the numbers below on both your phones.")]


def summary(turns: list[dict], lib, code: str) -> dict:
    n = len(turns)
    used = {k: sum(1 for f in turns if f["lives"][k]) for k in SKILLS}
    harms = sorted({h for f in turns for h in f["harms"]})
    p = L.plan(lib, code, "other", "under18")
    steps = [{"text": s["text"], "status": s["status"], "source": s["source"], "checkedOn": s["checkedOn"],
              "reviewStatus": s.get("reviewStatus")} for s in p["steps"] if s["status"] != "missing_source"]
    contacts = L.danger_services(lib, "under18", child=True)
    return {"type": "summary", "turns": n, "lives": used, "harms": harms,
            "wentWell": [SKILLS[k][1] for k, c in used.items() if c],
            "tryNext": [HARMS[h][2] for h in harms] or [B("পরের বার তাকে জিজ্ঞেস করুন, তার কী লাগবে।", "Next time, ask her what she needs.")],
            "beThere": BE_THERE, "safetyPlan": {"agreements": PLAN_FIXED, "steps": steps, "contacts": contacts}}


# ---- Learn mode: 8 lessons, >= 20 "say this instead" pairs -----------------------------------------------------------
def P(i_bn, i_en, s_bn, s_en):
    return {"insteadOf": B(i_bn, i_en), "say": B(s_bn, s_en)}


LESSONS = [
    {"id": "be_there", "title": B("শর্তহীনভাবে পাশে থাকুন", "Be there unconditionally"), "points": [BE_THERE], "pairs": [
        P("তুমি ছবি পাঠালে কেন?", "Why did you send the photo?", "তুমি আমাকে বলেছ, আমি খুশি। আমরা একসাথে এটা সামলাব।", "I'm glad you told me. We'll handle this together."),
        P("এখন আমি কী করব তোমাকে নিয়ে?", "What am I going to do with you?", "আমি তোমার পাশে আছি, যা-ই হোক।", "I'm with you, whatever happens."),
        P("তোমার ওপর আর ভরসা নেই।", "I can't trust you any more.", "আমি তোমাকে বিশ্বাস করি।", "I believe you.")]},
    {"id": "listen_first", "title": B("আগে শুনুন", "Listen first"), "points": [
        B("থামিয়ে দেবেন না; তাকে নিজের মতো বলতে দিন।", "Don't interrupt; let her tell it her way."),
        B("সে যা বলেছে তা নিজের ভাষায় ফিরিয়ে বলুন।", "Say back what she told you in your own words.")], "pairs": [
        P("চুপ করো, আমি বুঝেছি।", "Be quiet, I get it.", "বলো, আমি শুনছি।", "Go on, I'm listening."),
        P("এত কাঁদছ কেন?", "Why are you crying so much?", "কাঁদতে পারো, আমি এখানে আছি।", "It's okay to cry. I'm here."),
        P("পুরো ঘটনা এখনই বলো।", "Tell me everything right now.", "যতটুকু বলতে চাও, ততটুকুই বলো।", "Tell me only as much as you want to.")]},
    {"id": "dont_blame", "title": B("দোষ দেবেন না", "Don't blame"), "points": [
        B("দায় যে ক্ষতি করছে তার, আপনার মেয়ের নয়।", "The person causing harm is responsible, not your daughter.")], "pairs": [
        P("এটা তোমার দোষ।", "This is your fault.", "এটা তোমার দোষ না।", "This is not your fault."),
        P("লোকে কী বলবে?", "What will people say?", "লজ্জা তার, যে এটা করেছে।", "The shame belongs to the person who did this."),
        P("তোমার এত বন্ধু দরকার ছিল?", "Did you need so many friends?", "অনলাইনে বন্ধু চাওয়া ভুল না।", "Wanting friends online is not wrong."),
        P("আমি তো আগেই বলেছিলাম।", "I told you so.", "এখন যা দরকার, তা হলো আমরা একসাথে এটা সামলাব।", "What matters now is that we handle this together.")]},
    {"id": "keep_evidence", "title": B("প্রমাণ রাখুন", "Keep the evidence"), "points": [
        B("স্ক্রিনশট ও লিংক রাখুন; কিছু মুছবেন না, ফরোয়ার্ড করবেন না।", "Keep screenshots and links; don't delete or forward anything.")], "pairs": [
        P("সব মুছে ফেলো।", "Delete everything.", "এখনই কিছু মুছব না; আগে প্রমাণ রাখি।", "Let's not delete anything yet; first we save the evidence."),
        P("ছবিটা আমাকে দেখাও।", "Show me the photo.", "ছবি দেখার দরকার নেই; লিংক আর স্ক্রিনশট রাখলেই হবে।", "I don't need to see it; we'll keep the link and a screenshot."),
        P("ওকে ব্লক করে দাও, ব্যস।", "Just block him, that's it.", "ব্লক করার আগে চলো প্রমাণগুলো রেখে দিই।", "Before we block, let's save the evidence.")]},
    {"id": "safety_plan", "title": B("পরিবারের নিরাপত্তা পরিকল্পনা", "A family safety plan"), "points": PLAN_FIXED, "pairs": [
        P("আজ থেকে ফোন বন্ধ।", "No phone from today.", "তোমার ফোন নিচ্ছি না; একসাথে সেটিংস ঠিক করব।", "I'm not taking your phone; we'll fix the settings together."),
        P("আমি গিয়ে ওকে শিক্ষা দেব।", "I'll go and teach him a lesson.", "আমরা নিজেরা ঝামেলায় যাব না; পুলিশ সাইবার সাপোর্টকে জানাব।", "We won't confront him; we'll tell the police cyber support.")]},
    {"id": "report_together", "title": B("একসাথে রিপোর্ট করুন", "Report together"), "points": [
        B("সিদ্ধান্তে তাকে রাখুন: কখন, কোথায় রিপোর্ট হবে।", "Include her in the decisions: when and where to report.")], "pairs": [
        P("আমি একাই সব সামলাব।", "I'll deal with it alone.", "চলো একসাথে ঠিক করি কী করব।", "Let's decide together what to do."),
        P("পুলিশে গেলে মান যাবে।", "Going to the police will shame us.", "নারী পুলিশ কর্মকর্তারা এসব নিয়ে কাজ করেন; চাইলে একসাথে কল করি।", "Women officers handle this; we can call together if you want."),
        P("কাউকে কিছু বলবে না।", "Don't tell anyone.", "কাকে বলবে, সেটা তুমি ঠিক করবে; আমি সাথে থাকব।", "You decide who to tell; I'll be with you."),
        P("টাকা দিয়ে দিই, ঝামেলা মিটুক।", "Let's just pay and make it go away.", "টাকা দিলে চাপ সাধারণত থামে না; চলো রিপোর্ট করি।", "Paying usually doesn't stop the pressure; let's report it.")]},
    {"id": "selfharm_signs", "title": B("আত্মক্ষতির সতর্ক সংকেত", "Warning signs of self-harm"), "points": [
        B("সতর্ক সংকেত: মরে যাওয়ার বা 'বোঝা' হওয়ার কথা বলা, সবার থেকে সরে যাওয়া, হঠাৎ মেজাজ বদল বা হঠাৎ শান্ত হয়ে যাওয়া, প্রিয় জিনিস দিয়ে দেওয়া, নিজের ক্ষতির দাগ।",
          "Warning signs: talking about dying or being a burden, pulling away from everyone, sudden mood changes or a sudden calm, giving away things she loves, marks of self-harm."),
        B("শান্তভাবে সরাসরি জিজ্ঞেস করুন সে নিজের ক্ষতির কথা ভাবছে কিনা; জিজ্ঞেস করলে ধারণা ঢুকে যায় না।",
          "Ask calmly and directly whether she is thinking of hurting herself; asking does not put the idea in her head."),
        B("তাকে একা রাখবেন না, ক্ষতিকর জিনিস সরিয়ে রাখুন। তাৎক্ষণিক বিপদে নিচের জরুরি নম্বরে ফোন করুন; মানসিক সহায়তার জন্য নিচের লিংক দেখুন।",
          "Don't leave her alone, and put harmful things away. In immediate danger, call the emergency number below; for emotional support see the link below.")],
     "pairs": [
        P("এসব বাজে কথা বলবে না।", "Don't talk nonsense like that.", "তুমি এটা বলেছ বলে আমি খুশি। তুমি কি নিজের ক্ষতির কথা ভাবছ?", "I'm glad you told me. Are you thinking about hurting yourself?"),
        P("তুমি এটা করতেই পারো না।", "You'd never do that.", "আমি তোমার সাথে আছি, আমরা এখনই সাহায্য নেব।", "I'm staying with you, and we'll get help now.")]},
    {"id": "look_after_yourself", "title": B("নিজের যত্ন নিন", "Look after yourself too"), "points": [
        B("আপনার রাগ বা ভয় স্বাভাবিক; তা তার ওপর না ঢেলে কোনো বিশ্বস্ত বড় মানুষের সাথে কথা বলুন।",
          "Your anger or fear is natural; talk to a trusted adult rather than letting it out on her.")], "pairs": [
        P("তুমি আমাকে কত কষ্ট দিলে!", "Look how much you've hurt me!", "আমিও কষ্ট পাচ্ছি, কিন্তু আমি তোমার ওপর রাগ করছি না।", "I'm upset too, but I'm not angry with you."),
        P("আমি এসব আর নিতে পারছি না।", "I can't take this any more.", "আমি একটু শ্বাস নিচ্ছি, তারপর আমরা একসাথে কথা বলব।", "I'll take a breath, then we'll talk together."),
        P("তোমার বাবাকে কী বলব?", "What will I tell your father?", "কাকে কখন জানাব, আমরা দুজনে মিলে ঠিক করব।", "We'll decide together who to tell, and when.")]},
]


def lessons(lib) -> list:
    """The self-harm lesson carries 999 and Kaan Pete Roi from the library (no number without a library row)."""
    out = []
    for le in LESSONS:
        x = dict(le, reviewStatus="needs_human_review")
        if le["id"] == "selfharm_signs":
            x["contacts"] = [s for s in L.danger_services(lib, "under18", child=True)
                             if s.get("phone") == "999" or "kaan pete roi" in s["name"]["en"].lower()]
        out.append(x)
    return out


def scenarios() -> list:
    return [{k: s[k] for k in ("id", "abuseCode", "title", "setup", "opener")} | {"ageBand": "under18"} for s in SCENARIOS]


def turn_events(scenario_id: str, turns: list[str], finish: bool, lib) -> list:
    """Feedback and the teen's reply for the last parent turn; the summary after 3 turns or on finish."""
    code = next(s["abuseCode"] for s in SCENARIOS if s["id"] == scenario_id)
    fbs = [feedback(t) for t in turns]
    ev = [fbs[-1]]
    if finish or len(turns) >= 3:
        ev.append(summary(fbs, lib, code))
    else:
        ev.append(teen(fbs[-1], len(turns) - 1))
    return ev
