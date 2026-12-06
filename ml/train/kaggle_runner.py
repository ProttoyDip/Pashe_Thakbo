"""Drive Kaggle GPU training through the Kaggle CLI. Never prints keys.

python -m ml.train.kaggle_runner dataset          # create/version the private dataset <user>/pashe-thakbo-processed
python -m ml.train.kaggle_runner push M2          # save the notebook on Kaggle without running it, print OPEN <url>
python -m ml.train.kaggle_runner push V2A --run   # save and start a batch run on Kaggle (no editor click needed)
python -m ml.train.kaggle_runner build M2         # write the notebook locally only
python -m ml.train.kaggle_runner wait M2          # poll every 2 min until done, then download metrics
python -m ml.train.kaggle_runner fetch M2 [regex] # download outputs matching regex into results/kaggle/M2
python -m ml.train.kaggle_runner schedule [HH:MM] # V2A -> V2B -> V2D order with estimated Dhaka finish times
"""
import datetime as dt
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
    # v2 candidates (docs/ml/PREREG_v2.md §3): Stage 1 + Stage 2 on data/v2, text_raw only
    "V2A": ("FacebookAI/xlm-roberta-base", ["text_raw"], False),
    "V2B": ("FacebookAI/xlm-roberta-large", ["text_raw"], False),
    "V2D": ("FacebookAI/xlm-roberta-base", ["text_raw"], False),
}
SEEDS = [13, 42, 2026]
# Trimmed plans (DECISIONS 33): text_bn cannot win (translit CER 0.759, every text_bn variant p95 > 400 ms),
# so each model keeps one text_bn run as evidence. M2 (Bangla-script only) keeps its Stage-1 ablation pair.
B_ARGS = ["--batch", "8", "--grad_accum", "2", "--lr", "1e-5", "--llrd", "0.9", "--warmup", "0.1", "--label_smoothing", "0.1"]
PLAN = {"M2": {"seeds_by_input": {"text_bn": [42]}},
        "M4": {"seeds_by_input": {"text_bn": [42]}, "s2only_inputs": ["text_bn"]},
        # size_limit keeps every seed's fp16 checkpoint: int8 entries need the mean over seeds, ensemble C its members
        "V2A": {"data_sub": "v2", "s2_args": ["--save_train_proba"], "size_limit": 2.0e9},
        "V2B": {"data_sub": "v2", "s1_args": B_ARGS, "s2_args": B_ARGS + ["--save_train_proba"], "budget_h": 5.0, "size_limit": 3.6e9},
        # __DATA__ is replaced in the notebook by the v2 data folder; the teacher file is added to the dataset after A/B/C exist
        "V2D": {"data_sub": "v2", "s2_args": ["--soft_labels", "__DATA__/teacher_train_proba.npy"], "size_limit": 2.0e9}}


def config(mid, seeds=None):
    hf, inputs, ablation = MODELS[mid]
    p = PLAN.get(mid, {})
    return {"id": mid, "hf": hf, "inputs": inputs, "ablation": ablation, "seeds": seeds or SEEDS,
            "seeds_by_input": p.get("seeds_by_input", {}), "s2only_inputs": p.get("s2only_inputs", []),
            "data_sub": p.get("data_sub", ""), "s1_args": p.get("s1_args", []), "s2_args": p.get("s2_args", []),
            "budget_h": p.get("budget_h", 2.5), "size_limit": p.get("size_limit", 0.95e9)}


