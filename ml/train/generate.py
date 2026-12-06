"""Stage 2 data: assemble Opus-written batches, deduplicate, audit; generate nv_eval with a non-Claude model.

python -m ml.train.generate opus      -> data/raw/synthetic/opus_train.csv (+ audit_flags.csv)
python -m ml.train.generate nv        -> data/raw/synthetic/nv_eval.csv
"""
import csv
import json
import os
import re
import sys
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SYN = ROOT / "data" / "raw" / "synthetic"
LABELS = ["sextortion", "leaked_image", "deepfake", "fake_profile", "hacked",
          "stalking", "threats", "doxxing", "unclear"]
LANGS = ("bn", "banglish", "en")

DEFINITIONS = {
    "sextortion": "someone threatens to share the person's intimate images or video unless they pay money, give favours, meet, or send more images",
    "leaked_image": "a real private or intimate image/video of the person has ALREADY been shared or posted without consent, with no demand",
    "deepfake": "a FAKE, edited, morphed or AI-made image, video or voice of the person is made or shared; the person says it is not real; no demand",
    "fake_profile": "someone created a NEW account impersonating the person with their name or photos (the person's own account is fine)",
    "hacked": "the person's OWN account, email, phone or device was taken over or accessed (password changed, OTP stolen, logged out, spyware)",
    "stalking": "repeated unwanted following, monitoring, contact or location tracking, online or offline",
    "threats": "threats of physical violence: kill, beat, acid, kidnap, sexual violence (no image-leak demand)",
    "doxxing": "the person's private details (home address, phone number, workplace, school, ID card) were published to expose them",
    "unclear": ("vague distress with no identifiable abuse type (e.g. 'something bad is happening, please help'); a general question "
                "(how to report, is this legal, account settings); everyday conflict or worry that is not online abuse (an argument, a "
                "worried parent, a breakup, an ex who calls once); or a mixed case where no single abuse type is clearly the main one"),
}


def norm_key(t):
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", "", t.lower())).strip()


def near_dup_mask(texts, thr=0.9):
    """Keep-mask: drop a row if char 2-4gram cosine > thr with an earlier kept row."""
    from sklearn.feature_extraction.text import TfidfVectorizer
    X = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4)).fit_transform([norm_key(t) for t in texts])
    sims = (X @ X.T).toarray()
    keep = np.ones(len(texts), bool)
    for i in range(len(texts)):
        if keep[i]:
            dup = np.where(sims[i, i + 1:] > thr)[0] + i + 1
            keep[dup] = False
    return keep


def read_batches():
    rows = []
    for lab in LABELS:
        for line in (SYN / "batches" / f"{lab}.txt").read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            lang, text = line.split("|", 1)
            assert lang in LANGS, (lab, line)
            rows.append({"text": text.strip(), "label": lab, "lang": lang})
    return rows


