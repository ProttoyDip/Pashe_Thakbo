"""PREREG_v2 §4.4-§6: lock the winner on val, open test_v2 once, export the winner.

python -m ml.train.v2_final lock     # val only: T (§4.4), threshold (§4.5), checkpoint SHA-256 -> results/v2/SELECTION.md
python -m ml.train.v2_final test     # test_v2, ONCE: refuses unless SELECTION.md is committed, refuses a second run
python -m ml.train.v2_final export   # fp32 winner + T + threshold -> PT_EXPORT (outside the OneDrive repo)
"""
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix

from . import select_winner as sw
from . import v2_candidates as vc
from .evaluate import at_threshold, bootstrap_ci, ece, metrics, pick_threshold, save_json
from .generate import LABELS
from .import_kaggle import load, predict
from .preprocess import scrub
from .v2_report import FLOOR, fit_t

ROOT, OUT = vc.ROOT, vc.OUT
RUNS = ROOT / "results" / "kaggle"
WINNER, REFS = ("V2B", 42), (("V2A", 2026), ("V2D", 42))  # best val seed of each model (report_v2.json per_seed)
SCORES = OUT / "test_v2_scores.json"
OPENED = ROOT / "build" / "test_v2_opened.json"  # written before test_v2 is read; its presence blocks a rerun
EXPORT = Path(os.environ.get("PT_EXPORT", "C:/pt_models/V2B_s42"))


def ck(mid, seed):
    return RUNS / mid / "results" / f"{mid}_text_raw" / f"best_s{seed}"


def val_proba(mid, seed):
    return np.load(RUNS / mid / "results" / f"{mid}_text_raw" / f"val_proba_local_s{seed}.npy")


def scale(p, t):
    z = np.log(np.clip(p, 1e-12, 1)) / t
    z = np.exp(z - z.max(1, keepdims=True))
    return z / z.sum(1, keepdims=True)


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def calib(mid, seed, va):
    """Val-fitted temperature (NLL) and the val threshold on the calibrated probabilities (§4.4-4.5)."""
    p = val_proba(mid, seed)
    t, pc = fit_t(p, va.label)
    yi = np.array([LABELS.index(l) for l in va.label])
    return {"temperature": round(t, 4), "val_ece": ece(p.max(1), p.argmax(1) == yi)[0],
            "val_ece_after_t": ece(pc.max(1), pc.argmax(1) == yi)[0],
            "threshold": pick_threshold(pc.max(1), pc.argmax(1) == yi),
            "val_macro_f1": metrics(list(va.label), p, LABELS)["macro_f1"]}


