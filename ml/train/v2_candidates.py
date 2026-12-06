"""v2 candidate entries on val_v2 (docs/ml/PREREG_v2.md §3-4). Never reads test_v2.

python -m ml.train.v2_candidates int8 V2A          # int8 val macro-F1 per seed and mean -> results/v2/int8_V2A.json
python -m ml.train.v2_candidates ensemble          # C = soft vote of the best 2-3 runs among A and B; teacher B or C
                                                   # -> data/processed_v2/teacher_train_proba.npy, results/v2/ensemble_C.json
python -m ml.train.v2_candidates ensemble --no-teacher   # C only (no teacher file: that is V2D prep)
python -m ml.train.v2_candidates latency V2A [--int8] [--host]   # p95, §4 method -> results/v2/latency.json
                                                   # entries: V2A, V2B, V2D (best val seed), C, V2B-ens3 (all 3 seeds)

Latency (§4): inside the `ml` Docker image with TORCH_THREADS=2, 200 single requests over val_v2 texts after 5
warm-ups, through ml.app (PII scrub + model; an ensemble runs its members in sequence). The current ml/app.py and
preprocess.py are mounted over the image's copies. It refuses to run while another container or a training process
runs. --host measures the same code in .venv instead, labelled "host" (not the §4 method).
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd

from . import select_winner as sw
from .evaluate import metrics, save_json
from .generate import LABELS
from .import_kaggle import cpu_busy

ROOT = Path(__file__).resolve().parents[2]
V2 = ROOT / "data" / "processed_v2"
OUT = sw.RESULTS / "v2"
IMAGE = os.environ.get("PT_ML_IMAGE", "pashe_thakbo-ml")
# latency copies of the weights; A8 runs set PT_STAGE=C:\pt_models (outside the OneDrive-synced repo)
STAGE = Path(os.environ.get("PT_STAGE", ROOT / "build" / "tmp"))
TEACHERS = ("V2A", "V2B")  # C is built from A and B runs (§3)

# Runs inside the container (or .venv with --host): ml.app preprocessing + model, batch 1.
INNER = r"""
import json, os, time
import numpy as np, torch
import ml.app as app
app.load()
t = json.load(open(os.path.join(os.environ["MODEL_DIR"], "texts.json"), encoding="utf-8"))
for x in t[:int(os.environ.get("WARMUP", "5"))]:
    app.scores_for(app.prepare(x))
ts = []
for i in range(200):
    t0 = time.perf_counter(); app.scores_for(app.prepare(t[i % len(t)])); ts.append((time.perf_counter() - t0) * 1000)
print("RESULT", json.dumps({"p50_ms": round(float(np.percentile(ts, 50)), 1), "p95_ms": round(float(np.percentile(ts, 95)), 1),
                            "n": 200, "threads": torch.get_num_threads(), "members": len(app._state["models"])}))
"""


def val():
    return pd.read_csv(V2 / "stage2_val.csv").dropna(subset=["text_raw"])


def runs(mid):
    """[(run id, seed, variant dir)] for a model's imported text_raw runs."""
    vd = sw.KAG / mid / "results" / f"{mid}_text_raw"
    if not vd.is_dir():
        raise SystemExit(f"{mid} is not imported yet ({vd} missing)")
    return [(f"{mid}_s{int(f.stem.split('_s')[-1])}", int(f.stem.split("_s")[-1]), vd) for f in sorted(vd.glob("val_proba_s*.npy"))]


def macro(va, p):
    return metrics(list(va.label), p, LABELS, lang=va.lang, source=va.source)


INNER_Q = r"""
import io, json, numpy as np, torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer
torch.set_num_threads(4)
m = AutoModelForSequenceClassification.from_pretrained("/ck", dtype=torch.float32).eval()
tok = AutoTokenizer.from_pretrained("/ck")
q = torch.quantization.quantize_dynamic(m, {torch.nn.Linear}, dtype=torch.qint8)
buf = io.BytesIO(); torch.save(q.state_dict(), buf)
t, out = json.load(open("/out/texts.json", encoding="utf-8")), []
with torch.no_grad():  # same batching and max_length as import_kaggle.predict
    for i in range(0, len(t), 32):
        x = tok(t[i:i + 32], truncation=True, max_length=128, padding=True, return_tensors="pt")
        out.append(torch.softmax(q(**x).logits.float(), -1).numpy())
np.save("/out/p.npy", np.concatenate(out))
print("RESULT", json.dumps({"engine": torch.backends.quantized.engine, "state_dict_mb": len(buf.getvalue()) / 1e6}))
"""