def opus():
    rows = read_batches()
    n0 = len(rows)
    seen, exact = set(), []
    for r in rows:
        k = norm_key(r["text"])
        if k not in seen:
            seen.add(k)
            exact.append(r)
    keep = near_dup_mask([r["text"] for r in exact])
    rows = [r for r, k in zip(exact, keep) if k]
    # Label audit: out-of-fold TF-IDF predictions; confident disagreements are flagged for manual review.
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import cross_val_predict
    from sklearn.pipeline import make_pipeline
    X = [r["text"] for r in rows]
    y = [r["label"] for r in rows]
    pipe = make_pipeline(TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True),
                         LogisticRegression(max_iter=2000, class_weight="balanced"))
    proba = cross_val_predict(pipe, X, y, cv=5, method="predict_proba")
    classes = sorted(set(y))
    flags = []
    for i, r in enumerate(rows):
        j = int(proba[i].argmax())
        if classes[j] != r["label"] and proba[i][j] > 0.5:
            flags.append({**r, "pred": classes[j], "p": round(float(proba[i][j]), 2), "idx": i})
    drops = set(json.loads((SYN / "audit_drop.json").read_text(encoding="utf-8"))) if (SYN / "audit_drop.json").exists() else set()
    final = [r for r in rows if norm_key(r["text"]) not in drops]
    with open(SYN / "opus_train.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, ["text", "label", "lang", "source"])
        w.writeheader()
        for r in final:
            w.writerow({**r, "source": "opus"})
    with open(SYN / "audit_flags.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, ["idx", "label", "pred", "p", "lang", "text"])
        w.writeheader()
        w.writerows(flags)
    stats = {"written": n0, "after_exact_dedup": len(exact), "after_near_dedup": len(rows),
             "audit_flagged": len(flags), "audit_dropped": len(rows) - len(final), "final": len(final)}
    (SYN / "opus_stats.json").write_text(json.dumps(stats, indent=2))
    print(json.dumps(stats))


NV_PROMPT = """You are helping build a TEST set for a classifier in a support app for survivors of technology-facilitated gender-based violence in Bangladesh.
Write {n} short, realistic, FICTIONAL first messages a person might type to a help service. Category: "{label}" = {definition}.
Language: {langdesc}.
Rules: vary the writer (the survivor, or a parent/sibling/spouse writing about a family member), platform (Facebook, Messenger, WhatsApp, imo, Instagram, TikTok), relationship (ex-partner, stranger, classmate, relative), length (3 to 40 words), and style (some with typos, no punctuation, or an emoji).
No real names, no phone numbers, no real addresses, nothing sexually explicit: describe what happened, never depict it.
Every message must clearly belong to "{label}" and not to any of these other categories: {others}.
Return ONLY a JSON array of {n} strings."""

LANGDESC = {
    "bn": "Bangla in Bengali script",
    "banglish": "Banglish: Bangla written in Latin letters the way people type on phones (e.g. 'amar id hack hoye gese'), some English words mixed in",
    "en": "English as written by Bangladeshi users",
}


PROVIDERS = {  # tag -> (base_url, key env var, rows per (class, lang))
    "nv": ("https://integrate.api.nvidia.com/v1", "NVIDIA_API_KEY", {"bn": 18, "banglish": 16, "en": 6}),
    "gx": ("https://api.experientiallabs.ai/v1", "XPL_API_KEY", {"bn": 9, "banglish": 8, "en": 3}),
}


def nv_client(tag="nv"):
    from openai import OpenAI
    base, key, _ = PROVIDERS[tag]
    return OpenAI(base_url=base, api_key=os.environ[key], timeout=300)


def nv_chat(client, model, prompt, tries=4):
    for i in range(tries):
        try:
            r = client.chat.completions.create(model=model, messages=[{"role": "user", "content": prompt}],
                                               temperature=0.9, max_tokens=4000)
            txt = r.choices[0].message.content or ""
            m = re.search(r"\[.*\]", txt, re.S)
            arr = json.loads(m.group(0))
            return [s.strip() for s in arr if isinstance(s, str) and s.strip()]
        except Exception as e:  # retry with backoff
            print("retry", i, type(e).__name__, str(e)[:120])
            time.sleep(3 * 2 ** i)
    return []


def nv(model, tag="nv"):
    client = nv_client(tag)
    per = PROVIDERS[tag][2]
    from concurrent.futures import ThreadPoolExecutor
    jobs = []
    for lab in LABELS:
        others = ", ".join(l for l in LABELS if l != lab)
        for lang, n in per.items():
            jobs.append((lab, lang, n, NV_PROMPT.format(n=n, label=lab, definition=DEFINITIONS[lab], langdesc=LANGDESC[lang], others=others)))

    def work(j):
        lab, lang, n, p = j
        got = nv_chat(client, model, p)
        print(lab, lang, len(got), flush=True)
        return [{"text": t, "label": lab, "lang": lang, "source": tag} for t in got[:n]]
    with ThreadPoolExecutor(6) as ex:
        out = [r for rows in ex.map(work, jobs) for r in rows]
    # exact + near-dup removal, and drop anything that also appears in the Opus set or an earlier eval set
    opus_keys = {norm_key(r["text"]) for r in read_batches()}
    for other in SYN.glob("*_eval.csv"):
        import pandas as pd
        opus_keys |= {norm_key(t) for t in pd.read_csv(other).text}
    seen, rows = set(), []
    for r in out:
        k = norm_key(r["text"])
        if k and k not in seen and k not in opus_keys:
            seen.add(k)
            rows.append(r)
    keep = near_dup_mask([r["text"] for r in rows])
    rows = [r for r, k in zip(rows, keep) if k]
    with open(SYN / f"{tag}_eval_raw.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, ["text", "label", "lang", "source"])
        w.writeheader()
        w.writerows(rows)
    (SYN / f"{tag}_meta.json").write_text(json.dumps({"model": model, "provider": PROVIDERS[tag][0], "generated": len(out), "kept": len(rows)}, indent=2))
    print(tag, "kept", len(rows), "of", len(out))


if __name__ == "__main__":
    if sys.argv[1] == "opus":
        opus()
    elif sys.argv[1] in PROVIDERS:
        nv(sys.argv[2], tag=sys.argv[1])
