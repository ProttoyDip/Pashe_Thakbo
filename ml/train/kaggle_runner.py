"""Drive Kaggle GPU training through the Kaggle CLI. Never prints keys.

python -m ml.train.kaggle_runner dataset          # create/version the private dataset <user>/pashe-thakbo-processed
python -m ml.train.kaggle_runner push M2          # save the notebook on Kaggle without running it, print OPEN <url>
python -m ml.train.kaggle_runner build M2         # write the notebook locally only
python -m ml.train.kaggle_runner wait M2          # poll every 2 min until done, then download metrics
python -m ml.train.kaggle_runner fetch M2 [regex] # download outputs matching regex into results/kaggle/M2
"""
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / "build"
KAGGLE_BIN = shutil.which("kaggle") or str(Path(sys.executable).parent / "kaggle")
DS_SLUG = "pashe-thakbo-processed"

# model id -> (hf name, inputs, run the Stage-2-only ablation?)
MODELS = {
    "M2": ("csebuetnlp/banglabert", ["text_bn"], True),
    "M3": ("csebuetnlp/banglishbert", ["text_bn", "text_raw"], False),
    "M4": ("FacebookAI/xlm-roberta-base", ["text_raw", "text_bn"], False),
}
SEEDS = [13, 42, 2026]