def planned_runs(mid, seeds=None):
    """Run names (<variant>_s<seed>) the notebook trains; mirrors the loop in the TRAIN cell."""
    c, out = config(mid, seeds), []
    for inp in c["inputs"]:
        tag = f"{mid}_{inp}"
        vs = [tag + "_s2only"] if inp in c["s2only_inputs"] else [tag] + ([tag + "_s2only"] if c["ablation"] else [])
        out += [f"{v}_s{s}" for v in vs for s in c["seeds_by_input"].get(inp, c["seeds"])]
    return out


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
        if "test_v2" not in f.name:  # test_v2 is sealed (PREREG_v2 §2): it never leaves this machine before the final test
            shutil.copy(f, d / "data" / f.name)
    v2 = ROOT / "data" / "processed_v2"
    if v2.exists():
        (d / "data" / "v2").mkdir()
        for f in [*v2.glob("stage2_*.csv"), *v2.glob("teacher_train_proba.npy")]:
            shutil.copy(f, d / "data" / "v2" / f.name)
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
SETUP = r'''import glob, json, os, queue, shutil, subprocess, sys, threading, time, zipfile
os.environ["HF_HUB_DOWNLOAD_TIMEOUT"] = "60"
os.environ["TOKENIZERS_PARALLELISM"] = "false"
os.environ["HF_HUB_DISABLE_PROGRESS_BARS"] = "1"
os.environ["TQDM_DISABLE"] = "1"  # no \r progress bars in the watched output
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
DATA2 = os.path.join(DATA, CFG["data_sub"]) if CFG.get("data_sub") else DATA  # Stage-2 data (v2 splits), Stage 1 stays in DATA
RES = os.path.join(WORK, "results", MID)  # everything in here is zipped
S1 = os.path.join(WORK, "stage1")  # Stage-1 checkpoints, kept (not zipped) so a resumed session skips Stage 1
os.makedirs(RES, exist_ok=True)
T0 = time.time()
BUDGET_H = CFG.get("budget_h", 2.5)  # no new run starts after this, so a session ends in time
SIZE_LIMIT = CFG.get("size_limit", 0.95e9)  # zip size cap (one XLM-R large fp16 checkpoint is ~1.1 GB)
STALL_S = float(os.environ.get("PT_STALL_S", "900"))  # watchdog: kill a run silent for 15 min

HF_TOKEN = None
try:  # Kaggle Secret "HF_TOKEN" (Add-ons > Secrets); runs anonymously if it is missing
    from kaggle_secrets import UserSecretsClient
    HF_TOKEN = UserSecretsClient().get_secret("HF_TOKEN") or None
except Exception:
    HF_TOKEN = None
if HF_TOKEN:
    try:
        from huggingface_hub import login
        login(token=HF_TOKEN, add_to_git_credential=False)
    except Exception as e:
        print("HF login failed:", type(e).__name__, flush=True)
        HF_TOKEN = None
print("HF auth:", "yes" if HF_TOKEN else "no", flush=True)


def predownload(repo, tries=3):
    from huggingface_hub import HfApi, snapshot_download
    for i in range(tries):
        try:
            files = HfApi().list_repo_files(repo, token=HF_TOKEN)
            weights = ["model.safetensors"] if "model.safetensors" in files else ["pytorch_model.bin"]
            allow = [f for f in files if f.endswith((".json", ".txt", ".model"))] + weights
            return snapshot_download(repo, allow_patterns=allow, token=HF_TOKEN)
        except Exception as e:
            print(f"download {repo}: attempt {i + 1}/{tries} failed ({type(e).__name__})", flush=True)
            time.sleep(15 * 2 ** i)
    raise SystemExit(f"could not download {repo} after {tries} attempts")


CHILD_ENV = {**os.environ, "PYTHONUNBUFFERED": "1", "TOKENIZERS_PARALLELISM": "false"}
if os.environ.get("PT_SKIP_DOWNLOAD") != "1":
    predownload(CFG["hf"])
    probe = ("from transformers import AutoModelForSequenceClassification as M, AutoTokenizer as T; "
             f"T.from_pretrained({CFG['hf']!r}); M.from_pretrained({CFG['hf']!r}, num_labels=9)")
    offline = {**CHILD_ENV, "HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1"}
    if subprocess.run([sys.executable, "-c", probe], env=offline, capture_output=True).returncode == 0:
        CHILD_ENV = offline
        print("model cached: training subprocesses run offline", flush=True)
    else:
        print("offline load check failed: training subprocesses keep (authenticated) HF access", flush=True)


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
'''

