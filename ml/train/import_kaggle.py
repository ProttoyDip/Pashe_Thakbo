"""Import one model's Kaggle results zip, check it, re-evaluate locally, measure CPU latency, add it to the leaderboard.

python -m ml.train.import_kaggle --model M3 --zip ~/Downloads/res_M3.zip

- Any zip layout works: a run directory is any folder that holds val_proba_s*.npy.
- Checks summary.json and every expected run (variants x seeds); loads each checkpoint on CPU as float32.
- Re-evaluates each checkpoint on the frozen validation split; flags |local - Kaggle| macro-F1 > 0.5 points.
- Writes results/kaggle/<MODEL>/import_report.json and upserts the model's rows in results/leaderboard.csv.
"""
import argparse
import json
import platform
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

from . import select_winner as sw
from .evaluate import cpu_latency, dir_size_mb, metrics, save_json
from .generate import LABELS
from .kaggle_runner import MODELS, config, planned_runs
from .preprocess import Transliterator, normalize, scrub, script

ROOT = Path(__file__).resolve().parents[2]
TOL = 0.005  # 0.5 macro-F1 points


def expected(mid, seeds=None):
    """{variant: [seeds]} from the same run plan the notebook uses."""
    out = {}
    for r in planned_runs(mid, seeds):
        v, s = r.rsplit("_s", 1)
        out.setdefault(v, []).append(int(s))
    return out


def unpack(mid, zp):
    """Extract and convert to the layout select_winner reads: results/kaggle/<MID>/results/<variant>/
    {metrics_s<seed>.json, val_proba_s<seed>.npy, best_s<seed>/}. Accepts the per-run layout
    (<variant>_s<seed>/{metrics.json, val_proba.npy, val_preds.csv, best/}) and the older per-variant one."""
    with zipfile.ZipFile(zp) as z:
        bad = z.testzip()
        if bad is not None:
            raise SystemExit(f"corrupt member in {zp}: {bad}")
        tmp = ROOT / "build" / "tmp" / f"import_{mid}"
        shutil.rmtree(tmp, ignore_errors=True)
        z.extractall(tmp)  # zipfile strips absolute paths and '..'
    dest = sw.KAG / mid / "results"
    shutil.rmtree(dest, ignore_errors=True)
    dest.mkdir(parents=True)
    for rd in sorted({p.parent for p in tmp.rglob("metrics.json")}):  # per-run layout
        if not (rd / "val_proba.npy").exists():
            continue
        variant, seed = rd.name.rsplit("_s", 1)
        vd = dest / variant
        vd.mkdir(exist_ok=True)
        shutil.copy(rd / "metrics.json", vd / f"metrics_s{seed}.json")
        shutil.copy(rd / "val_proba.npy", vd / f"val_proba_s{seed}.npy")
        if (rd / "train_proba.npy").exists():  # v2 teacher soft labels
            shutil.copy(rd / "train_proba.npy", vd / f"train_proba_s{seed}.npy")
        if (rd / "val_preds.csv").exists():
            shutil.copy(rd / "val_preds.csv", vd / f"val_preds_s{seed}.csv")
        if (rd / "best").is_dir():
            shutil.copytree(rd / "best", vd / f"best_s{seed}")
    for vd in sorted({p.parent for p in tmp.rglob("val_proba_s*.npy")}):  # older per-variant layout
        shutil.copytree(vd, dest / vd.name, dirs_exist_ok=True)
    for f in tmp.rglob("*.json"):
        if f.name == "summary.json" or f.name.endswith("_stage1_metrics.json"):
            shutil.copy(f, dest / f.name)
    shutil.rmtree(tmp, ignore_errors=True)
    return dest


def cpu_busy():
    """True if a training process is running (latency measured then is pessimistic)."""
    if platform.system() == "Windows":
        cmd = ["powershell", "-NoProfile", "-Command",
               "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | ForEach-Object CommandLine"]
    else:
        cmd = ["ps", "-eo", "args"]
    return "train_transformer" in subprocess.run(cmd, capture_output=True, text=True).stdout


def load(ck):
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer
    model = AutoModelForSequenceClassification.from_pretrained(ck, dtype=torch.float32).eval()
    return model, AutoTokenizer.from_pretrained(ck)


