import numpy as np
import pandas as pd
import pytest

from ml.train import select_winner as sw
from ml.train import v2_candidates as vc
from ml.train.generate import LABELS


def onehot_noisy(y, acc, rng):
    """Probabilities whose argmax is right on a fraction `acc` of rows."""
    idx = np.array([LABELS.index(l) for l in y])
    wrong = rng.random(len(y)) > acc
    idx[wrong] = (idx[wrong] + 1) % len(LABELS)
    p = np.full((len(y), len(LABELS)), 0.02)
    p[np.arange(len(y)), idx] = 1 - 0.02 * (len(LABELS) - 1)
    return p


@pytest.fixture
def fake(tmp_path, monkeypatch):
    rng = np.random.default_rng(0)
    v2 = tmp_path / "v2"
    v2.mkdir()
    va = pd.DataFrame({"label": LABELS * 20, "text_raw": "a b", "lang": (["bn", "banglish", "en"] * 60)[:180], "source": "mm"})
    tr = pd.DataFrame({"label": LABELS * 10, "text_raw": "c d"})
    va.to_csv(v2 / "stage2_val.csv", index=False)
    tr.to_csv(v2 / "stage2_train.csv", index=False)
    kag = tmp_path / "kag"
    for mid, accs in {"V2A": {13: 0.70, 42: 0.72, 2026: 0.71}, "V2B": {13: 0.90, 42: 0.80, 2026: 0.85}}.items():
        vd = kag / mid / "results" / f"{mid}_text_raw"
        vd.mkdir(parents=True)
        for s, acc in accs.items():
            np.save(vd / f"val_proba_s{s}.npy", onehot_noisy(va.label, acc, rng))
            np.save(vd / f"train_proba_s{s}.npy", onehot_noisy(tr.label, 0.95, rng))
    m4 = kag / "M4" / "results" / "M4_text_raw"  # a v1 model: its 474-row proba must not be scored on val_v2
    m4.mkdir(parents=True)
    np.save(m4 / "val_proba_s42.npy", np.full((474, len(LABELS)), 1 / len(LABELS)))
    monkeypatch.setattr(vc, "V2", v2)
    monkeypatch.setattr(vc, "OUT", tmp_path / "out")
    monkeypatch.setattr(sw, "KAG", kag)
    monkeypatch.setattr(sw, "ROOTS", {"kaggle-gpu": kag, "laptop-cpu": tmp_path / "cpu"})
    return va, tr, v2


def test_ensemble_picks_best_runs_and_writes_aligned_teacher(fake):
    va, tr, v2 = fake
    C = vc.ensemble()
    assert C["k"] in (2, 3)
    ranked = sorted(C["run_scores"], key=C["run_scores"].get, reverse=True)
    assert C["members"] == ranked[:C["k"]]  # the top-k runs by individual val macro-F1
    assert all(m.startswith("V2B_") for m in C["members"][:2])  # B runs (~0.8-0.9) beat A runs (~0.7)
    tp = np.load(v2 / "teacher_train_proba.npy")
    assert tp.shape == (len(tr), len(LABELS)) and tp.dtype == np.float32
    assert np.allclose(tp.sum(1), 1, atol=1e-3)
    assert C["teacher"]["source"] in ("C", "B (V2B_s13)")


def test_transformer_runs_only_scores_the_requested_models(fake):
    va, _, _ = fake
    rows = sw.transformer_runs(va, only=("V2A",))  # without the filter the 474-row M4 proba would raise
    assert {r["model"] for r in rows} == {"V2A"}
    assert rows[0]["hf"] == "FacebookAI/xlm-roberta-base" and rows[0]["seeds"] == [13, 2026, 42]


def test_near_pairs_counts_only_close_copies():
    from ml.train.v2_report import near_pairs
    a = ["amar account hack hoye geche please help", "keu amar chobi edit kore post korche"]
    b = ["amar account hack hoye geche please help!!", "a completely different message about the weather"]
    assert near_pairs(a, b) == (1, 1)
    assert near_pairs(b, b, same=True) == (0, 0)  # no self-pairs


def test_temperature_fit_cools_overconfident_probs():
    from ml.train.v2_report import fit_t, logit_mean
    rng = np.random.default_rng(1)
    y = LABELS * 30
    p = onehot_noisy(y, 0.7, rng)  # 0.84 confidence on every row, right on only ~70%
    t, pc = fit_t(p, y)
    assert t > 1 and pc.max(1).mean() < p.max(1).mean()
    assert np.allclose(pc.sum(1), 1) and np.allclose(logit_mean([p, p]), p, atol=1e-6)