def lock():
    va = pd.read_csv(vc.V2 / "stage2_val.csv")
    mid, seed = WINNER
    c = calib(mid, seed, va)
    st = ck(mid, seed) / "model.safetensors"
    lb = pd.read_csv(OUT / "leaderboard_v2.csv").set_index("id")
    a8 = json.loads((OUT / "latency_a8.json").read_text(encoding="utf-8"))
    per_seed = json.loads((OUT / "report_v2.json").read_text(encoding="utf-8"))["models"][mid]["per_seed"]
    sel = {"winner": f"{mid}_text_raw_s{seed}", "model": mid, "seed": seed, "variant": "fp32 + temperature (§4.4)",
           "checkpoint": str(st.relative_to(ROOT)).replace("\\", "/"), "checkpoint_sha256": sha256(st),
           "checkpoint_dtype": "float16 on disk (loaded as float32)", "checkpoint_bytes": st.stat().st_size, **c,
           "a8_median_p95_ms": a8["median_p95_ms"],
           "per_seed_val_macro_f1": {s: per_seed[f"{mid}_s{s}"]["macro_f1"] for s in (13, 42, 2026)}}
    save_json(sel, OUT / "selection_v2.json")
    rows = []
    for i in ["V2A", "V2B", "V2D", "V2A-int8", "V2B-int8", "V2D-int8", "V2B-ens3", "C", "V2B-ens3-int8", "C-int8"]:
        r = lb.loc[i]
        p95 = r.p95_ms if pd.notna(r.p95_ms) else None
        why = []
        if p95 is None:
            why.append("p95 not measured")
        elif p95 > 400:
            why.append(f"p95 {p95:.0f} ms > 400")
        if isinstance(r.below_class_floor, str) and r.below_class_floor:
            why.append("below class floor: " + r.below_class_floor.replace(";", ", "))
        rows.append(f"| {i} | {r.val_macro_f1_mean:.4f} | {r.unclear_f1:.3f} | {'—' if p95 is None else f'{p95:.1f}'} | "
                    f"{'yes' if p95 is not None and p95 <= 400 else 'no'} | {'; '.join(why) or '—'} |")
    md = f"""# v2 selection (PREREG_v2 §4 + A8), locked before test_v2 is opened

Written {pd.Timestamp.now():%a %d %b %Y %H:%M} (Dhaka). Val_v2 only; test_v2 has not been read by any v2 model.

## Winner

- **{sel['winner']}**: XLM-R large (candidate B), fp32 at serving, **with §4.4 temperature scaling, T = {c['temperature']}**.
- §4.2 ranks models by the mean val macro-F1 over seeds: V2B {lb.loc['V2B'].val_macro_f1_mean:.4f}, ahead of V2D {lb.loc['V2D'].val_macro_f1_mean:.4f} and V2A {lb.loc['V2A'].val_macro_f1_mean:.4f} by more than 1.0 point, so no tiebreak (§4.3) applies.
- §4 does not say which seed ships. The seed with the best val macro-F1 is shipped: s42 {sel['per_seed_val_macro_f1'][42]} (s13 {sel['per_seed_val_macro_f1'][13]}, s2026 {sel['per_seed_val_macro_f1'][2026]}). It is the same checkpoint whose p95 entered A8.
- Checkpoint: `{sel['checkpoint']}`, {sel['checkpoint_dtype']}, {st.stat().st_size} bytes.
  - SHA-256 `{sel['checkpoint_sha256']}`
- Calibration (§4.4): val ECE {c['val_ece']} > 0.05, so T is fitted on val_v2 by NLL. Val ECE after T is {c['val_ece_after_t']} (fitted and scored on val, so optimistic). The served probabilities are softmax(logits / T).
- Threshold (§4.5, on calibrated val probabilities): **{c['threshold']['threshold']}**, with val precision {c['threshold']['precision']} and coverage {c['threshold']['coverage']}.

## Eligibility (§4.1 with A8: median p95 of 10 runs, 2 threads, Docker)

| entry | val macro-F1 (mean) | val unclear F1 | p95 ms | p95 ≤ 400 | out because |
|---|---|---|---|---|---|
{chr(10).join(rows)}

- **C and V2B-3seed** (the same three V2B runs, mean of probabilities): p95 1072 ms, over the 400 ms limit. C's val macro-F1 (0.9817) is a single ensemble value; it is not eligible.
- **int8 entries:** V2A-, V2B-, V2B-ens3- and C-int8 fall below at least one per-class floor (unclear 0.75, other classes 0.80). V2D-int8 clears the floors but its p95 was not measured, and its val macro-F1 (0.8588) is far below V2B's. Dynamic int8 costs 0.10–0.21 macro-F1 on every model, so no int8 entry is shipped.
- A8 medians: V2A {a8['median_p95_ms']['V2A']} ms, V2B {a8['median_p95_ms']['V2B']} ms, V2D {a8['median_p95_ms']['V2D']} ms (results/v2/latency_a8.json).

After this file is committed, the winner does not change, whatever test_v2 shows.
"""
    (OUT / "SELECTION.md").write_text(md, encoding="utf-8")
    print("LOCKED", sel["winner"], "T", c["temperature"], "threshold", c["threshold"], "sha256", sel["checkpoint_sha256"])


