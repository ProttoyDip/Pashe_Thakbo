"""v2 validation report (docs/ml/PREREG_v2.md §3-4). Scores come from val_v2 only. test_v2 is read only by `leak`,
for normalised-text and character 5-gram overlap counts: no model ever sees it here and no text is printed.

python -m ml.train.v2_report        # -> results/v2/report_v2.json, results/v2/confusion/<entry>.csv, results/v2/leaderboard_v2.csv
python -m ml.train.v2_report leak   # -> results/v2/leakage_v2.json (counts only)

Inputs, all made earlier: import_kaggle (val_proba_local_s*.npy = the local re-score of each checkpoint), v2_candidates
int8 (int8 probabilities and sizes), v2_candidates ensemble --no-teacher (C's members), v2_candidates latency (§4 p95).
"""
import json
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar
from sklearn.metrics import confusion_matrix

from . import select_winner as sw
from . import v2_candidates as vc
from .evaluate import dir_size_mb, ece, metrics, save_json
from .generate import LABELS, norm_key

OUT = vc.OUT
MODELS = ("V2A", "V2B", "V2D")
P95_MAX = 400  # §4 eligibility, ms at 2 threads
FLOOR = {l: (0.75 if l == "unclear" else 0.80) for l in LABELS}  # PREREG_v2 per-class targets


def fit_t(p, y):
    """One temperature on log-probabilities by NLL (equivalent to scaling the logits); returns T and the scaled probs."""
    lp, yi = np.log(np.clip(p, 1e-12, 1)), np.array([LABELS.index(l) for l in y])

    def scaled(t):
        z = lp / t
        z = np.exp(z - z.max(1, keepdims=True))
        return z / z.sum(1, keepdims=True)

    t = minimize_scalar(lambda t: -np.log(scaled(t)[np.arange(len(yi)), yi] + 1e-12).mean(), bounds=(0.05, 10), method="bounded").x
    return float(t), scaled(t)


def score(va, p, name):
    m = metrics(list(va.label), p, LABELS, lang=va.lang, source=va.source)
    t, pc = fit_t(p, va.label)
    yi = np.array([LABELS.index(l) for l in va.label])
    (OUT / "confusion").mkdir(parents=True, exist_ok=True)
    pd.DataFrame(confusion_matrix(list(va.label), m["y_pred"], labels=LABELS), index=LABELS, columns=LABELS).to_csv(
        OUT / "confusion" / f"{name}.csv")  # rows = true label, columns = predicted
    return {"macro_f1": m["macro_f1"], "accuracy": m["accuracy"], "per_class_f1": {l: v["f1"] for l, v in m["per_class"].items()},
            "by_script": {g: v["macro_f1"] for g, v in m["by_lang"].items()}, "ece": m["ece"], "temperature": round(t, 3),
            "ece_after_t": round(float(ece(pc.max(1), pc.argmax(1) == yi)[0]), 4)}  # T fit and scored on val: optimistic


def logit_mean(ps):
    z = np.mean([np.log(np.clip(p, 1e-12, 1)) for p in ps], 0)
    z = np.exp(z - z.max(1, keepdims=True))
    return z / z.sum(1, keepdims=True)


def agg(entries):
    """Mean (and sample std) over seeds of the scalar fields; per-class and per-script means too."""
    xs = list(entries.values())
    f = [x["macro_f1"] for x in xs]
    return {"macro_f1_mean": round(float(np.mean(f)), 4), "macro_f1_std": round(float(np.std(f, ddof=1)), 4) if len(f) > 1 else None,
            "accuracy": round(float(np.mean([x["accuracy"] for x in xs])), 4),
            "per_class_f1": {l: round(float(np.mean([x["per_class_f1"][l] for x in xs])), 4) for l in LABELS},
            "by_script": {g: round(float(np.mean([x["by_script"][g] for x in xs])), 4) for g in xs[0]["by_script"]},
            "ece": round(float(np.mean([x["ece"] for x in xs])), 4), "ece_after_t": round(float(np.mean([x["ece_after_t"] for x in xs])), 4)}


