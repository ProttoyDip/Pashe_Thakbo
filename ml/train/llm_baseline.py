"""M5: LLM few-shot reference via NVIDIA API (not deployable). python -m ml.train.llm_baseline val|test [model]"""
import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd

from .evaluate import RESULTS, metrics, save_json
from .generate import DEFINITIONS, LABELS

ROOT = Path(__file__).resolve().parents[2]
PROC = ROOT / "data" / "processed"
DEFAULT_MODEL = "nvidia/nemotron-3-ultra-550b-a55b"


def build_prompt(examples):
    lines = ["Classify the message a person sent to a help service for online abuse in Bangladesh (Bangla, Banglish or English).",
             "Labels:"]
    lines += [f"- {l}: {DEFINITIONS[l]}" for l in LABELS]
    lines.append("Examples:")
    lines += [f'Message: {t}\nAnswer: {{"label": "{l}", "confidence": 0.9}}' for t, l in examples]
    lines.append('Reply with ONLY JSON: {"label": <one label>, "confidence": <0..1>}.')
    return "\n".join(lines)


def classify(client, model, system, text, tries=4):
    for i in range(tries):
        try:
            t0 = time.perf_counter()
            extra = {} if model.startswith("gpt-5") else {"temperature": 0}  # gpt-5.x rejects a custom temperature
            r = client.chat.completions.create(model=model, max_tokens=2000, **extra,  # reasoning models spend tokens before the JSON
                                               messages=[{"role": "system", "content": system},
                                                         {"role": "user", "content": f"Message: {text}\nAnswer:"}])
            ms = (time.perf_counter() - t0) * 1000
            usage = getattr(r, "usage", None)
            toks = (usage.prompt_tokens + usage.completion_tokens) if usage else None
            m = re.search(r"\{.*?\}", r.choices[0].message.content or "", re.S)
            d = json.loads(m.group(0)) if m else {}
            lab = d.get("label") if d.get("label") in LABELS else "unclear"  # invalid -> unclear
            conf = float(d.get("confidence", 0.5)) if lab == d.get("label") else 0.0
            return lab, min(max(conf, 0.0), 1.0), ms, toks
        except Exception:
            time.sleep(3 * 2 ** i)
    return "unclear", 0.0, None, None


def main(split, model=DEFAULT_MODEL):
    from openai import OpenAI
    if "/" in model:  # NVIDIA catalog ids are org/model
        client = OpenAI(base_url="https://integrate.api.nvidia.com/v1", api_key=os.environ["NVIDIA_API_KEY"], timeout=300)
    else:  # Experiential Labs gateway
        client = OpenAI(base_url="https://api.experientiallabs.ai/v1", api_key=os.environ["XPL_API_KEY"], timeout=300)
    tr = pd.read_csv(PROC / "stage2_train.csv")
    ex = []
    for l in LABELS:  # 2 training examples per label, fixed seed
        ex += [(t, l) for t in tr[tr.label == l].sample(2, random_state=42).text_raw]
    system = build_prompt(ex)
    df = pd.read_csv(PROC / f"stage2_{split}.csv")
    with ThreadPoolExecutor(6) as pool:
        outs = list(pool.map(lambda t: classify(client, model, system, t), df.text_raw))
    # one-hot-ish probabilities: confidence on the predicted label, rest spread evenly
    proba = np.zeros((len(df), len(LABELS)))
    for i, (lab, conf, _, _) in enumerate(outs):
        rest = (1 - conf) / (len(LABELS) - 1)
        proba[i] = rest
        proba[i, LABELS.index(lab)] = max(conf, rest + 1e-6)
    res = metrics(list(df.label), proba, LABELS, lang=df.lang, source=df.source)
    lat = [o[2] for o in outs if o[2] is not None]
    toks = [o[3] for o in outs if o[3] is not None]
    res["latency"] = {"p50_ms": round(float(np.percentile(lat, 50)), 1), "p95_ms": round(float(np.percentile(lat, 95)), 1), "n": len(lat)} if lat else None
    res["tokens_per_100_msgs"] = int(np.mean(toks) * 100) if toks else None
    res["cost_note"] = "Free-credit API access; cost per 100 messages is reported in tokens (prompt + completion), not currency"
    res["failed_calls"] = sum(o[2] is None for o in outs)
    res.update({"model": "M5", "llm": model, "input": "text_raw", "split": split, "data_label": "Synthetic-data"})
    slug = model.split("/")[-1]
    save_json(res, RESULTS / "runs" / f"M5_{split}_{slug}.json")
    print(split, "macro-F1", res["macro_f1"], res["macro_f1_ci95"], "failed", res["failed_calls"])


if __name__ == "__main__":
    main(sys.argv[1], *(sys.argv[2:3]))
