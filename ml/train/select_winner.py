"""Leaderboard, winner selection (rules fixed in advance), single test evaluation, export, figures.

python -m ml.train.select_winner            # leaderboard + winner (val only)
python -m ml.train.select_winner --test     # evaluate the winner ONCE on test (refuses to run twice)
python -m ml.train.select_winner --export   # copy winner to ml/model + figures
"""
import glob
import json
import pickle
import shutil
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import f1_score

from .evaluate import RESULTS, at_threshold, cpu_latency, dir_size_mb, metrics, save_json
from .generate import LABELS
from .preprocess import Transliterator, normalize, scrub, script

ROOT = Path(__file__).resolve().parents[2]
PROC = ROOT / "data" / "processed"
KAG = RESULTS / "kaggle"
CPU = RESULTS / "cpu"  # fallback runs trained on the laptop, same layout as KAG
ROOTS = {"kaggle-gpu": KAG, "laptop-cpu": CPU}
HF = {"M2": "csebuetnlp/banglabert", "M3": "csebuetnlp/banglishbert", "M4": "FacebookAI/xlm-roberta-base",
      "V2A": "FacebookAI/xlm-roberta-base", "V2B": "FacebookAI/xlm-roberta-large", "V2D": "FacebookAI/xlm-roberta-base"}
V1_MODELS = ("M2", "M3", "M4")  # scored on the v1 val split; V2* runs are scored on val_v2
P95_LIMIT = 400.0


def seed_mean_ci(y, probas, n=1000, seed=0):
    rng = np.random.RandomState(seed)
    y = np.asarray(y)
    preds = [np.asarray([LABELS[i] for i in p.argmax(1)]) for p in probas]
    vals = []
    for _ in range(n):
        i = rng.randint(0, len(y), len(y))
        vals.append(np.mean([f1_score(y[i], p[i], labels=LABELS, average="macro", zero_division=0) for p in preds]))
    return [round(float(np.percentile(vals, 2.5)), 4), round(float(np.percentile(vals, 97.5)), 4)]


def collect_cpu():
    """Copy build/cpu/<MID>_<input>_s2only_s<seed>/ runs into results/cpu/<MID>/results/<MID>_<input>_s2only_cpu/,
    keeping only the best seed's checkpoint (as the Kaggle kernel does)."""
    best = {}
    for run in sorted((ROOT / "build" / "cpu").glob("M*_s2only_s*")):
        if not (run / "metrics.json").exists():
            continue
        tag, seed = run.name.rsplit("_s", 1)
        mid = tag.split("_")[0]
        vd = CPU / mid / "results" / f"{tag}_cpu"
        vd.mkdir(parents=True, exist_ok=True)
        shutil.copy(run / "metrics.json", vd / f"metrics_s{seed}.json")
        shutil.copy(run / "val_proba.npy", vd / f"val_proba_s{seed}.npy")
        f1 = json.loads((run / "metrics.json").read_text())["best_val_macro_f1"]
        if vd not in best or f1 > best[vd][0]:
            best[vd] = (f1, seed, run)
    for vd, (_, seed, run) in best.items():
        for old in vd.glob("best_s*"):
            shutil.rmtree(old)
        shutil.copytree(run / "best", vd / f"best_s{seed}")


