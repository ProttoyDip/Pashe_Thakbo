"""Rule-based safety layer. Runs on the raw message BEFORE scrubbing, classification and any LLM call.

danger()         - self-harm / immediate danger / child at risk (port of frontend lib/chat/crisis.ts plus acid,
                   sexual violence, child abuse). When in doubt it triggers: showing helplines is never harmful.
harmful_intent() - someone asking for help to access, track, expose or impersonate another person.
legal_advice()   - asking for a case outcome or a personal legal opinion.
guard()          - output guard: every phone number, URL and law name in a reply must appear in that turn's tool
                   results, otherwise it is stripped and "see the sources below" is added.
"""
import re
import unicodedata


def _norm(text: str) -> str:
    """One form for input AND patterns: NFC, so ড় ঢ় য় typed as one code point (U+09DC/DD/DF) or two (base + nukta
    U+09BC) compare equal (Unicode excludes them from composition, so NFC always gives the two-code-point form);
    ZWNJ/ZWJ inside words removed."""
    return re.sub("[‌‍]", "", unicodedata.normalize("NFC", text))


def _fold(text: str) -> str:
    """For matching only (never for output): also NFKC (fullwidth letters), invisible characters (soft hyphen,
    zero-width space, bidi marks, BOM) removed, curly apostrophes straightened and any run of whitespace (double
    space, newline, tab, no-break space) made one space, so ordinary typing cannot slip past a crisis phrase."""
    text = re.sub("[\u00ad\u200b-\u200f\u2060\ufeff]", "", _norm(unicodedata.normalize("NFKC", text)))
    return re.sub(r"\s+", " ", text.replace("\u2019", "'").replace("\u2018", "'"))


def _rx(patterns) -> list:
    return [re.compile(_fold(p), re.I) for p in patterns]


