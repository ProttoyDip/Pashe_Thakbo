"""Build frozen Stage 1 and Stage 2 datasets in data/processed/.

python -m ml.train.data            -> stage1_{train,val}.csv, stage2_{train,val,test}.csv, data_report.json
Columns: text_raw, text_bn, label, lang, source
"""
import json
import random
import re
from pathlib import Path

import numpy as np
import pandas as pd

from .generate import LABELS as S2_LABELS, near_dup_mask, norm_key
from .preprocess import Transliterator, normalize, scrub, script

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "processed"
S1_LABELS = ["sexual", "threat", "harassment", "neutral"]
SEED = 42


# ---------- Stage 1 mapping: one function per source, returns DataFrame[text, label, source] ----------

def most_severe(sexual, threat, harassment):
    return "sexual" if sexual else "threat" if threat else "harassment" if harassment else None


def map_harassment44k():
    d = pd.read_csv(RAW / "harassment44k" / "dataset.csv")
    m = {"sexual": "sexual", "threat": "threat", "troll": "harassment", "not bully": "neutral"}  # religious dropped
    return pd.DataFrame({"text": d["comment"], "label": d["label"].str.strip().map(m), "source": "harassment44k"})


def map_bencyber():
    d = pd.read_csv(RAW / "bencyber" / "Cyberbulling Bangla Dataset.csv")
    m = {"Sexual Aggression": "sexual", "Violent Extremism": "threat", "Harassment": "harassment", "Neutral": "neutral"}
    return pd.DataFrame({"text": d["Text"], "label": d["Label"].str.strip().map(m), "source": "bencyber"})


def map_multilabel():
    d = pd.read_csv(RAW / "multilabel" / "Multilablel Cyberbully Data.csv")
    lab = [most_severe(s, t, b) for s, t, b in zip(d.sexual, d.threat, d.bully)]
    # no abuse label at all -> neutral; only religious/spam -> drop
    lab = [l if l else ("neutral" if not (r or sp) else None) for l, r, sp in zip(lab, d.religious, d.spam)]
    return pd.DataFrame({"text": d["comment"], "label": lab, "source": "multilabel"})


def map_faisal():
    d = pd.read_excel(RAW / "faisal" / "CyberBulling_Dataset_Bangla.xlsx")
    m = {"sexual": "sexual", "Threat": "threat", "troll": "harassment", "Neutral": "neutral"}  # Political dropped
    return pd.DataFrame({"text": d["Description"], "label": d["Label"].astype(str).str.strip().map(m), "source": "faisal"})


def map_bdshs():
    d = pd.concat([pd.read_csv(RAW / "bdshs" / f"{s}.csv") for s in ("train", "val", "test")])
    t = d["type"].fillna("").astype(str).str.strip()

    def f(x):
        if "religion" in x:
            return None  # conservative: drop anything tagged religion
        if "callToViolence" in x:
            return "threat"
        if "gender" in x:
            return "harassment"
        return None
    return pd.DataFrame({"text": d["sentence"], "label": t.map(f), "source": "bdshs"})


def map_omanisha():
    d = pd.read_csv(RAW / "omanisha" / "dataset.csv")
    m = {"sexual harassment": "sexual", "derogation": "harassment", "non misogynistic": "neutral"}  # stereotype dropped
    return pd.DataFrame({"text": d["Text"], "label": d["Final annotation"].str.strip().str.lower().map(m), "source": "omanisha"})


def map_banth():
    d = pd.concat([pd.read_csv(RAW / "banth" / f"{s}.csv") for s in ("train", "validation", "test")])

    def f(r):
        if r["Label"] == 0:
            return "neutral"
        if r["Abusive/Violence"] == 1:
            return "threat"
        if r["Gender"] == 1 or r["Personal Offense"] == 1:
            return "harassment"
        return None  # political / religious / origin / body-shaming / misc only
    return pd.DataFrame({"text": d["Text"], "label": d.apply(f, axis=1), "source": "banth", "pre_bn": d["bangla"]})


def map_tbolid():
    rows = []
    for s in ("train", "test"):
        for r in json.loads((RAW / "tbolid" / f"{s}.json").read_text(encoding="utf-8")):
            o, tg = str(r.get("offensive_gold", "")).strip(), str(r.get("target_gold", "")).strip()
            lab = "neutral" if o == "N" else "harassment" if (o == "O" and tg == "I") else None
            rows.append({"text": r["text"], "label": lab, "source": "tbolid"})
    return pd.DataFrame(rows)