def evaluate(df, models, tag, split):
    """Score each (name, mid, seed, temperature) on df; confusion CSVs under results/v2/confusion/<split>_<name>.csv."""
    y = list(df.label)
    yi = np.array([LABELS.index(l) for l in y])
    texts = [scrub(t) for t in df.text_raw.astype(str)]  # the served preprocessing (ml.app.prepare for text_raw)
    out = {}
    for name, mid, seed, t in models:
        model, tok = load(ck(mid, seed))
        raw = predict(model, tok, texts)
        np.save(ROOT / "build" / f"{split}_proba_{name}.npy", raw)  # git-ignored: never predict this split again
        p = scale(raw, t)
        m = metrics(y, p, LABELS, lang=df.lang, source=df.source)
        pred = np.array(m["y_pred"])
        r = {"checkpoint": f"{mid}_text_raw_s{seed}", "role": tag[name], "temperature": t, "n": m["n"],
             "macro_f1": m["macro_f1"], "macro_f1_ci95_1000_seed0": m["macro_f1_ci95"],
             "macro_f1_ci95_10000_seed0": bootstrap_ci(y, pred, LABELS, n=10000, seed=0), "accuracy": m["accuracy"],
             "per_class": m["per_class"], "by_script": m["by_lang"], "by_source": m["by_source"],
             "ece_with_t": m["ece"], "ece_raw": ece(raw.max(1), raw.argmax(1) == yi)[0],
             "below_floor": {l: v["f1"] for l, v in m["per_class"].items() if v["f1"] < FLOOR[l]}}
        if "bn" in r["by_script"] and "banglish" in r["by_script"]:
            r["banglish_bn_gap_points"] = round(abs(r["by_script"]["banglish"]["macro_f1"] - r["by_script"]["bn"]["macro_f1"]) * 100, 2)
        pd.DataFrame(confusion_matrix(y, pred, labels=LABELS), index=LABELS, columns=LABELS).to_csv(
            (ROOT / "build" if split == "dryrun" else OUT / "confusion") / f"{split}_{name}.csv")  # rows = true, columns = predicted
        out[name] = r
        print(split, name, r["macro_f1"], r["macro_f1_ci95_10000_seed0"], "acc", r["accuracy"])
    return out