def report():
    va = vc.val()
    lat = json.loads((OUT / "latency.json").read_text()) if (OUT / "latency.json").exists() else {}
    reps = json.loads((OUT / "latency_repeats.json").read_text()) if (OUT / "latency_repeats.json").exists() else {}
    a8 = json.loads((OUT / "latency_a8.json").read_text()) if (OUT / "latency_a8.json").exists() else {}
    for e, m in a8.get("median_p95_ms", {}).items():  # §8 A8: the median over 10 runs replaces any single run
        lat[e] = {"p50_ms": a8["median_p50_ms"][e], "p95_ms": m, "a8": True}
    rep, problems = {"n_val": len(va), "models": {}, "ensembles": {}}, []
    probs, probs8 = {}, {}
    for mid in MODELS:
        try:
            rs = vc.runs(mid)
        except SystemExit:
            continue
        res = sw.KAG / mid / "results"
        summ = json.loads((res / "summary.json").read_text()) if (res / "summary.json").exists() else None
        if summ is None:
            problems.append(f"{mid}: summary.json missing")
        seeds, seeds8 = {}, {}
        i8 = json.loads((OUT / f"int8_{mid}.json").read_text())["per_seed"] if (OUT / f"int8_{mid}.json").exists() else {}
        for rid, seed, vd in rs:
            f = vd / f"val_proba_local_s{seed}.npy"
            if not f.exists():
                problems.append(f"{rid}: no local re-score (checkpoint missing?)")
                continue
            probs[rid] = np.load(f)
            kag = json.loads((vd / f"metrics_s{seed}.json").read_text()).get("best_val_macro_f1")
            seeds[rid] = {**score(va, probs[rid], rid), "kaggle_macro_f1": kag, "size_mb": round(dir_size_mb(vd / f"best_s{seed}"), 1)}
            if kag is None or abs(seeds[rid]["macro_f1"] - kag) > 0.005:
                problems.append(f"{rid}: local {seeds[rid]['macro_f1']} vs Kaggle {kag} (> 0.005)")
            f8 = OUT / "int8" / f"{rid}_val_proba.npy"
            if rid in i8 and f8.exists():
                probs8[rid] = np.load(f8)
                seeds8[rid] = {**score(va, probs8[rid], f"{rid}-int8"), "size_mb": i8[rid].get("size_mb")}
        if not seeds:
            continue
        best = max(seeds, key=lambda r: seeds[r]["macro_f1"])
        rep["models"][mid] = {"summary": {k: (summ or {}).get(k) for k in ("seeds", "runs", "skipped", "stalled", "errors", "teacher")},
                              "per_seed": seeds, "best_seed": best, **agg(seeds),
                              "int8": {"per_seed": seeds8, **(agg(seeds8) if seeds8 else {}),
                                       "best_seed_drop": round(seeds[best]["macro_f1"] - seeds8[best]["macro_f1"], 4) if best in seeds8 else None}}
    if "V2B" in rep["models"]:
        mem = list(rep["models"]["V2B"]["per_seed"])
        rep["ensembles"]["V2B-ens3"] = {"members": mem, "combine": "mean of log-probabilities (logit average)",
                                        **score(va, logit_mean([probs[r] for r in mem]), "V2B-ens3")}
        if all(r in probs8 for r in mem):
            rep["ensembles"]["V2B-ens3-int8"] = {"members": mem, **score(va, logit_mean([probs8[r] for r in mem]), "V2B-ens3-int8")}
    if (OUT / "ensemble_C.json").exists():
        mem = json.loads((OUT / "ensemble_C.json").read_text())["members"]
        if all(r in probs for r in mem):  # §3 C: mean of probabilities
            rep["ensembles"]["C"] = {"members": mem, "combine": "mean of probabilities (§3)", **score(va, np.mean([probs[r] for r in mem], 0), "C")}
        if all(r in probs8 for r in mem):
            rep["ensembles"]["C-int8"] = {"members": mem, **score(va, np.mean([probs8[r] for r in mem], 0), "C-int8")}

    rows = []

    same = {"V2B-ens3": "C", "V2B-ens3-int8": "C-int8"} if set(rep["ensembles"].get("C", {}).get("members", [])) == set(
        rep["ensembles"].get("V2B-ens3", {}).get("members", ["-"])) else {}  # same members in sequence: same latency

    def row(id_, model, variant, seeds, a, size, notes=""):
        l = lat.get(id_) or lat.get(same.get(id_, ""), {})
        sc = a.get("by_script", {})
        pc = a.get("per_class_f1", {})
        miss = [c for c in LABELS if pc.get(c, 1) < FLOOR[c]]
        rows.append({"id": id_, "model": model, "variant": variant, "seeds": seeds,
                     "val_macro_f1_mean": a.get("macro_f1_mean", a.get("macro_f1")), "val_macro_f1_std": a.get("macro_f1_std"),
                     "f1_bn": sc.get("bn"), "f1_banglish": sc.get("banglish"), "f1_en": sc.get("en"), "unclear_f1": pc.get("unclear"),
                     "lowest_class_f1": min(pc.values()) if pc else None, "below_class_floor": ";".join(miss),
                     "ece": a.get("ece"), "ece_after_t": a.get("ece_after_t"), "p50_ms": l.get("p50_ms"), "p95_ms": l.get("p95_ms"),
                     "size_mb": size, "notes": "; ".join(x for x in (notes, "p50/p95 = A8 median of 10 runs" if l.get("a8") else "",
                                                                     f"earlier ad-hoc p95 runs (not used) {reps[id_]['p95_ms']}" if id_ in reps else "") if x)})

    for mid, m in rep["models"].items():
        b = m["best_seed"]
        row(mid, mid, "fp32", ";".join(m["per_seed"]), m, m["per_seed"][b]["size_mb"], f"p95 and size: best val seed {b}")
        if m["int8"]["per_seed"]:
            row(f"{mid}-int8", mid, "int8", ";".join(m["int8"]["per_seed"]), m["int8"], m["int8"]["per_seed"].get(b, {}).get("size_mb"),
                f"torch dynamic int8 (§3); best-seed drop {m['int8']['best_seed_drop']}")
    for e, v in rep["ensembles"].items():
        base = e.removesuffix("-int8")
        sizes = [(rep["models"][r.split("_s")[0]]["int8"]["per_seed"] if e.endswith("-int8") else rep["models"][r.split("_s")[0]]["per_seed"])
                 .get(r, {}).get("size_mb") for r in v["members"]]
        row(e, base, "ensemble-int8" if e.endswith("-int8") else "ensemble", ";".join(v["members"]), v,
            round(sum(sizes), 1) if None not in sizes else None, f"{v.get('combine', '')}; p95 = members in sequence".strip("; "))
    rows.append({"id": "M4_text_raw (v1)", "model": "M4", "variant": "fp32", "seeds": "13;42;2026", "p95_ms": 83.3,
                 "notes": "REFERENCE ONLY: v1 winner, test macro-F1 0.826 on the v1 test set (n=254); NOT comparable with val_v2"})
    lb = pd.DataFrame(rows)
    lb["macro_f1"] = lb.val_macro_f1_mean  # import_kaggle sorts and upserts on id / macro_f1
    lb.to_csv(OUT / "leaderboard_v2.csv", index=False)

    # PREREG_v2 §4 on val: eligible = measured p95 <= 400; winner = highest mean; within 1.0 pt -> unclear F1, Banglish gap, p95
    cand = lb[lb.model != "M4"].copy()
    cand["eligible"] = cand.p95_ms.notna() & (cand.p95_ms <= P95_MAX)
    el = cand[cand.eligible]
    lead = None
    if len(el):
        top = el.val_macro_f1_mean.max()
        tie = el[el.val_macro_f1_mean >= top - 0.01].assign(gap=lambda d: (d.f1_banglish - d.f1_bn).abs())
        lead = tie.sort_values(["unclear_f1", "gap", "p95_ms"], ascending=[False, True, True]).iloc[0].id
    rep.update({"leaderboard": rows, "problems": problems, "leader_under_prereg_rule": lead,
                "not_eligible": cand[~cand.eligible].id.tolist(), "below_class_floor": {r.id: r.below_class_floor for r in cand.itertuples() if r.below_class_floor}})
    save_json(rep, OUT / "report_v2.json")
    cols = ["id", "val_macro_f1_mean", "val_macro_f1_std", "f1_bn", "f1_banglish", "f1_en", "unclear_f1", "ece", "ece_after_t", "p50_ms", "p95_ms", "size_mb"]
    print(lb[cols].to_string(index=False))
    print("leader under §4 (val, p95 <= 400 ms):", lead, "| not eligible:", rep["not_eligible"], "| below class floor:", rep["below_class_floor"])
    print("PROBLEMS" if problems else "OK", *problems, sep="\n  ")