def int8(mid):
    """Quantize and predict inside the `ml` image, where ml.app serves int8 (x86 engine; this Windows build has only onednn).
    Both engines cost about the same (~0.18 macro-F1 on V2A, ~0.17 on the v1 model; DECISIONS 63)."""
    va, per = val(), {}
    tmp = ROOT / "build" / "tmp" / "int8"
    for rid, seed, vd in runs(mid):
        ck = vd / f"best_s{seed}"
        if not ck.is_dir():
            print(f"{rid}: no checkpoint (pruned on Kaggle), skipped")
            continue
        shutil.rmtree(tmp, ignore_errors=True)
        tmp.mkdir(parents=True)
        (tmp / "texts.json").write_text(json.dumps(list(va.text_raw.astype(str)), ensure_ascii=False), encoding="utf-8")
        r = subprocess.run(["docker", "run", "--rm", "-v", f"{ck}:/ck:ro", "-v", f"{tmp}:/out", "-e", "HF_HUB_OFFLINE=1",
                            IMAGE, "python", "-c", INNER_Q], capture_output=True, text=True)
        line = next((l for l in r.stdout.splitlines() if l.startswith("RESULT ")), None)
        if r.returncode != 0 or line is None:
            raise SystemExit(f"{rid} int8 failed: {(r.stderr or r.stdout)[-600:]}")
        info = json.loads(line[7:])
        tok_mb = sum(f.stat().st_size for f in ck.iterdir() if f.is_file() and f.suffix not in (".safetensors", ".bin")) / 1e6
        size_mb = round(info["state_dict_mb"] + tok_mb, 1)  # int8 weights + the tokenizer files the checkpoint carries
        p = np.load(tmp / "p.npy")
        (OUT / "int8").mkdir(parents=True, exist_ok=True)
        np.save(OUT / "int8" / f"{rid}_val_proba.npy", p)
        m = macro(va, p)
        fp32 = macro(va, np.load(vd / f"val_proba_s{seed}.npy"))["macro_f1"]
        per[rid] = {"macro_f1": m["macro_f1"], "fp32_macro_f1": fp32, "unclear_f1": m["per_class"]["unclear"]["f1"],
                    "lowest_class": m["lowest_class"], "lowest_class_f1": m["lowest_class_f1"],
                    "by_lang": {g: v["macro_f1"] for g, v in m["by_lang"].items()}, "ece": m["ece"], "size_mb": size_mb,
                    "engine": info["engine"]}
        print(f"{rid} int8 val macro-F1 {m['macro_f1']} (fp32 {fp32})")
    if not per:
        raise SystemExit(f"{mid}: no checkpoint to quantize")
    probas = [np.load(OUT / "int8" / f"{r}_val_proba.npy") for r in per]
    res = {"entry": f"{mid}-int8", "seeds": list(per), "macro_f1": round(float(np.mean([v["macro_f1"] for v in per.values()])), 4),
           "macro_f1_ci95": sw.seed_mean_ci(va.label, probas), "per_seed": per}
    save_json(res, OUT / f"int8_{mid}.json")
    print(f"{mid}-int8 mean val macro-F1 {res['macro_f1']} {res['macro_f1_ci95']}")
    return res