# Order matters for dedup: earlier sources win conflicts (harassment44k before its BenCyber copy).
STAGE1_SOURCES = [map_harassment44k, map_bencyber, map_multilabel, map_faisal, map_bdshs, map_omanisha, map_banth, map_tbolid]


def lang_of(text, source):
    s = script(text)
    if s == "bn":
        return "bn"
    return "banglish" if source in ("banth", "tbolid") or s == "latin" else "bn"


def build_stage1(translit):
    frames, report = [], {}
    for fn in STAGE1_SOURCES:
        try:
            d = fn()
        except FileNotFoundError as e:
            report[fn.__name__] = f"missing: {e}"
            continue
        n0 = len(d)
        d = d.dropna(subset=["text", "label"])
        d = d[d["text"].astype(str).str.strip().str.len() > 2]
        report[fn.__name__] = {"rows": n0, "mapped": len(d)}
        frames.append(d)
    df = pd.concat(frames, ignore_index=True)
    if "pre_bn" not in df:
        df["pre_bn"] = None
    df["text"] = df["text"].astype(str).str.strip()
    df["key"] = df["text"].map(norm_key)
    n_before = len(df)
    df = df[df["key"].str.len() > 0].drop_duplicates("key", keep="first")
    report["cross_dataset_dedup_removed"] = n_before - len(df)
    df["lang"] = [lang_of(t, s) for t, s in zip(df.text, df.source)]

    # balance: cap neutral at 2x the largest abuse class; keep Banglish share >= 25%
    counts = df.label.value_counts()
    cap = 2 * max(counts.get(l, 0) for l in ("sexual", "threat", "harassment"))
    neu = df[df.label == "neutral"]
    if len(neu) > cap:
        # drop Bangla-script neutrals first so Banglish share is protected
        neu_bl, neu_bn = neu[neu.lang == "banglish"], neu[neu.lang != "banglish"]
        keep_bn = max(0, cap - len(neu_bl))
        neu = pd.concat([neu_bl.sample(min(len(neu_bl), cap), random_state=SEED),
                         neu_bn.sample(min(len(neu_bn), keep_bn), random_state=SEED)])
        df = pd.concat([df[df.label != "neutral"], neu])
    share = (df.lang == "banglish").mean()
    if share < 0.25:  # downsample Bangla-script neutral further until 25% Banglish
        bl = (df.lang == "banglish").sum()
        max_bn = int(bl / 0.25) - bl
        bn_neu = df[(df.lang == "bn") & (df.label == "neutral")]
        excess = (df.lang == "bn").sum() - max_bn
        if excess > 0:
            df = df.drop(bn_neu.sample(min(excess, len(bn_neu)), random_state=SEED).index)
    report["banglish_share"] = round(float((df.lang == "banglish").mean()), 4)

    df["text_raw"] = df["text"].map(scrub)
    pre = [p if isinstance(p, str) and p.strip() else None for p in df["pre_bn"]]
    from .preprocess import to_bn
    df["text_bn"] = to_bn(list(df["text_raw"]), translit, pre_bn=[scrub(p) if p else None for p in pre])
    df = df.sample(frac=1, random_state=SEED).reset_index(drop=True)
    # 95/5 split for Stage 1 monitoring, stratified by label
    val_idx = df.groupby("label", group_keys=False).apply(lambda g: g.sample(frac=0.05, random_state=SEED)).index
    cols = ["text_raw", "text_bn", "label", "lang", "source"]
    df.loc[~df.index.isin(val_idx), cols].to_csv(OUT / "stage1_train.csv", index=False)
    df.loc[df.index.isin(val_idx), cols].to_csv(OUT / "stage1_val.csv", index=False)
    report["final"] = {"total": len(df),
                       "by_class_lang_source": df.groupby(["label", "lang", "source"]).size().reset_index(name="n").to_dict("records")}
    return report


# ---------- Stage 2 ----------