def transformer_runs(va, only=None):
    """Rows for the run folders of the models in `only` (all if None); every one must be scored on `va`."""
    rows = []
    for vdir in sorted(d for r in ROOTS.values() for d in glob.glob(str(r / "*" / "results" / "*"))):
        vdir = Path(vdir)
        if not vdir.is_dir():
            continue
        files = sorted(vdir.glob("val_proba_s*.npy"))
        if not files:
            continue
        mid = vdir.parents[1].name
        if only is not None and mid not in only:
            continue
        name = vdir.name  # e.g. M4_text_raw, M2_text_bn_s2only
        inp = "text_raw" if "text_raw" in name else "text_bn"
        probas = [np.load(f) for f in files]
        seeds = [int(f.stem.split("_s")[-1]) for f in files]
        per_seed = [metrics(list(va.label), p, LABELS, lang=va.lang, source=va.source) for p in probas]
        mean = lambda key: round(float(np.mean([m[key] for m in per_seed])), 4)
        pc = {l: round(float(np.mean([m["per_class"][l]["f1"] for m in per_seed])), 4) for l in LABELS}
        by = lambda k: {g: round(float(np.mean([m[k][g]["macro_f1"] for m in per_seed])), 4) for g in per_seed[0][k]}
        best_i = int(np.argmax([m["macro_f1"] for m in per_seed]))
        rep = vdir.parents[1] / "import_report.json"
        partial = bool(json.loads(rep.read_text()).get("partial")) if rep.exists() else False
        rows.append({"id": name, "model": mid, "hf": HF[mid], "input": inp, "stage1": "s2only" not in name,
                     "seeds": seeds, "macro_f1": mean("macro_f1"), "macro_f1_ci95": seed_mean_ci(va.label, probas),
                     "per_seed": [m["macro_f1"] for m in per_seed], "per_class_f1": pc,
                     "lowest_class_f1": min(pc.values()), "lowest_class": min(pc, key=pc.get),
                     "by_lang": by("by_lang"), "by_source": by("by_source"), "ece": mean("ece"),
                     "threshold": per_seed[best_i]["threshold"], "best_seed": seeds[best_i],
                     "reliability": per_seed[best_i]["reliability"], "data_label": "Synthetic-data",
                     "where": "laptop-cpu" if CPU in vdir.parents else "kaggle-gpu", "dir": str(vdir), "partial": partial})
    return rows


def transformer_latency(hf, inp, texts):
    """Latency depends on architecture + preprocessing, not weights: measure with a fresh 9-label head."""
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer
    tok = AutoTokenizer.from_pretrained(hf)
    model = AutoModelForSequenceClassification.from_pretrained(hf, num_labels=len(LABELS)).eval()
    tmp = ROOT / "build" / "tmp" / hf.replace("/", "_")
    model.save_pretrained(tmp)
    tok.save_pretrained(tmp)
    tl = Transliterator(cache_path=ROOT / "build" / "tmp" / f"lat_cache_{hf.replace('/', '_')}.jsonl")
    if tl.cache_path.exists():
        tl.cache_path.unlink()
    tl.cache = {}

    def one(t):
        raw = scrub(t)
        x = raw if inp == "text_raw" else normalize(tl([raw])[0] if script(raw) == "latin" else raw)
        with torch.no_grad():
            return model(**tok(x, truncation=True, max_length=128, return_tensors="pt")).logits
    lat = cpu_latency(one, texts)
    lat["size_mb"] = dir_size_mb(tmp)
    return lat


def leaderboard():
    va = pd.read_csv(PROC / "stage2_val.csv")
    rows = []
    for f in sorted((RESULTS / "runs").glob("M1_*.json")):
        m = json.loads(f.read_text(encoding="utf-8"))
        rows.append({"id": f.stem, "model": "M1", "input": m["input"], "stage1": False, "seeds": m["seeds"],
                     "macro_f1": m["macro_f1"], "macro_f1_ci95": m["macro_f1_ci95"],
                     "per_class_f1": {l: m["per_class"][l]["f1"] for l in LABELS},
                     "lowest_class_f1": m["lowest_class_f1"], "lowest_class": m["lowest_class"],
                     "by_lang": {k: v["macro_f1"] for k, v in m["by_lang"].items()},
                     "by_source": {k: v["macro_f1"] for k, v in m["by_source"].items()}, "ece": m["ece"],
                     "threshold": m["threshold"], "reliability": m["reliability"],
                     "p95_ms": m["latency"]["p95_ms"], "p50_ms": m["latency"]["p50_ms"], "size_mb": m["size_mb"],
                     "data_label": m["data_label"], "where": "laptop-cpu"})
    lat_cache_p = RESULTS / "latency.json"
    lat_cache = json.loads(lat_cache_p.read_text()) if lat_cache_p.exists() else {}
    texts = list(va.text_raw)
    for r in transformer_runs(va, only=V1_MODELS):
        key = f'{r["hf"]}|{r["input"]}'
        if key not in lat_cache:
            lat_cache[key] = transformer_latency(r["hf"], r["input"], texts)
            lat_cache_p.write_text(json.dumps(lat_cache, indent=2))
        r.update({"p95_ms": lat_cache[key]["p95_ms"], "p50_ms": lat_cache[key]["p50_ms"], "size_mb": lat_cache[key]["size_mb"]})
        rows.append(r)
    for m5 in sorted((RESULTS / "runs").glob("M5_val_*.json")):
        m = json.loads(m5.read_text(encoding="utf-8"))
        rows.append({"id": f"M5_{m['llm'].split('/')[-1]}", "model": "M5", "input": "text_raw", "stage1": False, "seeds": [0],
                     "macro_f1": m["macro_f1"], "macro_f1_ci95": m["macro_f1_ci95"],
                     "per_class_f1": {l: m["per_class"][l]["f1"] for l in LABELS},
                     "lowest_class_f1": m["lowest_class_f1"], "lowest_class": m["lowest_class"],
                     "by_lang": {k: v["macro_f1"] for k, v in m["by_lang"].items()},
                     "by_source": {k: v["macro_f1"] for k, v in m["by_source"].items()}, "ece": m["ece"],
                     "p95_ms": (m.get("latency") or {}).get("p95_ms"), "p50_ms": (m.get("latency") or {}).get("p50_ms"),
                     "size_mb": None, "data_label": m["data_label"], "llm": m["llm"], "where": "api"})
    for r in rows:
        bl, bn = r["by_lang"].get("banglish"), r["by_lang"].get("bn")
        r["lang_gap"] = round(abs(bl - bn), 4) if bl is not None and bn is not None else None
    return rows


