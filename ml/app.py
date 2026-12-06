"""Pashe Thakbo ML service. GET /health, POST /classify {text} -> {label, confidence, action, scores}.

Loads the exported winner from ml/model/: either a Hugging Face checkpoint (config.json + model.safetensors)
or a scikit-learn pipeline (model.pkl). serving.json says which input it expects (text_raw or text_bn) and, optionally,
"members" (sub-folders whose probabilities are averaged: a soft-vote ensemble), "quantize": "int8" (dynamic int8
Linear layers, applied at load) and "temperature" (logits are divided by it before softmax; fitted on validation).
Request bodies are never logged.
"""
import json
import logging
import os
import pickle
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from ml.train.preprocess import Transliterator, normalize, scrub, script

MODEL_DIR = Path(os.environ.get("MODEL_DIR", Path(__file__).parent / "model"))
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("ml")


def _read(name, default):
    p = MODEL_DIR / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


LABELS = _read("labels.json", [])
THRESHOLD = _read("threshold.json", {"threshold": 0.60})["threshold"]
SERVING = _read("serving.json", {"input": "text_bn"})
TORCH_THREADS = int(os.environ.get("TORCH_THREADS", "2"))

_state = {"models": [], "sk": None}
_translit = Transliterator(cache_path=Path(os.environ.get("TRANSLIT_CACHE", "/tmp/translit_cache.jsonl")))


def load():
    if (MODEL_DIR / "model.pkl").exists():
        _state["sk"] = pickle.load(open(MODEL_DIR / "model.pkl", "rb"))
    elif (MODEL_DIR / "config.json").exists():
        import torch
        from transformers import AutoModelForSequenceClassification, AutoTokenizer
        torch.set_num_threads(TORCH_THREADS)
        for sub in SERVING.get("members") or ["."]:
            d = MODEL_DIR / sub
            m = AutoModelForSequenceClassification.from_pretrained(d, dtype=torch.float32).eval()
            if SERVING.get("quantize") == "int8":
                m = torch.quantization.quantize_dynamic(m, {torch.nn.Linear}, dtype=torch.qint8)
            _state["models"].append((AutoTokenizer.from_pretrained(d), m))
    if SERVING.get("input") == "text_bn":
        _translit([scrub("ami bhalo achi")])  # warm the transliterator so the first request is not slow


def prepare(text: str) -> str:
    raw = scrub(text)
    if SERVING.get("input") == "text_raw":
        return raw
    return normalize(_translit([raw])[0] if script(raw) == "latin" else raw)


def scores_for(x: str):
    if _state["sk"] is not None:
        sk = _state["sk"]
        return {c: float(v) for c, v in zip(sk.classes_, sk.predict_proba([x])[0])}
    import torch
    t = float(SERVING.get("temperature", 1.0))
    ps = []
    with torch.no_grad():
        for tok, m in _state["models"]:
            enc = tok(x, truncation=True, max_length=int(SERVING.get("max_len", 128)), return_tensors="pt")
            ps.append(torch.softmax(m(**enc).logits / t, -1)[0])
    p = torch.stack(ps).mean(0).tolist()
    return {LABELS[i]: float(v) for i, v in enumerate(p)}


def loaded():
    return _state["sk"] is not None or bool(_state["models"])


@asynccontextmanager
async def lifespan(_app):
    load()
    log.info("model loaded: %s (%s)", SERVING.get("model_id", "none"), "ok" if loaded() else "missing")
    yield


app = FastAPI(title="Pashe Thakbo ML", docs_url=None, redoc_url=None, lifespan=lifespan)


class ClassifyIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


@app.get("/health")
def health():
    return {"status": "ok" if loaded() else "no_model", "model": SERVING.get("model_id"), "labels": LABELS, "threshold": THRESHOLD}


@app.post("/classify")
def classify(body: ClassifyIn):
    if not loaded():
        raise HTTPException(503, "model not loaded")
    scores = scores_for(prepare(body.text))
    label = max(scores, key=scores.get)
    conf = scores[label]
    action = "ask_or_show_cards" if (label == "unclear" or conf < THRESHOLD) else "confirm_with_user"
    return {"label": label, "confidence": round(conf, 4), "action": action, "model": SERVING.get("model_id"),
            "scores": {k: round(v, 4) for k, v in sorted(scores.items(), key=lambda kv: -kv[1])}}