def k(*args, check=True):
    r = subprocess.run([KAGGLE_BIN, *args], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if check and r.returncode != 0:
        raise RuntimeError(f"kaggle {args[0]} {args[1]} failed: {(r.stderr or r.stdout)[-800:]}")
    return r.stdout


def username():
    out = k("config", "view")
    for line in out.splitlines():
        if "username" in line:
            return line.split(":", 1)[1].strip()
    raise RuntimeError("no Kaggle username")


def dataset():
    d = BUILD / "kaggle_data"
    shutil.rmtree(d, ignore_errors=True)
    (d / "ml" / "train").mkdir(parents=True)
    for f in ("__init__.py",):
        shutil.copy(ROOT / "ml" / f, d / "ml" / f)
    for f in (ROOT / "ml" / "train").glob("*.py"):
        shutil.copy(f, d / "ml" / "train" / f.name)
    (d / "data").mkdir()
    for f in (ROOT / "data" / "processed").glob("stage*.csv"):
        shutil.copy(f, d / "data" / f.name)
    user = username()
    (d / "dataset-metadata.json").write_text(json.dumps(
        {"title": "pashe-thakbo-processed", "id": f"{user}/{DS_SLUG}", "licenses": [{"name": "other"}]}))
    exists = subprocess.run([KAGGLE_BIN, "datasets", "status", f"{user}/{DS_SLUG}"], capture_output=True, text=True).returncode == 0
    if exists:
        print(k("datasets", "version", "-p", str(d), "-r", "zip", "-m", f"update {time.strftime('%Y-%m-%d %H:%M')}"))
    else:
        print(k("datasets", "create", "-p", str(d), "-r", "zip"))  # private by default


# Notebook cells. CFG is embedded with repr() so it is a Python literal (False/True/None), never JSON.
# PT_* environment variables exist only so the test can simulate a run off Kaggle.
SETUP = r'''import glob, json, os, shutil, subprocess, sys, time, zipfile
import numpy as np
import pandas as pd
import torch
CFG = __CFG__
MID = CFG["id"]
WORK = os.environ.get("PT_WORK", "/kaggle/working")
INPUT = os.environ.get("PT_INPUT", "/kaggle/input")
RUNS = os.environ.get("PT_RUNS", "/kaggle/tmp_runs")
if torch.cuda.is_available():
    GPU = torch.cuda.get_device_name(0)
elif os.environ.get("PT_ALLOW_CPU") == "1":
    GPU = "cpu (test)"
else:
    raise SystemExit("NO GPU: set Session options > Accelerator to GPU T4 x2, then Run All")
print("GPU", GPU, "torch", torch.__version__, flush=True)
hits = glob.glob(f"{INPUT}/**/ml/train/train_transformer.py", recursive=True)
assert hits, "dataset pashe-thakbo-processed is not attached (Add Input)"
SRC = os.path.dirname(os.path.dirname(os.path.dirname(hits[0])))
shutil.copytree(os.path.join(SRC, "ml"), os.path.join(WORK, "ml"), dirs_exist_ok=True)
DATA = os.path.join(SRC, "data")
RES = os.path.join(WORK, "results", MID)  # everything in here is zipped
S1 = os.path.join(WORK, "stage1")  # Stage-1 checkpoints, kept (not zipped) so a resumed session skips Stage 1
os.makedirs(RES, exist_ok=True)
T0 = time.time()
BUDGET_H = 2.5  # no new run starts after 2.5 h, so a session stays under 3 h
SIZE_LIMIT = 0.95e9  # keep each zip under 1 GB


def finished():
    out = []
    for d in sorted(os.listdir(RES)):
        mp = os.path.join(RES, d, "metrics.json")
        if d.endswith(".tmp") or not os.path.exists(mp):
            continue
        m = json.load(open(mp))
        out.append({"run": d, "variant": d.rsplit("_s", 1)[0], "seed": int(d.rsplit("_s", 1)[1]),
                    "input": m.get("input"), "stage1": m.get("stage1"), "val_macro_f1": m["best_val_macro_f1"],
                    "checkpoint": os.path.isdir(os.path.join(RES, d, "best"))})
    return out


print("resume: finished runs already saved:", [r["run"] for r in finished()] or "none", flush=True)
'''

TRAIN = r'''from transformers import AutoModelForSequenceClassification, AutoTokenizer


def run(args):
    t = time.time()
    r = subprocess.run([sys.executable, "-m", "ml.train.train_transformer", *args, "--data_dir", DATA], cwd=WORK)
    print("exit", r.returncode, "after", round((time.time() - t) / 60, 1), "min", flush=True)
    return r.returncode == 0


def du(p):
    return sum(os.path.getsize(os.path.join(a, f)) for a, _, fs in os.walk(p) for f in fs)


def prune():
    """Over the size limit: keep only the best seed's checkpoint per variant; metrics and predictions stay."""
    if du(RES) <= SIZE_LIMIT:
        return []
    by, pruned = {}, []
    for r in finished():
        by.setdefault(r["variant"], []).append(r)
    for rs in by.values():
        keep = max(rs, key=lambda r: r["val_macro_f1"])["run"]
        for r in rs:
            p = os.path.join(RES, r["run"], "best")
            if r["run"] != keep and os.path.isdir(p):
                shutil.rmtree(p)
                pruned.append(r["run"])
    return pruned


def make_zip(name):
    """Atomic: build tmp_<name>, then os.replace, so a complete zip always exists under <name>."""
    tmp, dst = os.path.join(WORK, "tmp_" + name), os.path.join(WORK, name)
    if os.path.exists(tmp):
        os.remove(tmp)
    try:
        ok = subprocess.run(["zip", "-rq", "-1", tmp, f"results/{MID}"], cwd=WORK).returncode == 0
    except FileNotFoundError:
        ok = False
    if not ok:
        if os.path.exists(tmp):
            os.remove(tmp)
        shutil.make_archive(tmp[:-4], "zip", WORK, f"results/{MID}")
    os.replace(tmp, dst)
    return os.path.getsize(dst) / 1e6


def save_run(vtag, seed, inp, od, init):
    """Right after a run: fp16 checkpoint, metrics.json, val_preds.csv, then a fresh partial zip."""
    rd = os.path.join(RES, f"{vtag}_s{seed}")
    tmp = rd + ".tmp"
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)
    m = json.load(open(os.path.join(od, "metrics.json")))
    m.update({"variant": vtag, "seed": seed, "input": inp, "stage1": bool(init), "hf": CFG["hf"]})
    labels = json.load(open(os.path.join(od, "best", "labels.json")))
    proba = np.load(os.path.join(od, "val_proba.npy"))
    va = pd.read_csv(os.path.join(DATA, "stage2_val.csv")).dropna(subset=[inp])
    preds = pd.DataFrame(proba, columns=[f"p_{l}" for l in labels])
    preds.insert(0, "pred", [labels[i] for i in proba.argmax(1)])
    preds.insert(0, "label", va.label.values)
    preds.insert(0, "row", va.index.values)
    preds.to_csv(os.path.join(tmp, "val_preds.csv"), index=False)
    np.save(os.path.join(tmp, "val_proba.npy"), proba)
    ck = os.path.join(tmp, "best")  # only what is needed to reload and evaluate: fp16 weights, config, tokenizer, labels
    AutoModelForSequenceClassification.from_pretrained(os.path.join(od, "best")).half().save_pretrained(ck, safe_serialization=True)
    AutoTokenizer.from_pretrained(os.path.join(od, "best")).save_pretrained(ck)
    shutil.copy(os.path.join(od, "best", "labels.json"), os.path.join(ck, "labels.json"))
    json.dump(m, open(os.path.join(tmp, "metrics.json"), "w"), indent=2)
    shutil.rmtree(rd, ignore_errors=True)
    os.replace(tmp, rd)
    shutil.rmtree(od, ignore_errors=True)
    prune()
    mb = make_zip(f"res_{MID}_partial.zip")
    print(f"SAVED {vtag} s{seed} val_macro_f1={m['best_val_macro_f1']} zip={mb:.0f}", flush=True)


done = {r["run"] for r in finished()}
skipped = []
for inp in CFG["inputs"]:
    tag = f"{MID}_{inp}"
    s1 = os.path.join(S1, tag)
    need_s1 = any(f"{tag}_s{s}" not in done for s in CFG["seeds"])
    ok1 = os.path.exists(os.path.join(s1, "best", "config.json"))
    if need_s1 and not ok1:
        ok1 = run(["--model", CFG["hf"], "--stage", "1", "--seed", "42", "--input", inp, "--out_dir", s1])
    if ok1:
        shutil.copy(os.path.join(s1, "metrics.json"), os.path.join(RES, f"{tag}_stage1_metrics.json"))
    variants = [(tag, os.path.join(s1, "best"))] if (ok1 or not need_s1) else []
    if not variants:
        skipped.append(f"{tag}_stage1")
    if CFG["ablation"] or not variants:
        variants.append((tag + "_s2only", None))
    for vtag, init in variants:
        for seed in CFG["seeds"]:
            name = f"{vtag}_s{seed}"
            if name in done:
                print("skip, already saved:", name, flush=True)
                continue
            if (time.time() - T0) / 3600 > BUDGET_H:
                skipped.append(name)
                continue
            od = os.path.join(RUNS, name)
            args = ["--model", CFG["hf"], "--stage", "2", "--seed", str(seed), "--input", inp, "--out_dir", od]
            if init:
                args += ["--init_from", init]
            if run(args):
                save_run(vtag, seed, inp, od, init)
            else:
                skipped.append(name)
print("training finished; skipped:", skipped or "none", flush=True)
'''

FINAL = r'''runs = finished()
summary = {"model": MID, "hf": CFG["hf"], "gpu": GPU, "seeds": CFG["seeds"], "inputs": CFG["inputs"],
           "ablation": CFG["ablation"], "runs": runs, "skipped": skipped,
           "minutes_this_session": round((time.time() - T0) / 60, 1)}
json.dump(summary, open(os.path.join(RES, "summary.json"), "w"), indent=2)
print(json.dumps({r["run"]: r["val_macro_f1"] for r in runs}, indent=1))
mb = make_zip(f"res_{MID}.zip")
with zipfile.ZipFile(os.path.join(WORK, f"res_{MID}.zip")) as z:
    bad = z.testzip()
assert bad is None, f"corrupt member in res_{MID}.zip: {bad}"
print(f"DONE {MID} {mb:.0f}")
'''

CELLS = (SETUP, TRAIN, FINAL)
EST_MIN = {"M2": 30, "M3": 40, "M4": 75}  # estimates on one T4, not measurements


def url(mid, user="prottoysahadip08"):
    return f"https://www.kaggle.com/code/{user}/pashe-thakbo-train-{mid.lower()}"


def build(mid, user, seeds=None):
    """Write build/kaggle_kernel/<MID>/{train_kernel.ipynb, kernel-metadata.json}; no network."""
    hf, inputs, ablation = MODELS[mid]
    d = BUILD / "kaggle_kernel" / mid
    shutil.rmtree(d, ignore_errors=True)
    d.mkdir(parents=True)
    cfg = {"id": mid, "hf": hf, "inputs": inputs, "ablation": ablation, "seeds": seeds or SEEDS}
    cells = [c.replace("__CFG__", repr(cfg)) for c in CELLS]
    nb = {"cells": [{"cell_type": "code", "execution_count": None, "metadata": {}, "outputs": [],
                     "source": c.splitlines(keepends=True)} for c in cells],
          "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
                       "language_info": {"name": "python"}},
          "nbformat": 4, "nbformat_minor": 4}
    (d / "train_kernel.ipynb").write_text(json.dumps(nb, indent=1), encoding="utf-8")
    slug = f"pashe-thakbo-train-{mid.lower()}"
    # The push API has no persistence field: "Persistence: Files only" must be set in the editor (Session options).
    (d / "kernel-metadata.json").write_text(json.dumps({
        "id": f"{user}/{slug}", "title": slug, "code_file": "train_kernel.ipynb", "language": "python",
        "kernel_type": "notebook", "is_private": True, "enable_gpu": True, "enable_internet": True,
        "machine_shape": "NvidiaTeslaT4",
        "dataset_sources": [f"{user}/{DS_SLUG}"], "competition_sources": [], "kernel_sources": []}))
    return d


