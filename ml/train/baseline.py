"""M1: TF-IDF (char 2-5 + word 1-2) + Logistic Regression, C tuned on val. python -m ml.train.baseline"""
import json
import pickle
import sys
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline, make_union

from .evaluate import RESULTS, cpu_latency, metrics, save_json
from .generate import LABELS
from .preprocess import Transliterator, normalize, scrub, script

ROOT = Path(__file__).resolve().parents[2]
PROC = ROOT / "data" / "processed"
BUILD = ROOT / "build" / "m1"


def make(C):
    feats = make_union(TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True, min_df=1),
                       TfidfVectorizer(analyzer="word", ngram_range=(1, 2), sublinear_tf=True, token_pattern=r"(?u)[\w<>]+"))
    return make_pipeline(feats, LogisticRegression(C=C, max_iter=5000, class_weight="balanced"))


def ordered_proba(model, X):
    p = model.predict_proba(X)
    idx = [list(model.classes_).index(l) for l in LABELS]
    return p[:, idx]


def latency(m, inp):
    """p50/p95 of 200 single requests (4 threads), incl. PII scrub and, for text_bn, transliteration from an empty cache."""
    tl = None
    if inp == "text_bn":
        tl = Transliterator(cache_path=ROOT / "build" / "tmp" / "lat_cache_m1.jsonl")
        tl.cache_path.unlink(missing_ok=True)
        tl.cache = {}

    def predict_one(text):
        raw = scrub(text)
        x = raw
        if inp == "text_bn":
            x = normalize(tl([raw])[0] if script(raw) == "latin" else raw)
        return m.predict_proba([x])
    return cpu_latency(predict_one, list(pd.read_csv(PROC / "stage2_val.csv").text_raw))


def remeasure(inp):
    """Latency only, for the saved model: python -m ml.train.baseline latency"""
    f = RESULTS / "runs" / f"M1_{inp}.json"
    res = json.loads(f.read_text(encoding="utf-8"))
    res["latency"] = latency(pickle.load(open(BUILD / f"m1_{inp}.pkl", "rb")), inp)
    save_json(res, f)
    print("M1", inp, "p50", res["latency"]["p50_ms"], "p95", res["latency"]["p95_ms"])


def run(inp):
    tr, va = pd.read_csv(PROC / "stage2_train.csv"), pd.read_csv(PROC / "stage2_val.csv")
    best = None
    for C in (0.3, 1, 3, 10, 30, 100):
        m = make(C).fit(tr[inp], tr.label)
        f = metrics(list(va.label), ordered_proba(m, va[inp]), LABELS)["macro_f1"]
        print(inp, "C", C, f)
        if best is None or f > best[0]:
            best = (f, C, m)
    _, C, m = best
    res = metrics(list(va.label), ordered_proba(m, va[inp]), LABELS, lang=va.lang, source=va.source)
    BUILD.mkdir(parents=True, exist_ok=True)
    pickle.dump(m, open(BUILD / f"m1_{inp}.pkl", "wb"))
    res["latency"] = latency(m, inp)
    res["size_mb"] = round((BUILD / f"m1_{inp}.pkl").stat().st_size / 1e6, 1)
    res.update({"model": "M1", "input": inp, "C": C, "stage1": False, "seeds": [0], "data_label": "Synthetic-data"})
    save_json(res, RESULTS / "runs" / f"M1_{inp}.json")
    print(inp, "best C", C, "val macro-F1", res["macro_f1"], res["macro_f1_ci95"], "p95", res["latency"]["p95_ms"])


if __name__ == "__main__":
    for inp in ("text_raw", "text_bn"):
        remeasure(inp) if sys.argv[1:] == ["latency"] else run(inp)
