"""Shared evaluation: metrics, bootstrap CI, threshold, calibration, CPU latency, figures."""
import json
import time
from pathlib import Path

import numpy as np
from sklearn.metrics import accuracy_score, f1_score, precision_recall_fscore_support

ROOT = Path(__file__).resolve().parents[2]
RESULTS = ROOT / "results"


def bootstrap_ci(y, p, labels, n=1000, seed=0):
    rng = np.random.RandomState(seed)
    y, p = np.asarray(y), np.asarray(p)
    vals = []
    for _ in range(n):
        i = rng.randint(0, len(y), len(y))
        vals.append(f1_score(y[i], p[i], labels=labels, average="macro", zero_division=0))
    return [round(float(np.percentile(vals, 2.5)), 4), round(float(np.percentile(vals, 97.5)), 4)]


def ece(conf, correct, bins=15):
    conf, correct = np.asarray(conf), np.asarray(correct, float)
    edges = np.linspace(0, 1, bins + 1)
    e, rel = 0.0, []
    for lo, hi in zip(edges[:-1], edges[1:]):
        m = (conf > lo) & (conf <= hi)
        if m.any():
            e += m.mean() * abs(conf[m].mean() - correct[m].mean())
            rel.append({"bin": [round(lo, 3), round(hi, 3)], "conf": float(conf[m].mean()), "acc": float(correct[m].mean()), "n": int(m.sum())})
    return round(float(e), 4), rel


def pick_threshold(conf, correct, target=0.90):
    """Lowest threshold t where precision of predictions with conf >= t is >= target."""
    conf, correct = np.asarray(conf), np.asarray(correct, float)
    for t in np.round(np.arange(0.0, 1.0, 0.01), 2):
        m = conf >= t
        if m.sum() >= 5 and correct[m].mean() >= target:
            return {"threshold": float(t), "precision": round(float(correct[m].mean()), 4), "coverage": round(float(m.mean()), 4)}
    return {"threshold": 0.99, "precision": None, "coverage": round(float((conf >= 0.99).mean()), 4), "note": "target precision not reached"}


def at_threshold(conf, correct, t):
    """Precision and coverage of predictions with conf >= t (a threshold chosen elsewhere, e.g. on val)."""
    conf, correct = np.asarray(conf), np.asarray(correct, float)
    m = conf >= t
    return {"threshold": t, "precision": round(float(correct[m].mean()), 4) if m.any() else None, "coverage": round(float(m.mean()), 4)}


def metrics(y_true, proba, labels, lang=None, source=None):
    proba = np.asarray(proba)
    pred_idx = proba.argmax(1)
    y_pred = [labels[i] for i in pred_idx]
    conf = proba.max(1)
    correct = np.array([a == b for a, b in zip(y_true, y_pred)])
    p, r, f, s = precision_recall_fscore_support(y_true, y_pred, labels=labels, zero_division=0)
    out = {
        "n": len(y_true),
        "macro_f1": round(float(f1_score(y_true, y_pred, labels=labels, average="macro", zero_division=0)), 4),
        "macro_f1_ci95": bootstrap_ci(y_true, y_pred, labels),
        "weighted_f1": round(float(f1_score(y_true, y_pred, labels=labels, average="weighted", zero_division=0)), 4),
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "per_class": {l: {"p": round(float(a), 4), "r": round(float(b), 4), "f1": round(float(c), 4), "n": int(d)}
                      for l, a, b, c, d in zip(labels, p, r, f, s)},
    }
    out["lowest_class_f1"] = min(v["f1"] for v in out["per_class"].values())
    out["lowest_class"] = min(out["per_class"], key=lambda k: out["per_class"][k]["f1"])
    for name, groups in (("by_lang", lang), ("by_source", source)):
        if groups is not None:
            g = np.asarray(groups)
            out[name] = {}
            for v in sorted(set(g)):
                m = g == v
                yt = [y for y, k in zip(y_true, m) if k]
                yp = [y for y, k in zip(y_pred, m) if k]
                out[name][v] = {"n": int(m.sum()), "macro_f1": round(float(f1_score(yt, yp, labels=sorted(set(yt)), average="macro", zero_division=0)), 4)}
    out["ece"], out["reliability"] = ece(conf, correct)
    out["threshold"] = pick_threshold(conf, correct)
    out["y_pred"] = y_pred
    return out


def cpu_latency(predict_one, texts, n=200, threads=4):
    import torch
    torch.set_num_threads(threads)
    for t in texts[:5]:
        predict_one(t)  # warm-up
    times = []
    for i in range(n):
        t0 = time.perf_counter()
        predict_one(texts[i % len(texts)])
        times.append((time.perf_counter() - t0) * 1000)
    return {"p50_ms": round(float(np.percentile(times, 50)), 1), "p95_ms": round(float(np.percentile(times, 95)), 1), "n": n, "threads": threads}


def dir_size_mb(path):
    return round(sum(f.stat().st_size for f in Path(path).rglob("*") if f.is_file()) / 1e6, 1)


def save_json(obj, path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(obj, indent=2, ensure_ascii=False, default=float), encoding="utf-8")