TRAIN = r'''from transformers import AutoModelForSequenceClassification, AutoTokenizer


stalled = []


def run(args, label, data=DATA):
    """Run one training subprocess under a watchdog: no output for STALL_S seconds -> kill, log STALLED."""
    t = time.time()
    p = subprocess.Popen([sys.executable, "-u", "-m", "ml.train.train_transformer", *args, "--data_dir", data],
                         cwd=WORK, env=CHILD_ENV, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                         text=True, encoding="utf-8", errors="replace", bufsize=1)
    q = queue.Queue()

    def pump():
        for ln in p.stdout:
            q.put(ln)
        q.put(None)
    threading.Thread(target=pump, daemon=True).start()
    last = time.time()
    while True:
        try:
            ln = q.get(timeout=1)
        except queue.Empty:
            if time.time() - last > STALL_S:
                p.kill()
                p.wait()
                print(f"STALLED {label}", flush=True)
                stalled.append(label)
                make_zip(f"res_{MID}_partial.zip")
                return False
            continue
        if ln is None:
            break
        last = time.time()
        if ln.startswith("HB "):
            ln = f"HB {label} " + ln[3:]  # HB <variant> s<seed> step=.. loss=.. gpu_mem=..
        print(ln, end="", flush=True)
    rc = p.wait()
    print("exit", rc, "after", round((time.time() - t) / 60, 1), "min", flush=True)
    return rc == 0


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
    va = pd.read_csv(os.path.join(DATA2, "stage2_val.csv")).dropna(subset=[inp])
    preds = pd.DataFrame(proba, columns=[f"p_{l}" for l in labels])
    preds.insert(0, "pred", [labels[i] for i in proba.argmax(1)])
    preds.insert(0, "label", va.label.values)
    preds.insert(0, "row", va.index.values)
    preds.to_csv(os.path.join(tmp, "val_preds.csv"), index=False)
    np.save(os.path.join(tmp, "val_proba.npy"), proba)
    if os.path.exists(os.path.join(od, "train_proba.npy")):  # teacher soft labels for distillation (candidate D)
        shutil.copy(os.path.join(od, "train_proba.npy"), os.path.join(tmp, "train_proba.npy"))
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
skipped, errors = [], []


def failed(name, e):
    """Any error inside a run is logged and skipped: this cell must never stop Run All before the final cell."""
    msg = f"{name}: {type(e).__name__}: {e}"[:500]
    print("ERROR", msg, flush=True)
    errors.append(msg)
    skipped.append(name)


for inp in CFG["inputs"]:
    tag = f"{MID}_{inp}"
    seeds = CFG["seeds_by_input"].get(inp, CFG["seeds"])
    if inp in CFG["s2only_inputs"]:  # trimmed plan: one Stage-2-only evidence run, no Stage 1
        variants = [(tag + "_s2only", None)]
    else:
        s1 = os.path.join(S1, tag)
        need_s1 = any(f"{tag}_s{s}" not in done for s in seeds)
        try:
            ok1 = os.path.exists(os.path.join(s1, "best", "config.json"))
            if need_s1 and not ok1:
                ok1 = run(["--model", CFG["hf"], "--stage", "1", "--seed", "42", "--input", inp, "--out_dir", s1, *CFG.get("s1_args", [])],
                          f"{tag}_stage1 s42")
            if ok1:
                shutil.copy(os.path.join(s1, "metrics.json"), os.path.join(RES, f"{tag}_stage1_metrics.json"))
        except Exception as e:
            failed(f"{tag}_stage1", e)
            ok1 = False
        variants = [(tag, os.path.join(s1, "best"))] if (ok1 or not need_s1) else []
        if not variants and f"{tag}_stage1" not in skipped:
            skipped.append(f"{tag}_stage1")
        if CFG["ablation"] or not variants:
            variants.append((tag + "_s2only", None))
    for vtag, init in variants:
        for seed in seeds:
            name = f"{vtag}_s{seed}"
            if name in done:
                print("skip, already saved:", name, flush=True)
                continue
            if (time.time() - T0) / 3600 > BUDGET_H:
                skipped.append(name)
                continue
            od = os.path.join(RUNS, name)
            args = ["--model", CFG["hf"], "--stage", "2", "--seed", str(seed), "--input", inp, "--out_dir", od,
                    *[a.replace("__DATA__", DATA2) for a in CFG.get("s2_args", [])]]
            if init:
                args += ["--init_from", init]
            try:
                if run(args, f"{vtag} s{seed}", DATA2):
                    save_run(vtag, seed, inp, od, init)
                else:
                    skipped.append(name)
            except Exception as e:
                failed(name, e)
print("training finished; skipped:", skipped or "none", "| stalled:", stalled or "none",
      "| errors:", len(errors), flush=True)
'''