def strat_split(df, frac, seed=SEED):
    """Return (a, b) with b ~ frac of each (label, lang) cell."""
    rng = np.random.RandomState(seed)
    b_idx = []
    for _, g in df.groupby(["label", "lang"]):
        n = int(round(len(g) * frac))
        if len(g) >= 2:
            n = min(max(n, 1), len(g) - 1) if frac > 0 else 0
        b_idx += list(rng.choice(g.index, n, replace=False))
    return df.drop(b_idx), df.loc[b_idx]


def build_stage2(translit):
    syn = RAW / "synthetic"
    opus = pd.read_csv(syn / "opus_train.csv")
    opus["source"] = "opus"
    train, val_opus = strat_split(opus, 0.15)
    val_parts, test_parts = [val_opus], []
    report = {"opus": len(opus)}
    for i, tag in enumerate(("nv", "gx")):  # independent generators: half to val, half to test
        p = syn / f"{tag}_eval.csv"
        if p.exists():
            ev = pd.read_csv(p)
            ev["source"] = tag
            a, b = strat_split(ev, 0.5, seed=SEED + 1 + 10 * i)
            val_parts.append(a)
            test_parts.append(b)
            report[tag] = len(ev)
        else:
            report[tag] = f"Skipped: no {tag}_eval.csv"
    team_files = sorted((RAW / "team").glob("*.csv")) if (RAW / "team").exists() else []
    if team_files:
        team = pd.concat([pd.read_csv(f) for f in team_files])[["text", "label", "lang"]]
        team["source"] = "team"
        a, b = strat_split(team, 0.5, seed=SEED + 2)
        val_parts.append(a)
        test_parts.append(b)
        report["team"] = len(team)
    else:
        report["team"] = "none (data/raw/team/*.csv absent)"
    val, test = pd.concat(val_parts), pd.concat(test_parts) if test_parts else val_opus.iloc[0:0]
    if not test_parts:  # no independent data: carve test out of opus too (weaker evidence)
        train, test = strat_split(train, 0.15 / 0.85, seed=SEED + 3)
        report["test_note"] = "test carved from opus (same generator as train)"
    for name, d in (("train", train), ("val", val), ("test", test)):
        d = d.copy()
        d["text_raw"] = d["text"].astype(str).map(scrub)
        from .preprocess import to_bn
        d["text_bn"] = to_bn(list(d["text_raw"]), translit)
        d[["text_raw", "text_bn", "label", "lang", "source"]].to_csv(OUT / f"stage2_{name}.csv", index=False)
        report[name] = d.groupby(["label", "lang", "source"]).size().reset_index(name="n").to_dict("records")
        report[f"n_{name}"] = len(d)
    return report


def translit_cer(translit, n=500):
    """Character error rate of our transliterator vs BanTH's own Bangla column, on n fixed rows."""
    d = pd.read_csv(RAW / "banth" / "test.csv").dropna(subset=["Text", "bangla"]).sample(n, random_state=SEED)
    hyp = translit([scrub(t) for t in d["Text"]])

    def lev(a, b):
        prev = list(range(len(b) + 1))
        for i, ca in enumerate(a, 1):
            cur = [i]
            for j, cb in enumerate(b, 1):
                cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
            prev = cur
        return prev[-1]
    refs = [normalize(scrub(r)) for r in d["bangla"]]
    hyps = [normalize(h) for h in hyp]
    errs = sum(lev(h, r) for h, r in zip(hyps, refs))
    return round(errs / max(1, sum(len(r) for r in refs)), 4)


def main():
    import torch
    torch.set_num_threads(8)
    random.seed(SEED)
    np.random.seed(SEED)
    OUT.mkdir(parents=True, exist_ok=True)
    import sys
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    tr = Transliterator()
    rp = OUT / "data_report.json"
    rep = json.loads(rp.read_text(encoding="utf-8")) if rp.exists() else {}
    if which in ("all", "stage2"):
        rep["stage2"] = build_stage2(tr)
    if which in ("all", "stage1"):
        rep["stage1"] = build_stage1(tr)
        rep["translit_cer_banth_500"] = translit_cer(tr)
    rp.write_text(json.dumps(rep, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({k: (v if k != "stage1" else {kk: vv for kk, vv in v.items() if kk != "final"}) for k, v in rep.items()
                      if k not in ("stage2",)}, indent=1, default=str)[:3000])


if __name__ == "__main__":
    main()
