"""Serving contract of ml/app.py: threshold from file, unclear -> ask_or_show_cards, model id returned, same scrub as training."""
import importlib
import json
import pickle

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

from ml.train.generate import LABELS
from ml.train.preprocess import scrub


def load_app(tmp_path, monkeypatch, threshold):
    texts = [f"{l} {l} word{i}" for l in LABELS for i in range(5)]
    m = make_pipeline(TfidfVectorizer(), LogisticRegression(max_iter=1000)).fit(texts, [l for l in LABELS for _ in range(5)])
    pickle.dump(m, open(tmp_path / "model.pkl", "wb"))
    (tmp_path / "labels.json").write_text(json.dumps(LABELS))
    (tmp_path / "threshold.json").write_text(json.dumps({"threshold": threshold, "precision": 0.9, "coverage": 0.5}))
    (tmp_path / "serving.json").write_text(json.dumps({"model_id": "M_test", "input": "text_raw", "max_len": 128}))
    monkeypatch.setenv("MODEL_DIR", str(tmp_path))
    import ml.app
    app = importlib.reload(ml.app)
    app.load()
    return app


def test_threshold_unclear_and_model_id(tmp_path, monkeypatch):
    app = load_app(tmp_path, monkeypatch, threshold=0.0)
    assert app.THRESHOLD == 0.0 and app.health()["status"] == "ok" and app.health()["labels"] == LABELS
    r = app.classify(app.ClassifyIn(text="hacked hacked"))
    assert r["label"] == "hacked" and r["action"] == "confirm_with_user" and r["model"] == "M_test"
    assert set(r["scores"]) == set(LABELS)
    assert app.classify(app.ClassifyIn(text="unclear unclear"))["action"] == "ask_or_show_cards"

    app = load_app(tmp_path, monkeypatch, threshold=1.01)  # nothing clears the threshold -> always ask
    assert app.classify(app.ClassifyIn(text="hacked hacked"))["action"] == "ask_or_show_cards"


def test_serving_preprocessing_matches_training(tmp_path, monkeypatch):
    app = load_app(tmp_path, monkeypatch, threshold=0.5)
    t = "call me on 01712345678 or mail a.b@example.com"  # fictional
    assert app.prepare(t) == scrub(t)  # text_raw: the trainer's scrub, nothing else


def test_transformer_ensemble_int8_and_temperature(tmp_path, monkeypatch):
    """serving.json members + quantize + temperature: scores = mean over members of softmax(int8 logits / T)."""
    import pytest
    import torch
    from pathlib import Path
    tok_dir = Path(__file__).resolve().parents[2] / "ml" / "model"
    if not (tok_dir / "tokenizer.json").exists():
        pytest.skip("needs the exported tokenizer in ml/model")
    from transformers import AutoTokenizer, XLMRobertaConfig, XLMRobertaForSequenceClassification
    tok = AutoTokenizer.from_pretrained(tok_dir)
    for i, sub in enumerate(("a", "b")):
        torch.manual_seed(i)
        cfg = XLMRobertaConfig(vocab_size=len(tok), hidden_size=16, num_hidden_layers=1, num_attention_heads=2,
                               intermediate_size=32, max_position_embeddings=160, num_labels=len(LABELS))
        XLMRobertaForSequenceClassification(cfg).save_pretrained(tmp_path / sub)
        tok.save_pretrained(tmp_path / sub)
    (tmp_path / "config.json").write_text("{}")  # marks a transformer model dir
    (tmp_path / "labels.json").write_text(json.dumps(LABELS))
    (tmp_path / "threshold.json").write_text(json.dumps({"threshold": 0.5}))
    (tmp_path / "serving.json").write_text(json.dumps({"model_id": "E", "input": "text_raw", "max_len": 128,
                                                       "members": ["a", "b"], "quantize": "int8", "temperature": 2.0}))
    monkeypatch.setenv("MODEL_DIR", str(tmp_path))
    import ml.app
    app = importlib.reload(ml.app)
    app.load()
    assert len(app._state["models"]) == 2
    _, m0 = app._state["models"][0]
    assert any("quantized" in type(mod).__module__ for mod in m0.modules())
    x = "amar id hack hoye gese"
    want = []
    for t, m in app._state["models"]:
        with torch.no_grad():
            want.append(torch.softmax(m(**t(x, return_tensors="pt")).logits / 2.0, -1)[0])
    got = app.scores_for(x)
    assert abs(sum(got.values()) - 1) < 1e-5
    assert torch.allclose(torch.tensor([got[l] for l in LABELS]), torch.stack(want).mean(0), atol=1e-6)