def ensemble(teacher=True):
    va = val()
    allr = []
    for mid in TEACHERS:
        for rid, seed, vd in runs(mid):
            allr.append((macro(va, np.load(vd / f"val_proba_s{seed}.npy"))["macro_f1"], rid, seed, vd))
    allr.sort(key=lambda r: -r[0])
    tries = {}
    for k in (2, 3):  # §3: the best 2-3 runs; the count is chosen on val
        mem = allr[:k]
        p = np.mean([np.load(vd / f"val_proba_s{s}.npy") for _, _, s, vd in mem], 0)
        m = macro(va, p)
        tries[k] = {"members": [r for _, r, _, _ in mem], "macro_f1": m["macro_f1"], "ci95": m["macro_f1_ci95"],
                    "unclear_f1": m["per_class"]["unclear"]["f1"], "lowest_class": m["lowest_class"],
                    "lowest_class_f1": m["lowest_class_f1"], "by_lang": {g: v["macro_f1"] for g, v in m["by_lang"].items()},
                    "ece": m["ece"]}
        print(f"C top-{k} {tries[k]['members']}: val macro-F1 {m['macro_f1']}")
    k = 3 if tries[3]["macro_f1"] > tries[2]["macro_f1"] else 2  # tie -> fewer members (cheaper to serve)
    C = {"entry": "C", "k": k, **tries[k], "tried": tries, "run_scores": {r: f for f, r, _, _ in allr}}
    i8 = [OUT / "int8" / f"{r}_val_proba.npy" for r in C["members"]]
    if all(f.exists() for f in i8):
        C["int8_macro_f1"] = macro(va, np.mean([np.load(f) for f in i8], 0))["macro_f1"]
    if not teacher:  # C only; the teacher file is V2D work (needs the user's go)
        save_json(C, OUT / "ensemble_C.json")
        return C

    # teacher for D (§3): B or C, whichever has the higher val macro-F1 (B = mean over its seeds, the §4 score)
    b = [(f, r, s, vd) for f, r, s, vd in allr if r.startswith("V2B_")]
    if not b:
        raise SystemExit("V2B is not imported: the teacher needs B (or C built with B available)")
    b_mean = round(float(np.mean([f for f, *_ in b])), 4)
    use_c = C["macro_f1"] > b_mean
    tr = pd.read_csv(V2 / "stage2_train.csv").dropna(subset=["text_raw"])  # the rows the trainer saw, in order
    src = [(s, vd) for _, r, s, vd in allr if r in C["members"]] if use_c else [(b[0][2], b[0][3])]  # B: its best seed
    tp = np.mean([np.load(vd / f"train_proba_s{s}.npy") for s, vd in src], 0)
    assert tp.shape == (len(tr), len(LABELS)), f"teacher {tp.shape} != {(len(tr), len(LABELS))}"
    assert np.allclose(tp.sum(1), 1, atol=1e-3), "teacher rows do not sum to 1"
    np.save(V2 / "teacher_train_proba.npy", tp.astype(np.float32))
    agree = float((np.asarray(LABELS)[tp.argmax(1)] == tr.label.values).mean())
    C["teacher"] = {"source": "C" if use_c else f"B ({b[0][1]})", "C_macro_f1": C["macro_f1"], "B_mean_macro_f1": b_mean,
                    "rows": len(tr), "train_label_agreement": round(agree, 4)}
    save_json(C, OUT / "ensemble_C.json")
    print(f"C = {C['members']} val macro-F1 {C['macro_f1']}; B mean {b_mean}; teacher {C['teacher']['source']}, "
          f"{len(tr)} rows, argmax = label on {agree:.1%}")
    return C


def stage(entry, int8_):
    """Folder ml.app can load: one checkpoint (best val seed) or C's members as sub-folders."""
    va = val()
    if entry == "C":
        members = json.loads((OUT / "ensemble_C.json").read_text())["members"]
        cks = [sw.KAG / r.split("_s")[0] / "results" / f"{r.split('_s')[0]}_text_raw" / f"best_s{r.split('_s')[1]}" for r in members]
    elif entry.endswith("-ens3"):  # all seeds of one model, run in sequence (§4 ensemble latency)
        cks = [vd / f"best_s{seed}" for _, seed, vd in runs(entry[:-5])]
    else:
        rs = [r for r in runs(entry) if (r[2] / f"best_s{r[1]}").is_dir()]  # latency is the same for any seed
        if not rs:
            raise SystemExit(f"{entry}: no checkpoint imported")
        best = max(rs, key=lambda r: macro(va, np.load(r[2] / f"val_proba_s{r[1]}.npy"))["macro_f1"])
        cks = [best[2] / f"best_s{best[1]}"]
    d = STAGE / f"lat_{entry}{'_int8' if int8_ else ''}"
    shutil.rmtree(d, ignore_errors=True)
    names = []
    for i, ck in enumerate(cks):
        if not ck.is_dir():
            raise SystemExit(f"checkpoint missing: {ck}")
        names.append(f"m{i}")
        shutil.copytree(ck, d / f"m{i}")
    for f in ("config.json", "labels.json"):  # ml.app checks the root for config.json and reads labels.json there
        shutil.copy(d / "m0" / f, d / f)
    serving = {"input": "text_raw", "members": names}
    if int8_:
        serving["quantize"] = "int8"
    (d / "serving.json").write_text(json.dumps(serving))
    (d / "texts.json").write_text(json.dumps(list(va.text_raw.astype(str))[:200], ensure_ascii=False), encoding="utf-8")
    return d, [str(c.relative_to(ROOT)) for c in cks]  # d may be outside ROOT (STAGE); cks never are


def run_inner(d, host=False, warmup=5):
    """One timing run (INNER) over the staged folder d: in the `ml` image (§4) or, with host=True, in .venv."""
    env = {"MODEL_DIR": str(d), "TORCH_THREADS": "2", "HF_HUB_OFFLINE": "1", "WARMUP": str(warmup)}
    if host:
        r = subprocess.run([sys.executable, "-c", INNER], capture_output=True, text=True, cwd=ROOT, env={**os.environ, **env})
    else:
        others = subprocess.run(["docker", "ps", "-q"], capture_output=True, text=True)
        if others.returncode != 0:
            raise SystemExit(f"docker unavailable: {others.stderr.strip()[:200]}")
        if others.stdout.strip():
            raise SystemExit("other containers are running: stop them first (§4: no other containers)")
        mounts = ["-v", f"{d}:/m:ro", "-v", f"{ROOT / 'ml' / 'app.py'}:/app/ml/app.py:ro",
                  "-v", f"{ROOT / 'ml' / 'train' / 'preprocess.py'}:/app/ml/train/preprocess.py:ro"]
        envs = [x for k, v in {**env, "MODEL_DIR": "/m"}.items() for x in ("-e", f"{k}={v}")]
        r = subprocess.run(["docker", "run", "--rm", *mounts, *envs, IMAGE, "python", "-c", INNER], capture_output=True, text=True)
    line = next((l for l in r.stdout.splitlines() if l.startswith("RESULT ")), None)
    if r.returncode != 0 or line is None:
        raise SystemExit(f"{d.name} latency failed: {(r.stderr or r.stdout)[-600:]}")
    return json.loads(line[7:])