def choose(rows):
    """Section 6 rules, fixed in advance. M5 is reference only."""
    elig = [r for r in rows if r["model"] in ("M1", "M2", "M3", "M4") and r["p95_ms"] is not None and r["p95_ms"] < P95_LIMIT]
    top = max(r["macro_f1"] for r in elig)
    close = [r for r in elig if top - r["macro_f1"] <= 0.01]
    close.sort(key=lambda r: (-r["lowest_class_f1"], r["lang_gap"] if r["lang_gap"] is not None else 9, r["p95_ms"]))
    return close[0], [r["id"] for r in rows if r["model"] != "M5" and r not in elig]


def fmt(v):
    return "" if v is None else (f"{v:.3f}" if isinstance(v, float) else str(v))


def num(v, d=1):  # ms and MB: thousands separator, fixed decimals
    return "" if v is None else f"{v:,.{d}f}"


COLS = ["id", "model", "where", "source", "partial", "input", "stage1", "seeds", "macro_f1", "ci_lo", "ci_hi", "lowest_class_f1", "lowest_class",
        "f1_bn", "f1_banglish", "f1_en", "f1_opus", "f1_nv", "f1_gx", "f1_team", "ece", "p50_ms", "p95_ms", "size_mb", "data_label"]


SOURCE = {"kaggle-gpu": "kaggle", "laptop-cpu": "CPU run", "api": "api"}


def flat_row(r):
    return {**{k: r.get(k) for k in COLS}, "source": SOURCE.get(r.get("where")), "partial": bool(r.get("partial")),
            "seeds": "/".join(map(str, r["seeds"])),
            "ci_lo": r["macro_f1_ci95"][0], "ci_hi": r["macro_f1_ci95"][1],
            **{f"f1_{g}": r["by_lang"].get(g) for g in ("bn", "banglish", "en")},
            **{f"f1_{g}": r["by_source"].get(g) for g in ("opus", "nv", "gx", "team")}}


