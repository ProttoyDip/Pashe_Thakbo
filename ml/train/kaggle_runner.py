"""Drive Kaggle GPU training through the Kaggle CLI. Never prints keys.

python -m ml.train.kaggle_runner dataset          # create/version the private dataset <user>/pashe-thakbo-processed
python -m ml.train.kaggle_runner push M2          # create/update the notebook, print its URL (run it interactively)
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
SETUP = r'''import glob, json, os, shutil, subprocess, sys, time
import torch
CFG = __CFG__
MID = CFG["id"]
if not torch.cuda.is_available():
    raise SystemExit("NO GPU: set Session options > Accelerator to GPU T4 x2, then Run All")
print("GPU", torch.cuda.get_device_name(0), "torch", torch.__version__, flush=True)
hits = glob.glob("/kaggle/input/**/ml/train/train_transformer.py", recursive=True)
assert hits, "dataset pashe-thakbo-processed is not attached (Add Input)"
SRC = os.path.dirname(os.path.dirname(os.path.dirname(hits[0])))
WORK = "/kaggle/working"
shutil.copytree(os.path.join(SRC, "ml"), os.path.join(WORK, "ml"), dirs_exist_ok=True)
DATA = os.path.join(SRC, "data")
RES = os.path.join(WORK, "results", MID)
RUNS = "/kaggle/tmp_runs"
os.makedirs(RES, exist_ok=True)
T0 = time.time()
BUDGET_H = 2.5  # no new run starts after 2.5 h, so the notebook stays under 3 h
'''

TRAIN = r'''def run(args):
    t = time.time()
    r = subprocess.run([sys.executable, "-m", "ml.train.train_transformer", *args, "--data_dir", DATA], cwd=WORK)
    print("exit", r.returncode, "after", round((time.time() - t) / 60, 1), "min", flush=True)
    return r.returncode == 0


summary = {"model": MID, "hf": CFG["hf"], "gpu": torch.cuda.get_device_name(0), "seeds": CFG["seeds"],
           "inputs": CFG["inputs"], "runs": [], "skipped": []}
for inp in CFG["inputs"]:
    tag = f"{MID}_{inp}"
    s1 = f"{RUNS}/{tag}_stage1"
    ok1 = run(["--model", CFG["hf"], "--stage", "1", "--seed", "42", "--input", inp, "--out_dir", s1])
    if ok1:
        shutil.copy(s1 + "/metrics.json", f"{RES}/{tag}_stage1_metrics.json")
        variants = [(tag, s1 + "/best")]
    else:
        summary["skipped"].append(f"{tag}_stage1")
        variants = []
    if CFG["ablation"] or not ok1:
        variants.append((tag + "_s2only", None))
    for vtag, init in variants:
        for seed in CFG["seeds"]:
            if (time.time() - T0) / 3600 > BUDGET_H:
                summary["skipped"].append(f"{vtag}_s{seed}")
                continue
            od = f"{RUNS}/{vtag}_s{seed}"
            args = ["--model", CFG["hf"], "--stage", "2", "--seed", str(seed), "--input", inp, "--out_dir", od]
            if init:
                args += ["--init_from", init]
            if not run(args):
                summary["skipped"].append(f"{vtag}_s{seed}")
                continue
            m = json.load(open(f"{od}/metrics.json"))
            vd = f"{RES}/{vtag}"
            os.makedirs(vd, exist_ok=True)
            shutil.copy(f"{od}/metrics.json", f"{vd}/metrics_s{seed}.json")
            shutil.copy(f"{od}/val_proba.npy", f"{vd}/val_proba_s{seed}.npy")
            shutil.copytree(f"{od}/best", f"{vd}/best_s{seed}", dirs_exist_ok=True)  # best epoch of this seed
            shutil.rmtree(od, ignore_errors=True)
            summary["runs"].append({"variant": vtag, "seed": seed, "input": inp,
                                    "val_macro_f1": m["best_val_macro_f1"], "stage1": bool(init)})
            json.dump(summary, open(f"{RES}/summary.json", "w"), indent=2)
print(json.dumps(summary, indent=1))
'''

FINAL = r'''from transformers import AutoModelForSequenceClassification
for ck in sorted(glob.glob(f"{RES}/*/best_s*")):  # fp16 halves the zip; the importer loads them as float32
    AutoModelForSequenceClassification.from_pretrained(ck).half().save_pretrained(ck, safe_serialization=True)


def du(p):
    return sum(os.path.getsize(os.path.join(a, f)) for a, _, fs in os.walk(p) for f in fs)


summary["pruned"] = []
if du(RES) > 1.8e9:  # keep the zip under 2 GB: then keep only the best seed's checkpoint per variant
    by = {}
    for r in summary["runs"]:
        by.setdefault(r["variant"], []).append(r)
    for v, rs in by.items():
        keep = max(rs, key=lambda r: r["val_macro_f1"])["seed"]
        for r in rs:
            p = f"{RES}/{v}/best_s{r['seed']}"
            if r["seed"] != keep and os.path.isdir(p):
                shutil.rmtree(p)
                summary["pruned"].append(f"{v}/best_s{r['seed']}")
summary["minutes"] = round((time.time() - T0) / 60, 1)
json.dump(summary, open(f"{RES}/summary.json", "w"), indent=2)
# same as `!cd /kaggle/working && zip -rq res_<MODEL>.zip results/<MODEL>`, written as Python so the cell compiles
if subprocess.run(f"cd /kaggle/working && zip -rq res_{MID}.zip results/{MID}", shell=True).returncode != 0:
    shutil.make_archive(f"/kaggle/working/res_{MID}", "zip", "/kaggle/working", f"results/{MID}")
size_mb = os.path.getsize(f"/kaggle/working/res_{MID}.zip") / 1e6
print(f"DONE {MID} {size_mb:.0f}")
'''

CELLS = (SETUP, TRAIN, FINAL)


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
    (d / "kernel-metadata.json").write_text(json.dumps({
        "id": f"{user}/{slug}", "title": slug, "code_file": "train_kernel.ipynb", "language": "python",
        "kernel_type": "notebook", "is_private": True, "enable_gpu": True, "enable_internet": True,
        "dataset_sources": [f"{user}/{DS_SLUG}"], "competition_sources": [], "kernel_sources": []}))
    return d


def push(mid, seeds=None):
    """Create/update the notebook on Kaggle so it can be opened and run interactively (Run All).
    The push also queues a batch run; we do not rely on it. If the batch GPU session limit blocks the push,
    push without GPU: the batch run then stops at the GPU check, and the accelerator is chosen in the editor."""
    user = username()
    d = build(mid, user, seeds)
    r = subprocess.run([KAGGLE_BIN, "kernels", "push", "-p", str(d), "--accelerator", os.environ.get("KAGGLE_ACCEL", "NvidiaTeslaT4")],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    out = (r.stdout or "") + (r.stderr or "")
    if "session count" in out or "error" in out.lower():
        print("GPU push refused:", out.strip()[-200:], "-> pushing the draft without GPU")
        meta = json.loads((d / "kernel-metadata.json").read_text())
        meta["enable_gpu"] = False
        (d / "kernel-metadata.json").write_text(json.dumps(meta))
        print(k("kernels", "push", "-p", str(d)).strip())
        print("In the editor: Session options > Accelerator = GPU T4 x2, Internet = On, then Run All")
    else:
        print(out.strip())
    print(url(mid, user))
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