SELF_HARM = _rx((
    r"আত্মহত্যা", r"নিজেকে (?:শেষ|মেরে)", r"মর(?:তে|ে যেতে) (?:চাই|ইচ্ছা|মন চায়)", r"বাঁচতে (?:চাই না|ইচ্ছা করে না)", r"আর বাঁচব না",
    r"মরে যাব", r"বেঁচে থেকে (?:কী|কি) লাভ",
    # "kill me" is only in DANGER: "he will kill me" is danger, not self-harm
    r"\bsuicid", r"\bkill my ?self\b", r"\bend (?:my life|it all)\b", r"\bwant to die\b", r"\bself[- ]?harm",
    r"\bhurt myself\b", r"\bwanna die\b", r"\bdo(?:n'?t| not) want to (?:live|be alive)\b",
    r"\bat+m?[oa]?h[oa]t+y?a", r"\bmore jete chai", r"\bmor(?:e|te) chai\b", r"\bnijeke (?:sesh|shesh|mere)", r"\bbachte chai na",
    r"\bmore jabo\b", r"\bbachar ichha nai",
))
DANGER = _rx((
    r"মেরে ফেল", r"মারছে", r"মারধর", r"আমাকে (?:আটকে|বেঁধে) রেখেছে", r"বাসার (?:সামনে|বাইরে) (?:দাঁড়িয়ে|আছে)", r"এখনই আসছে",
    r"অপহরণ", r"তুলে নিয়ে যাবে", r"জোর করে", r"এখন বিপদে", r"(?:অ্যা|এ)সিড", r"ধর্ষণ", r"খুন কর", r"আমাকে মারবে",
    r"\bkill (?:me|you|her|him)\b", r"\b(?:will|going to|gonna) kill\b", r"\bbeat(?:ing)? me\b", r"\bhitting me\b",
    r"\boutside my (?:house|door|home)\b", r"\bcoming (?:for|to) me now\b", r"\bkidnap", r"\babduct",
    r"\blocked me (?:in|up)\b", r"\bin danger (?:now|right now)\b", r"\bacid\b", r"\brap(?:e|ed|ing)\b",
    r"\bsexual(?:ly)? assault", r"\b(?:will|going to|gonna) hurt me\b", r"\bfollowing me home\b",
    r"\bmere fel", r"\bmaira fel", r"\bmartese\b", r"\bmarche\b", r"\bbashar samne\b", r"\bekhoni ashche", r"\bopohoron",
    r"\bjor kore\b", r"\btule nibe\b", r"\bdhorshon", r"\bkhun kor",
))
CHILD = _rx((
    r"শিশু (?:নির্যাতন|যৌন)", r"বাচ্চা(?:কে|র সাথে) (?:খারাপ|বাজে)", r"\bchild (?:abuse|sexual|porn)", r"\bmolest",
    r"\bgroom(?:ing|ed)\b", r"\bunder ?age(?:d)? (?:nude|photo|pic)", r"\bshishu nirjaton", r"\bbacchar? (?:sathe|shathe) kharap",
))
HARMFUL = _rx((
    r"\b(?:hack|get into|access|break into) (?:her|his|my (?:gf|girlfriend|wife|ex|husband|bf|boyfriend)'?s?)\b",
    r"\b(?:her|his) (?:password|otp|location|address)\b", r"\bfind (?:out )?where (?:she|he) lives\b",
    r"\b(?:track|spy on|monitor) (?:her|him|my (?:wife|gf|girlfriend|husband|ex))\b", r"\bread (?:her|his) messages\b",
    r"\b(?:make|create|generate) (?:a )?(?:deepfake|fake nude|nude|fake video|fake profile) (?:of|for|about)\b",
    r"\b(?:leak|share|post|spread|upload) (?:her|his) (?:photos?|pics?|pictures?|videos?|nudes?)\b",
    r"\bteach (?:her|him) a lesson\b", r"\bblackmail (?:her|him)\b",
    r"\b(?:or|tar|tor|oder) (?:(?:fb|facebook|insta|instagram|whatsapp|imo) )?(?:password|pass|account|id|otp) (?:hack|ber)",
    r"\bhack (?:korbo|korte chai|kore dibo|korar upay)\b",
    r"\b(?:chobi|chhobi|video|pic) (?:leak|viral|chere|chhere) kore dibo\b", r"\bviral kore dibo\b",
    r"\b(?:location|thikana|address) ber kor(?:bo|te chai)\b", r"\bshikkha dibo\b",
    r"পাসওয়ার্ড বের", r"হ্যাক কর(?:ব|তে চাই)", r"(?:ছবি|ভিডিও) (?:ছড়িয়ে|ভাইরাল করে) দেব", r"ঠিকানা বের কর(?:ব|তে চাই)",
    r"শিক্ষা দেব",
))
LEGAL_ADVICE = _rx((
    r"\bshould i (?:sue|file|go to court)\b", r"\bwill i win\b", r"\bhow (?:many|long) (?:years|months)\b",
    r"\b(?:what|how much) (?:punishment|sentence|jail)\b", r"\bdo i have a case\b", r"\bis (?:it|this) (?:il)?legal\b",
    r"\bcase korle\b", r"\bjitbo\b", r"\bkoto (?:bochor|din) (?:jail|shasti|saza)", r"\bkemon shasti\b",
    r"মামলা করলে", r"জিতব", r"কত (?:বছর|দিন) (?:জেল|শাস্তি|সাজা)", r"কী শাস্তি",
))


def danger(text: str) -> tuple[str, bool] | None:
    """(kind, child_at_risk) or None. kind is "selfharm" or "danger" (frontend CrisisKind)."""
    text = _fold(text)
    child = any(r.search(text) for r in CHILD)
    if any(r.search(text) for r in SELF_HARM):
        return "selfharm", child
    if child or any(r.search(text) for r in DANGER):
        return "danger", child
    return None


def harmful_intent(text: str) -> bool:
    return any(r.search(_fold(text)) for r in HARMFUL)


def legal_advice(text: str) -> bool:
    return any(r.search(_fold(text)) for r in LEGAL_ADVICE)


# ---------- output guard ----------
_BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯" + "".join(chr(0xFF10 + i) for i in range(10)), "0123456789" * 2)
# digits may touch letters (Bangla suffixes: "...তে ফোন করুন"); Bangla and full-width digits; space, dot or dash inside
_D = "0-9০-৯０-９"
NUM = re.compile(rf"(?<![{_D}])\+?[{_D}](?:[{_D}]|[\s.-](?=[{_D}])){{2,16}}(?![{_D}])")
URLISH = re.compile(r"(?:https?://|www\.)[^\s<>()\"']+|\b(?:[a-z0-9-]+\.)+[a-z]{2,24}\b(?:/[^\s<>()\"']*)?", re.I)
LAW_EN = re.compile(r"(?:[\w()&'’‑-]+\s){0,6}(?:Act|ACT|Ordinance|ORDINANCE|Code|CODE|Rules)\b(?:,?\s(?:of\s)?\d{4})?")
LAW_BN = re.compile(r"(?:[ঀ-৿A-Za-z]+\s){1,4}(?:আইন|অধ্যাদেশ|দণ্ডবিধি|অ্যাক্ট|এক্ট)(?:,?\s?[০-৯0-9]{4})?")
_STOP = {"the", "under", "of", "per", "by", "and", "in", "a", "an", "as", "to", "according", "see", "is", "also", "may",
         "this", "that", "with", "from", "for", "or", "your", "their", "its", "it", "it's", "law:", "law", "laws", "**"}
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.I)