def committed(path):
    return subprocess.run(["git", "log", "-1", "--format=%H", "--", str(path)], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def test(dry=os.environ.get("PT_DRYRUN") == "1"):
    """dry=True runs the same pipeline on val_v2 (never test_v2) and writes only build/dryrun_*."""
    if not dry and (SCORES.exists() or OPENED.exists()):
        sys.exit("test_v2 already evaluated once; refusing to evaluate again")
    lock_commit = committed(OUT / "SELECTION.md") or ("dry run" if dry else "")
    if not lock_commit:
        sys.exit("commit results/v2/SELECTION.md first; the winner is locked before test_v2 is opened")
    sel = json.loads((OUT / "selection_v2.json").read_text(encoding="utf-8"))
    va = pd.read_csv(vc.V2 / "stage2_val.csv")
    ref_t = {f"{m}_s{s}": calib(m, s, va) for m, s in REFS}  # val-fitted T for the references (ECE only; argmax unchanged)
    models = [(f"{sel['model']}_s{sel['seed']}", sel["model"], sel["seed"], sel["temperature"])]
    models += [(f"{m}_s{s}", m, s, ref_t[f"{m}_s{s}"]["temperature"]) for m, s in REFS]
    tag = {models[0][0]: "SELECTED (locked before test)"} | {n: "reference only; cannot change the selection" for n, *_ in models[1:]}
    split = "dryrun" if dry else "test_v2"
    if not dry:
        OPENED.parent.mkdir(exist_ok=True)
        OPENED.write_text(json.dumps({"opened": pd.Timestamp.now().isoformat(), "lock_commit": lock_commit}))
    te = va if dry else pd.read_csv(sw.PROC / "stage2_test_v2.csv")
    res = evaluate(te, models, tag, split)
    w = res[models[0][0]]
    yi = np.array([LABELS.index(l) for l in te.label])
    p = scale(np.load(ROOT / "build" / f"{split}_proba_{models[0][0]}.npy"), sel["temperature"])
    w["at_served_threshold"] = at_threshold(p.max(1), p.argmax(1) == yi, sel["threshold"]["threshold"])
    p95 = sel["a8_median_p95_ms"][sel["model"]]
    others = {l: v["f1"] for l, v in w["per_class"].items() if l != "unclear"}
    w["targets"] = {
        "T1 macro-F1 >= 0.90": [w["macro_f1"], w["macro_f1"] >= 0.90],
        "T2 unclear F1 >= 0.75": [w["per_class"]["unclear"]["f1"], w["per_class"]["unclear"]["f1"] >= 0.75],
        "T3 every other class F1 >= 0.80": [min(others.values()), min(others.values()) >= 0.80],
        "T4 Banglish-bn gap <= 3 points": [w["banglish_bn_gap_points"], w["banglish_bn_gap_points"] <= 3],
        "T5 p95 <= 400 ms (A8 median, val texts)": [p95, p95 <= 400],
        "T6 ECE <= 0.05": [w["ece_with_t"], w["ece_with_t"] <= 0.05],
        "T7 precision at served threshold >= 0.90": [w["at_served_threshold"]["precision"],
                                                     (w["at_served_threshold"]["precision"] or 0) >= 0.90]}
    w["user_brief_target_0.85"] = [w["macro_f1"], w["macro_f1"] >= 0.85]
    val = json.loads((OUT / "report_v2.json").read_text(encoding="utf-8"))["models"]
    for n, r in res.items():
        m, s = n.split("_s")
        r["val_macro_f1"] = val[m]["per_seed"][f"{m}_s{s}"]["macro_f1"]
        r["test_minus_val"] = round(r["macro_f1"] - r["val_macro_f1"], 4)
    seen = {} if dry else evaluate(pd.read_csv(sw.PROC / "stage2_test.csv"), models[:1], {models[0][0]: "test_v1 (seen; continuity only)"}, "test_v1")
    save_json({"split": "test_v2", "sha256_sealed": "fa4da50b8d0975b0dab14ce411e1964a5d7c9d8e151217fbae0f312e849f56d0",
               "lock_commit": lock_commit, "winner": sel["winner"], "models": res, "test_v1_seen": seen,
               "not_run": "M5 (Nemotron few-shot, PREREG §5 reference) was not run in this pass"},
              ROOT / "build" / "dryrun_scores.json" if dry else SCORES)
    print("TARGETS", json.dumps(w["targets"]))


def export():
    sel = json.loads((OUT / "selection_v2.json").read_text(encoding="utf-8"))
    src = ROOT / Path(sel["checkpoint"]).parent
    assert sha256(src / "model.safetensors") == sel["checkpoint_sha256"], "checkpoint changed since the lock"
    model, tok = load(src)  # fp16 on disk -> float32 for the CPU service
    EXPORT.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(EXPORT, safe_serialization=True)
    tok.save_pretrained(EXPORT)
    (EXPORT / "labels.json").write_text(json.dumps(LABELS))
    (EXPORT / "threshold.json").write_text(json.dumps(sel["threshold"]))
    (EXPORT / "serving.json").write_text(json.dumps({"model_id": sel["winner"], "input": "text_raw", "max_len": 128,
                                                      "temperature": sel["temperature"]}))
    print("exported", sel["winner"], "to", EXPORT)


if __name__ == "__main__":
    {"lock": lock, "test": test, "export": export}[sys.argv[1]]()