def near_pairs(a, b, thr=0.8, same=False):
    """(rows of b with a near copy in a, pairs) by character 5-gram Jaccard > thr on norm_key text."""
    from sklearn.feature_extraction.text import CountVectorizer
    ka, kb = [norm_key(t) for t in a], [norm_key(t) for t in b]
    vec = CountVectorizer(analyzer="char", ngram_range=(5, 5), binary=True, lowercase=False).fit(ka + kb)
    A, B = vec.transform(ka), vec.transform(kb)
    inter = (B @ A.T).tocoo()
    sa, sb = np.asarray(A.sum(1)).ravel(), np.asarray(B.sum(1)).ravel()
    j = inter.data / (sb[inter.row] + sa[inter.col] - inter.data)
    keep = j > thr
    if same:
        keep &= inter.row < inter.col  # each unordered pair once, no self-pairs
    return len(set(inter.row[keep])), int(keep.sum())


def leak():
    tr = pd.read_csv(vc.V2 / "stage2_train.csv").text_raw.dropna().astype(str).tolist()
    va = vc.val().text_raw.astype(str).tolist()
    te = pd.read_csv(sw.PROC / "stage2_test_v2.csv").text_raw.dropna().astype(str).tolist()  # counts only, never printed
    s = {"train": tr, "val": va, "test_v2": te}
    out = {"n": {k: len(v) for k, v in s.items()}, "method": "norm_key text; near = character 5-gram Jaccard > 0.8"}
    keys = {k: [norm_key(t) for t in v] for k, v in s.items()}
    for k, v in keys.items():
        out[f"exact_within_{k}"] = len(v) - len(set(v))
        out[f"near_within_{k}_rows"], out[f"near_within_{k}_pairs"] = near_pairs(s[k], s[k], same=True)
    for a, b in (("train", "val"), ("train", "test_v2"), ("val", "test_v2")):
        sa = set(keys[a])
        out[f"exact_{b}_rows_in_{a}"] = sum(k in sa for k in keys[b])
        out[f"near_{b}_rows_vs_{a}"], out[f"near_{b}_vs_{a}_pairs"] = near_pairs(s[a], s[b])
    save_json(out, OUT / "leakage_v2.json")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    leak() if sys.argv[1:] == ["leak"] else report()