FINAL = r'''skipped = globals().get("skipped", [])  # this cell works even if the training cell never ran
stalled = globals().get("stalled", [])
errors = globals().get("errors", ["training cell did not finish"])
runs = finished()
summary = {"model": MID, "hf": CFG["hf"], "gpu": GPU, "seeds": CFG["seeds"], "inputs": CFG["inputs"],
           "ablation": CFG["ablation"], "runs": runs, "skipped": skipped, "stalled": stalled, "errors": errors,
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
EST_MIN = {"M2": 20, "M3": 40, "M4": 35}  # estimates on one T4 (M3 Stage 1 measured ~15 min/input), not measurements
# v2 per-run T4 estimates in minutes, scaled from v1 timings (docs/ml/PROGRESS.md); not measurements
EST_RUN_MIN = {"V2A": {"stage1": 24, "seed": 4.5, "overhead": 10},
               "V2B": {"stage1": 110, "seed": 20, "overhead": 15},
               "V2D": {"stage1": 24, "seed": 5, "overhead": 10}}
EST_MIN.update({m: e["stage1"] + len(SEEDS) * e["seed"] + e["overhead"] for m, e in EST_RUN_MIN.items()})
HANDOVER_MIN = {"V2B": 15, "V2D": 30}  # before each: download, import, push; V2D also puts the teacher proba in the dataset
DHAKA = dt.timezone(dt.timedelta(hours=6), "Dhaka")  # Bangladesh: UTC+6, no daylight saving


def schedule(start=None, order=("V2A", "V2B", "V2D")):
    """Print each notebook's estimated start, per-seed partial-zip times and DONE time (Dhaka); return (mid, start, done)."""
    t, rows = start or dt.datetime.now(DHAKA), []
    for mid in order:
        e, t0 = EST_RUN_MIN[mid], t + dt.timedelta(minutes=HANDOVER_MIN.get(mid, 0) if rows else 0)
        print(f"{mid} start ~{t0:%a %H:%M} Dhaka | {EST_MIN[mid] / 60:.1f} GPU-h (estimate; Stage 1 ~{e['stage1']} min once, "
              f"~{e['seed']} min per seed, ~{e['overhead']} min download/zip)")
        t = t0 + dt.timedelta(minutes=e["stage1"])
        for s in SEEDS:
            t += dt.timedelta(minutes=e["seed"])
            print(f"  s{s} saved + partial zip ~{t:%H:%M}", flush=True)
        t += dt.timedelta(minutes=e["overhead"])
        print(f"  DONE ~{t:%a %H:%M} Dhaka", flush=True)
        rows.append((mid, t0, t))
    return rows


def url(mid, user="prottoysahadip08"):
    return f"https://www.kaggle.com/code/{user}/pashe-thakbo-train-{mid.lower()}"


def build(mid, user, seeds=None):
    """Write build/kaggle_kernel/<MID>/{train_kernel.ipynb, kernel-metadata.json}; no network."""
    d = BUILD / "kaggle_kernel" / mid
    shutil.rmtree(d, ignore_errors=True)
    d.mkdir(parents=True)
    cfg = config(mid, seeds)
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


def push(mid, seeds=None, batch=False):
    """Save the notebook on Kaggle without running it (Quick Save, --no-run): no batch GPU session is used.
    It is then run interactively from the editor (Run All). batch=True starts a batch run instead (unattended)."""
    user = username()
    d = build(mid, user, seeds)
    print(k("kernels", "push", "-p", str(d), "--accelerator", "NvidiaTeslaT4", *([] if batch else ["--no-run"])).strip())
    left = remaining(mid, seeds)
    print(f"OPEN {url(mid, user)} | remaining runs: {', '.join(left) or 'none'} | est. {EST_MIN[mid]:.0f} min on T4 (estimate)")
    if mid in EST_RUN_MIN:
        schedule(order=(mid,))
    return url(mid, user)


def remaining(mid, seeds=None):
    """Runs not yet imported locally (results/kaggle/<MID>/results/<variant>/val_proba_s<seed>.npy)."""
    got = ROOT / "results" / "kaggle" / mid / "results"
    return [r for r in planned_runs(mid, seeds)
            if not (got / r.rsplit("_s", 1)[0] / f"val_proba_s{r.rsplit('_s', 1)[1]}.npy").exists()]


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
        push(sys.argv[2], batch="--run" in sys.argv[3:])
    elif cmd == "build":
        print(build(sys.argv[2], "prottoysahadip08"))
    elif cmd == "status":
        print(status(sys.argv[2]))
    elif cmd == "wait":
        print(wait(sys.argv[2]))
    elif cmd == "schedule":
        now = dt.datetime.now(DHAKA)
        schedule(now.replace(hour=int(sys.argv[2][:2]), minute=int(sys.argv[2][3:5])) if sys.argv[2:] else now)
    elif cmd == "fetch":
        print(fetch(sys.argv[2], *(sys.argv[3:4] or [])))