def predict(model, tok, texts, bs=32):
    import torch
    out = []
    with torch.no_grad():
        for i in range(0, len(texts), bs):
            x = tok(texts[i:i + bs], truncation=True, max_length=128, padding=True, return_tensors="pt")
            out.append(torch.softmax(model(**x).logits.float(), -1).numpy())
    return np.concatenate(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True, choices=sorted(MODELS))
    ap.add_argument("--zip", required=True)
    ap.add_argument("--partial", action="store_true", help="a res_<MODEL>_partial.zip (also inferred from the name)")
    a = ap.parse_args()
    mid, problems = a.model, []
    partial = a.partial or "_partial" in Path(a.zip).name
    dest = unpack(mid, Path(a.zip).expanduser())

    summary = json.loads((dest / "summary.json").read_text()) if (dest / "summary.json").exists() else None
    if summary is None and not partial:
        problems.append("summary.json missing")
    exp = expected(mid, (summary or {}).get("seeds"))
    missing = [f"{v}_s{s}" for v, ss in exp.items() for s in ss if not (dest / v / f"val_proba_s{s}.npy").exists()]
    extra = sorted(p.name for p in dest.iterdir() if p.is_dir() and p.name not in exp)
    if missing:
        problems.append(f"missing runs: {missing}")
    if extra:
        problems.append(f"unexpected run folders: {extra}")

    va = pd.read_csv((ROOT / "data" / "processed_v2" if config(mid)["data_sub"] else sw.PROC) / "stage2_val.csv")
    checks, best_ck = [], {}
    for ck in sorted(dest.glob("*/best_s*")):
        v, seed = ck.parent.name, int(ck.name.split("_s")[-1])
        inp = "text_raw" if "text_raw" in v else "text_bn"
        try:
            model, tok = load(ck)
        except Exception as e:  # report every bad checkpoint, keep checking the rest
            problems.append(f"{v}/{ck.name} does not load: {type(e).__name__}: {e}")
            continue
        labels = json.loads((ck / "labels.json").read_text()) if (ck / "labels.json").exists() else LABELS
        if labels != LABELS:
            problems.append(f"{v}/{ck.name} label order differs")
        vv = va.dropna(subset=[inp])  # the rows the trainer evaluated
        p = predict(model, tok, list(vv[inp].astype(str)))
        np.save(dest / v / f"val_proba_local_s{seed}.npy", p)  # v2_report scores these, not Kaggle's copy
        m = metrics(list(vv.label), p, LABELS, lang=vv.lang, source=vv.source)
        mf = dest / v / f"metrics_s{seed}.json"
        kag = json.loads(mf.read_text())["best_val_macro_f1"] if mf.exists() else None
        diff = None if kag is None else round(m["macro_f1"] - kag, 4)
        flag = diff is None or abs(diff) > TOL
        checks.append({"run": f"{v}_s{seed}", "local_val_macro_f1": m["macro_f1"], "kaggle_val_macro_f1": kag,
                       "diff": diff, "flag": flag})
        if flag:
            problems.append(f"{v}_s{seed}: local {m['macro_f1']} vs Kaggle {kag} (>0.5 pt)")
        if v not in best_ck or m["macro_f1"] > best_ck[v][0]:
            best_ck[v] = (m["macro_f1"], ck, inp)
        del model

    busy = cpu_busy()
    latency = {}
    for v, (_, ck, inp) in best_ck.items():
        model, tok = load(ck)
        tl = Transliterator(cache_path=ROOT / "build" / "tmp" / f"lat_cache_{v}.jsonl")
        if tl.cache_path.exists():
            tl.cache_path.unlink()
        tl.cache = {}

        def one(t, model=model, tok=tok, inp=inp, tl=tl):
            raw = scrub(t)
            x = raw if inp == "text_raw" else normalize(tl([raw])[0] if script(raw) == "latin" else raw)
            return predict(model, tok, [x])
        lat = cpu_latency(one, list(va.text_raw))
        latency[v] = {"p50_ms": lat["p50_ms"], "p95_ms": lat["p95_ms"], "size_mb": dir_size_mb(ck),
                      "checkpoint": ck.name, "cpu_busy": busy}

    save_json({"model": mid, "partial": partial}, sw.KAG / mid / "import_report.json")  # read by transformer_runs
    rows = [r for r in sw.transformer_runs(va, only=(mid,)) if r["model"] == mid and r["where"] == "kaggle-gpu"]
    for r in rows:
        r.update({k: latency.get(r["id"], {}).get(k) for k in ("p50_ms", "p95_ms", "size_mb")})
    lb_p = sw.RESULTS / ("v2/leaderboard_v2.csv" if config(mid)["data_sub"] else "leaderboard.csv")  # v2 is scored on val_v2
    lb_p.parent.mkdir(parents=True, exist_ok=True)
    lb = pd.read_csv(lb_p) if lb_p.exists() else pd.DataFrame(columns=sw.COLS)
    lb = lb[~lb.id.isin([r["id"] for r in rows])]
    if rows:
        lb = pd.concat([lb, pd.DataFrame([sw.flat_row(r) for r in rows])[sw.COLS]], ignore_index=True)
    lb.sort_values("macro_f1", ascending=False).to_csv(lb_p, index=False)

    report = {"model": mid, "zip": Path(a.zip).name, "partial": partial, "summary": summary, "expected": exp, "checks": checks,
              "latency": latency, "problems": problems,
              "val": {r["id"]: {"macro_f1": r["macro_f1"], "ci95": r["macro_f1_ci95"], "seeds": r["seeds"],
                                "lowest_class": r["lowest_class"], "lowest_class_f1": r["lowest_class_f1"],
                                "by_lang": r["by_lang"]} for r in rows}}
    save_json(report, sw.KAG / mid / "import_report.json")
    for r in rows:
        print(f'{r["id"]}{" (partial)" if partial else ""}: val macro-F1 {r["macro_f1"]} {r["macro_f1_ci95"]} seeds {r["seeds"]} '
              f'p95 {r.get("p95_ms")} ms{" (CPU busy)" if busy else ""}')
    for c in checks:
        print("check", c["run"], "local", c["local_val_macro_f1"], "kaggle", c["kaggle_val_macro_f1"], "FLAG" if c["flag"] else "ok")
    print("PROBLEMS" if problems else "OK", *problems, sep="\n  ")
    sys.exit(0 if rows else 1)  # nothing usable imported -> non-zero


if __name__ == "__main__":
    main()
