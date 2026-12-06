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