def latency(entry, int8_, host=False):
    name = entry + ("-int8" if int8_ else "")
    if cpu_busy():
        raise SystemExit("a training process is running: p95 would be pessimistic, refused")
    d, cks = stage(entry, int8_)
    where = "host .venv (not the §4 method)" if host else f"docker {IMAGE}"
    res = {**run_inner(d, host), "where": where, "checkpoints": cks}
    p = OUT / "latency.json"
    allres = json.loads(p.read_text()) if p.exists() else {}
    allres[name + (" (host)" if host else "")] = res
    save_json(allres, p)
    shutil.rmtree(d, ignore_errors=True)
    print(f"{name}: p50 {res['p50_ms']} ms, p95 {res['p95_ms']} ms, {res['threads']} threads, {where}")
    return res


def a8(entries=("V2A", "V2B", "V2D"), n=10, limit=400):
    """PREREG_v2 §8 A8: per entry, the MEDIAN p95 over n runs (20 warm-ups + 200 requests each), entries interleaved
    round by round, in the `ml` image with no other container running. Weights are staged once, before the first run,
    in STAGE (C:/pt_models, outside OneDrive). v1 M4 (ml/model) runs once at the end as a drift control."""
    if cpu_busy():
        raise SystemExit("a training process is running: refused")
    staged = {e: stage(e, False) for e in entries}
    ctrl = STAGE / "lat_M4_v1"
    shutil.rmtree(ctrl, ignore_errors=True)
    shutil.copytree(ROOT / "ml" / "model", ctrl)
    shutil.copy(staged[entries[0]][0] / "texts.json", ctrl / "texts.json")
    runs_ = {e: [] for e in entries}
    for i in range(n):
        for e in entries:
            r = run_inner(staged[e][0], warmup=20)
            runs_[e].append({"p50_ms": r["p50_ms"], "p95_ms": r["p95_ms"], "at": time.strftime("%H:%M:%S")})
            print(f"run {i + 1:2d} {e}: p50 {r['p50_ms']} ms, p95 {r['p95_ms']} ms", flush=True)
    c = run_inner(ctrl, warmup=20)
    print(f"control v1 M4: p50 {c['p50_ms']} ms, p95 {c['p95_ms']} ms (83.3 ms on 6 Dec)", flush=True)
    med = {e: round(float(np.median([r["p95_ms"] for r in rs])), 1) for e, rs in runs_.items()}
    res = {"rule": "PREREG_v2 §8 A8", "image": IMAGE, "threads": 2, "requests": 200, "warmup": 20, "runs_per_entry": n,
           "stage_dir": str(STAGE), "checkpoints": {e: v[1] for e, v in staged.items()}, "runs": runs_, "median_p95_ms": med,
           "median_p50_ms": {e: round(float(np.median([r["p50_ms"] for r in rs])), 1) for e, rs in runs_.items()},
           "eligible": {e: m <= limit for e, m in med.items()}, "control_v1_m4": {"p50_ms": c["p50_ms"], "p95_ms": c["p95_ms"]}}
    save_json(res, OUT / "latency_a8.json")
    for d, _ in staged.values():
        shutil.rmtree(d, ignore_errors=True)
    shutil.rmtree(ctrl, ignore_errors=True)
    for e in entries:
        print(f"A8 {e}: median p95 {med[e]} ms -> {'ELIGIBLE' if res['eligible'][e] else 'NOT eligible'} (<= {limit} ms)")
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["int8", "ensemble", "latency", "a8"])
    ap.add_argument("entry", nargs="?", help="V2A, V2B, V2D or C (latency)")
    ap.add_argument("--int8", action="store_true")
    ap.add_argument("--host", action="store_true")
    ap.add_argument("--no-teacher", action="store_true", help="ensemble: build C only, no teacher file (V2D prep)")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if a.cmd == "int8":
        int8(a.entry)
    elif a.cmd == "ensemble":
        ensemble(teacher=not a.no_teacher)
    elif a.cmd == "a8":
        a8()
    else:
        latency(a.entry, a.int8, a.host)


if __name__ == "__main__":
    main()