def push(mid, seeds=None):
    """Save the notebook on Kaggle without running it (Quick Save, --no-run): no batch GPU session is used.
    It is then run interactively from the editor (Run All)."""
    user = username()
    d = build(mid, user, seeds)
    print(k("kernels", "push", "-p", str(d), "--accelerator", "NvidiaTeslaT4", "--no-run").strip())
    print(f"OPEN {url(mid, user)}  (est. {EST_MIN[mid]} min on T4)")
    return url(mid, user)


def status(mid):
    return k("kernels", "status", f"{username()}/pashe-thakbo-train-{mid.lower()}", check=False).strip()


def fetch(mid, pattern=r".*\.(json|npy|log)$"):
    out = ROOT / "results" / "kaggle" / mid
    out.mkdir(parents=True, exist_ok=True)
    k("kernels", "output", f"{username()}/pashe-thakbo-train-{mid.lower()}", "-p", str(out), "--file-pattern", pattern, "-o")
    return out


def wait(mid, every=120, max_hours=12.5):
    t0 = time.time()
    while time.time() - t0 < max_hours * 3600:
        s = status(mid)
        print(time.strftime("%H:%M"), mid, s[-120:], flush=True)
        low = s.lower()
        if "complete" in low or "error" in low or "cancel" in low:
            fetch(mid)
            return s
        time.sleep(every)
    return "timeout"


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "dataset":
        dataset()
    elif cmd == "push":
        push(sys.argv[2])
    elif cmd == "build":
        print(build(sys.argv[2], "prottoysahadip08"))
    elif cmd == "status":
        print(status(sys.argv[2]))
    elif cmd == "wait":
        print(wait(sys.argv[2]))
    elif cmd == "fetch":
        print(fetch(sys.argv[2], *(sys.argv[3:4] or [])))