def write_leaderboard(rows, winner, disq):
    flat = [flat_row(r) for r in sorted(rows, key=lambda r: -r["macro_f1"])]
    pd.DataFrame(flat)[COLS].to_csv(RESULTS / "leaderboard.csv", index=False)
    md = ["# Leaderboard (validation)", "",
          "| Model | Trained on | Input | Stage 1? | Seeds | Val macro-F1 (95% CI) | Lowest class F1 | bn / banglish / en | opus / nv / gx / team | p50 / p95 ms | Size MB | Data |",
          "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for f in flat:
        star = (" (partial)" if f["partial"] else "") + (" **(winner)**" if f["id"] == winner["id"] else (" (disqualified: p95)" if f["id"] in disq else ""))
        md.append(f'| {f["id"]}{star} | {f["source"]} | {f["input"]} | {"yes" if f["stage1"] else "no"} | {f["seeds"]} | '
                  f'{fmt(f["macro_f1"])} ({fmt(f["ci_lo"])}–{fmt(f["ci_hi"])}) | {fmt(f["lowest_class_f1"])} ({f["lowest_class"]}) | '
                  f'{fmt(f["f1_bn"])} / {fmt(f["f1_banglish"])} / {fmt(f["f1_en"])} | {fmt(f["f1_opus"])} / {fmt(f["f1_nv"])} / {fmt(f["f1_gx"])} / {fmt(f["f1_team"]) or "–"} | '
                  f'{num(f["p50_ms"])} / {num(f["p95_ms"])} | {num(f["size_mb"], 0)} | {f["data_label"]} |')
    md += ["", f"Validation n = {len(pd.read_csv(PROC / 'stage2_val.csv'))}. M5 is an API LLM reference and is not eligible.",
           "Transformer rows: macro-F1 is the mean over seeds; the CI is a 1,000-resample bootstrap of that mean.",
           "(partial) = imported from the auto-saved partial zip (res_M3_partial.zip); all 6 planned M3 runs are in it.",
           "p50/p95 latency: 200 single requests (batch 1) on the laptop CPU (4 threads), including PII scrub and, for text_bn, transliteration."]
    tests = [json.loads(p.read_text(encoding="utf-8")) for p in [RESULTS / "test_winner.json", *sorted((RESULTS / "runs").glob("M5_test_*.json"))] if p.exists()]
    if tests:  # saved results only; the test split is never predicted here
        md += ["", "## Test (evaluated once, winner + M5 reference)", "",
               "| Model | Test macro-F1 (95% CI) | n | Lowest class F1 | bn / banglish / en | nv / gx |", "|---|---|---|---|---|---|"]
        for t in tests:
            name = t.get("winner") or f'M5_{t["llm"].split("/")[-1]} (reference)'
            md.append(f'| {name} | {fmt(t["macro_f1"])} ({fmt(t["macro_f1_ci95"][0])}–{fmt(t["macro_f1_ci95"][1])}) | {t["n"]} | '
                      f'{fmt(t["lowest_class_f1"])} ({t["lowest_class"]}) | '
                      f'{" / ".join(fmt(t["by_lang"][g]["macro_f1"]) for g in ("bn", "banglish", "en"))} | '
                      f'{" / ".join(fmt(t["by_source"][g]["macro_f1"]) for g in ("nv", "gx"))} |')
    (RESULTS / "leaderboard.md").write_text("\n".join(md), encoding="utf-8")


def winner_predictor(w):
    """Return (predict_proba_on_raw_texts, model_dir_or_pkl)."""
    if w["model"] == "M1":
        pkl = ROOT / "build" / "m1" / f"m1_{w['input']}.pkl"
        m = pickle.load(open(pkl, "rb"))
        tl = Transliterator()

        def f(texts):
            raws = [scrub(t) for t in texts]
            xs = raws if w["input"] == "text_raw" else [normalize(tl([r])[0] if script(r) == "latin" else r) for r in raws]
            p = m.predict_proba(xs)
            return p[:, [list(m.classes_).index(l) for l in LABELS]]
        return f, pkl
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer
    d = Path(w["dir"])
    ck = d / f"best_s{w['best_seed']}"  # the best seed's checkpoint (not the alphabetically first one)
    if not (ck / "config.json").exists():  # pruned for size: use the best checkpoint that was kept
        kept = [p for p in d.glob("best_s*") if (p / "config.json").exists()]
        if not kept:
            raise SystemExit(f"no checkpoint for {w['id']} in {d}")
        ck = max(kept, key=lambda p: json.loads((d / f"metrics_{p.name[5:]}.json").read_text())["best_val_macro_f1"])
    print("winner checkpoint:", ck)
    tok = AutoTokenizer.from_pretrained(ck)
    model = AutoModelForSequenceClassification.from_pretrained(ck, dtype=torch.float32).eval()  # Kaggle checkpoints are fp16
    tl = Transliterator()

    def f(texts):
        out = []
        for t in texts:
            raw = scrub(t)
            x = raw if w["input"] == "text_raw" else normalize(tl([raw])[0] if script(raw) == "latin" else raw)
            with torch.no_grad():
                out.append(torch.softmax(model(**tok(x, truncation=True, max_length=128, return_tensors="pt")).logits, -1)[0].numpy())
        return np.stack(out)
    return f, ck


def figures(rows, winner):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig_dir = RESULTS / "figures"
    fig_dir.mkdir(parents=True, exist_ok=True)
    # per-class F1, all models (val)
    rs = sorted(rows, key=lambda r: -r["macro_f1"])
    x = np.arange(len(LABELS))
    w = 0.8 / max(1, len(rs))
    plt.figure(figsize=(12, 5))
    for i, r in enumerate(rs):
        plt.bar(x + i * w, [r["per_class_f1"][l] for l in LABELS], w, label=r["id"])
    plt.xticks(x + 0.4 - w / 2, LABELS, rotation=30)
    plt.ylabel("F1 (validation)")
    plt.ylim(0, 1)
    plt.legend(fontsize=7, ncol=3)
    plt.title("Per-class F1 on validation (synthetic data)")
    plt.tight_layout()
    plt.savefig(fig_dir / "per_class_f1_val.png", dpi=130)
    plt.close()
    # reliability (winner, val)
    rel = winner["reliability"]
    plt.figure(figsize=(4.5, 4.5))
    plt.plot([0, 1], [0, 1], "k--", lw=1)
    plt.plot([b["conf"] for b in rel], [b["acc"] for b in rel], "o-")
    plt.xlabel("confidence")
    plt.ylabel("accuracy")
    plt.title(f'Reliability, {winner["id"]} (val), ECE {winner["ece"]:.3f}')
    plt.tight_layout()
    plt.savefig(fig_dir / "reliability_winner_val.png", dpi=130)
    plt.close()
    # ablation: M2 with vs without Stage 1
    ab = [r for r in rows if r["model"] == "M2"]
    if len(ab) >= 2:
        plt.figure(figsize=(4.5, 4))
        plt.bar([r["id"] for r in ab], [r["macro_f1"] for r in ab],
                yerr=[[r["macro_f1"] - r["macro_f1_ci95"][0] for r in ab], [r["macro_f1_ci95"][1] - r["macro_f1"] for r in ab]], capsize=4)
        plt.ylabel("val macro-F1")
        plt.ylim(0, 1)
        plt.title("Ablation: Stage 1 pre-training (M2)")
        plt.xticks(rotation=15, fontsize=8)
        plt.tight_layout()
        plt.savefig(fig_dir / "ablation_stage1.png", dpi=130)
        plt.close()


def test_once(rows, winner):
    out = RESULTS / "test_winner.json"
    if out.exists():
        sys.exit("test already evaluated once; refusing to evaluate again")
    te = pd.read_csv(PROC / "stage2_test.csv")
    f, _ = winner_predictor(winner)
    proba = f(list(te.text_raw))
    np.save(ROOT / "build" / "test_proba_winner.npy", proba)  # git-ignored; avoids ever predicting test again
    res = metrics(list(te.label), proba, LABELS, lang=te.lang, source=te.source)
    res["at_val_threshold"] = at_threshold(proba.max(1), proba.argmax(1) == np.array([LABELS.index(l) for l in te.label]),
                                           winner["threshold"]["threshold"])  # the served threshold, set on val
    res.update({"winner": winner["id"], "split": "test", "data_label": "Synthetic-data"})
    save_json(res, out)
    from sklearn.metrics import confusion_matrix
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    cm = confusion_matrix(te.label, res["y_pred"], labels=LABELS)
    plt.figure(figsize=(7, 6))
    plt.imshow(cm, cmap="Blues")
    for i in range(len(LABELS)):
        for j in range(len(LABELS)):
            plt.text(j, i, cm[i, j], ha="center", va="center", fontsize=8, color="white" if cm[i, j] > cm.max() / 2 else "black")
    plt.xticks(range(len(LABELS)), LABELS, rotation=45, ha="right")
    plt.yticks(range(len(LABELS)), LABELS)
    plt.xlabel("predicted")
    plt.ylabel("true")
    plt.title(f'{winner["id"]} on test (n={len(te)})')
    plt.tight_layout()
    plt.savefig(RESULTS / "figures" / "confusion_winner_test.png", dpi=130)
    plt.close()
    print("TEST", winner["id"], res["macro_f1"], res["macro_f1_ci95"], "n", res["n"], res.get("by_source"))


def test_figure():
    """Per-class F1 and slice macro-F1 on test: winner vs the M5 LLM references. Reads saved results only (no predictions)."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    res = [json.loads((RESULTS / "test_winner.json").read_text(encoding="utf-8"))]
    res += [json.loads(p.read_text(encoding="utf-8")) for p in sorted((RESULTS / "runs").glob("M5_test_*.json"))]
    names = [res[0]["winner"]] + [f'M5 {r["llm"].split("/")[-1]} (reference)' for r in res[1:]]
    colors = ["#257de0", "#f47230", "#00b894"]  # categorical slots 1-3, validated (dataviz validate_palette.js)
    slices = [("bn", "by_lang"), ("banglish", "by_lang"), ("en", "by_lang"), ("nv", "by_source"), ("gx", "by_source")]
    fig, (a, b) = plt.subplots(1, 2, figsize=(13, 4.6), gridspec_kw={"width_ratios": [9, 5]}, sharey=True)
    w = 0.8 / len(res)
    for i, (r, n, c) in enumerate(zip(res, names, colors)):
        a.bar(np.arange(len(LABELS)) + i * w, [r["per_class"][l]["f1"] for l in LABELS], w, color=c, label=n, edgecolor="white", linewidth=1)
        b.bar(np.arange(len(slices)) + i * w, [r[k][s]["macro_f1"] for s, k in slices], w, color=c, edgecolor="white", linewidth=1)
    a.set_xticks(np.arange(len(LABELS)) + 0.4 - w / 2, LABELS, rotation=30, ha="right")
    b.set_xticks(np.arange(len(slices)) + 0.4 - w / 2, [f'{s}\n(n={res[0][k][s]["n"]})' for s, k in slices])
    a.set_ylabel("F1 on test")
    a.set_ylim(0, 1)
    a.set_title(f'Per-class F1, test (n={res[0]["n"]}, synthetic)', loc="left", fontsize=10)
    b.set_title("Macro-F1 by language and by generator", loc="left", fontsize=10)
    for ax in (a, b):
        ax.grid(axis="y", color="#e6e6e6", linewidth=0.8)
        ax.set_axisbelow(True)
        for s in ("top", "right"):
            ax.spines[s].set_visible(False)
    a.legend(fontsize=8, frameon=False, loc="lower left")
    fig.tight_layout()
    fig.savefig(RESULTS / "figures" / "test_per_class_and_slices.png", dpi=130)
    plt.close(fig)


def export(winner):
    dst = ROOT / "ml" / "model"
    shutil.rmtree(dst, ignore_errors=True)
    dst.mkdir(parents=True)
    _, src = winner_predictor(winner)
    if winner["model"] == "M1":
        shutil.copy(src, dst / "model.pkl")
    else:  # Kaggle checkpoints are stored fp16; the CPU service needs float32 weights
        import torch
        from transformers import AutoModelForSequenceClassification, AutoTokenizer
        AutoModelForSequenceClassification.from_pretrained(src, dtype=torch.float32).save_pretrained(dst, safe_serialization=True)
        AutoTokenizer.from_pretrained(src).save_pretrained(dst)
    (dst / "labels.json").write_text(json.dumps(LABELS))
    (dst / "threshold.json").write_text(json.dumps(winner["threshold"]))
    (dst / "serving.json").write_text(json.dumps({"model_id": winner["id"], "input": winner["input"], "max_len": 128}))
    print("exported", winner["id"], "to", dst)


def main():
    collect_cpu()
    rows = leaderboard()
    winner, disq = choose(rows)
    write_leaderboard(rows, winner, disq)
    save_json({"winner": winner["id"], "disqualified": disq, "rows": rows}, RESULTS / "selection.json")
    figures(rows, winner)
    print("WINNER", winner["id"], winner["macro_f1"], winner["macro_f1_ci95"], "p95", winner["p95_ms"])
    if "--test" in sys.argv:
        test_once(rows, winner)
    if (RESULTS / "test_winner.json").exists():
        test_figure()
    if "--export" in sys.argv:
        export(winner)


if __name__ == "__main__":
    main()