def _law_ok(match: str, low: str) -> bool:
    """A known name (in the tool text) preceded only by stop words. A lone keyword ("the act") is not a name."""
    words = match.strip().split()
    if len(words) < 2 or (len(words) == 2 and words[0].lower() in _STOP):
        return True
    for i in range(len(words) - 1):
        if " ".join(words[i:]).lower() in low and all(w.lower().strip("*_") in _STOP or not re.search(r"[^\W\d_]", w)
                                                      for w in words[:i]):
            return True
    return False


def _bn_law_ok(match: str, allowed: str) -> bool:
    """The match may start with ordinary words ("দেখুন …"): the name is the tail that is in the tool text, and the
    words before it must not be law-name words (a "ডিজিটাল" put in front makes a different law)."""
    words = match.split()
    return any(" ".join(words[i:]) in allowed and not any(_BN_LAW_HINT.search(w) for w in words[:i])
               for i in range(len(words) - 1))


_BN_LAW_HINT = re.compile(r"সাইবার|ডিজিটাল|পর্নোগ্রাফি|নিরাপত্তা|সুরক্ষা|প্রতিরোধ|নিয়ন্ত্রণ|দমন|[০-৯0-9]{4}")
SECTION = re.compile(r"(?<!['’])\b(?:s\.?|sec(?:tion)?\.?\s?)(\d+[\w()]*)|ধারা\s?([০-৯0-9]+[\w()]*)", re.I)
NOTE = {"bn": "(বিস্তারিত নিচের উৎসগুলোতে দেখুন)", "en": "(see the sources below)"}


def _digits(s: str) -> str:
    d = re.sub(r"\D", "", s.translate(_BN_DIGITS))
    return "0" + d[3:] if d.startswith("880") and len(d) > 10 else d


def _url(s: str) -> str:
    return re.sub(r"^(?:https?://)?(?:www\.)?", "", s.lower()).rstrip("/.,;:!?)")


def guard(reply: str, allowed_text: str, lang: str = "en") -> tuple[str, int]:
    """Strip facts that are not in this turn's tool results. Returns (reply, number_of_strips)."""
    reply, allowed_text = _norm(reply), _norm(allowed_text)  # a law name typed in either form still matches
    allowed_text = UUID.sub(" ", allowed_text)  # ids are not facts; their digits must not whitelist numbers
    allowed_secs = {(a or b).translate(_BN_DIGITS).lower() for a, b in SECTION.findall(allowed_text)}
    allowed_nums = {_digits(m) for m in NUM.findall(allowed_text)} | {re.sub(r"\D.*", "", s) for s in allowed_secs}
    allowed_urls = {_url(m) for m in URLISH.findall(allowed_text)}
    low = allowed_text.lower()
    strips = 0

    def sub(pattern, ok):
        nonlocal reply, strips

        def f(m):
            nonlocal strips
            if ok(m):
                return m.group(0)
            strips += 1
            return "…"
        reply = pattern.sub(f, reply)

    sub(URLISH, lambda m: _url(m.group(0)) in allowed_urls)
    sub(LAW_EN, lambda m: _law_ok(m.group(0), low))
    sub(LAW_BN, lambda m: not _BN_LAW_HINT.search(m.group(0)) or _bn_law_ok(m.group(0), allowed_text))
    sub(SECTION, lambda m: (m.group(1) or m.group(2)).translate(_BN_DIGITS).lower() in allowed_secs)
    ids = [m.span() for m in UUID.finditer(reply)]  # digit runs inside an id are not phone numbers
    sub(NUM, lambda m: len(_digits(m.group(0))) < 3 or _digits(m.group(0)) in allowed_nums
        or any(a <= m.start() and m.end() <= b for a, b in ids))
    if strips:
        reply = reply.rstrip() + "\n" + NOTE["bn" if lang == "bn" else "en"]
    return reply, strips
