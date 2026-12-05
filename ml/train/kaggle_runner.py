"""Drive Kaggle GPU training through the Kaggle CLI. Never prints keys.

python -m ml.train.kaggle_runner dataset          # create/version the private dataset <user>/pashe-thakbo-processed
python -m ml.train.kaggle_runner push M2          # push the kernel for one model (M2, M3, M4)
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


KERNEL = r'''
import glob, json, os, shutil, subprocess, sys, time
import torch
assert torch.cuda.is_available(), "NO GPU: enable a GPU accelerator for this kernel"
print("GPU", torch.cuda.get_device_name(0), "torch", torch.__version__, flush=True)
hits = glob.glob("/kaggle/input/**/ml/train/train_transformer.py", recursive=True)
assert hits, "dataset not mounted"
SRC = os.path.dirname(os.path.dirname(os.path.dirname(hits[0])))
WORK = "/kaggle/working"
shutil.copytree(os.path.join(SRC, "ml"), os.path.join(WORK, "ml"), dirs_exist_ok=True)
DATA = os.path.join(SRC, "data")
RES = os.path.join(WORK, "results")
RUNS = "/kaggle/tmp_runs"
os.makedirs(RES, exist_ok=True)
CFG = __CFG__

def run(args):
    t = time.time()
    r = subprocess.run([sys.executable, "-m", "ml.train.train_transformer", *args, "--data_dir", DATA], cwd=WORK)
    print("exit", r.returncode, "after", round((time.time() - t) / 60, 1), "min", flush=True)
    return r.returncode == 0

summary = {"gpu": torch.cuda.get_device_name(0), "runs": []}
for inp in CFG["inputs"]:
    tag = f'{CFG["id"]}_{inp}'
    s1 = f"{RUNS}/{tag}_stage1"
    ok1 = run(["--model", CFG["hf"], "--stage", "1", "--seed", "42", "--input", inp, "--out_dir", s1])
    variants = [(tag, s1 + "/best" if ok1 else None)]
    if CFG["ablation"]:
        variants.append((tag + "_s2only", None))
    for vtag, init in variants:
        best = None
        for seed in CFG["seeds"]:
            od = f"{RUNS}/{vtag}_s{seed}"
            args = ["--model", CFG["hf"], "--stage", "2", "--seed", str(seed), "--input", inp, "--out_dir", od]
            if init:
                args += ["--init_from", init]
            if not run(args):
                continue
            m = json.load(open(f"{od}/metrics.json"))
            os.makedirs(f"{RES}/{vtag}", exist_ok=True)
            shutil.copy(f"{od}/metrics.json", f"{RES}/{vtag}/metrics_s{seed}.json")
            shutil.copy(f"{od}/val_proba.npy", f"{RES}/{vtag}/val_proba_s{seed}.npy")
            summary["runs"].append({"variant": vtag, "seed": seed, "val_macro_f1": m["best_val_macro_f1"], "stage1": bool(init)})
            if best is None or m["best_val_macro_f1"] > best[0]:
                best = (m["best_val_macro_f1"], seed, od)
        if best:  # keep only the best checkpoint per variant
            shutil.copytree(best[2] + "/best", f"{RES}/{vtag}/best_s{best[1]}", dirs_exist_ok=True)
        json.dump(summary, open(f"{RES}/summary.json", "w"), indent=2)
    if ok1:
        json.dump(json.load(open(s1 + "/metrics.json")), open(f"{RES}/{tag}_stage1_metrics.json", "w"), indent=2)
print(json.dumps(summary, indent=1))
'''


def push(mid, seeds=None):
    hf, inputs, ablation = MODELS[mid]
    user = username()
    d = BUILD / "kaggle_kernel" / mid
    shutil.rmtree(d, ignore_errors=True)
    d.mkdir(parents=True)
    cfg = {"id": mid, "hf": hf, "inputs": inputs, "ablation": ablation, "seeds": seeds or SEEDS}
    (d / "train_kernel.py").write_text(KERNEL.replace("__CFG__", json.dumps(cfg)), encoding="utf-8")
    slug = f"pashe-thakbo-train-{mid.lower()}"
    (d / "kernel-metadata.json").write_text(json.dumps({
        "id": f"{user}/{slug}", "title": slug, "code_file": "train_kernel.py", "language": "python",
        "kernel_type": "script", "is_private": True, "enable_gpu": True, "enable_internet": True,
        "dataset_sources": [f"{user}/{DS_SLUG}"], "competition_sources": [], "kernel_sources": []}))
    print(k("kernels", "push", "-p", str(d), "--accelerator", os.environ.get("KAGGLE_ACCEL", "NvidiaTeslaT4")))
    return f"{user}/{slug}"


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
        print(push(sys.argv[2]))
    elif cmd == "status":
        print(status(sys.argv[2]))
    elif cmd == "wait":
        print(wait(sys.argv[2]))
    elif cmd == "fetch":
        print(fetch(sys.argv[2], *(sys.argv[3:4] or [])))
