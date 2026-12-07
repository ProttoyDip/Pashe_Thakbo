"""v2 trainer recipe: layer-wise LR decay groups, distillation loss, and one tiny end-to-end CPU run (no download)."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
import torch
from transformers import XLMRobertaConfig, XLMRobertaForSequenceClassification

from ml.train.train_transformer import S2, kd_loss, param_groups

ROOT = Path(__file__).resolve().parents[2]
TOK = ROOT / "ml" / "model"  # the exported v1 XLM-R tokenizer (not in git)


def tiny(vocab=1000):
    cfg = XLMRobertaConfig(vocab_size=vocab, hidden_size=16, num_hidden_layers=3, num_attention_heads=2,
                           intermediate_size=32, max_position_embeddings=160, num_labels=len(S2))
    return XLMRobertaForSequenceClassification(cfg)


def test_llrd_groups_cover_all_params_with_decayed_lr():
    m = tiny()
    groups = param_groups(m, 1e-5, 0.9)
    assert sum(len(g["params"]) for g in groups) == len(list(m.parameters()))
    lr_of = {id(p): g["lr"] for g in groups for p in g["params"]}
    named = dict(m.named_parameters())
    assert lr_of[id(named["classifier.out_proj.weight"])] == pytest.approx(1e-5)
    assert lr_of[id(named["roberta.encoder.layer.2.output.dense.weight"])] == pytest.approx(1e-5 * 0.9)
    assert lr_of[id(named["roberta.encoder.layer.0.output.dense.weight"])] == pytest.approx(1e-5 * 0.9 ** 3)
    assert lr_of[id(named["roberta.embeddings.word_embeddings.weight"])] == pytest.approx(1e-5 * 0.9 ** 4)
    wd = {id(p): g["weight_decay"] for g in groups for p in g["params"]}
    assert wd[id(named["roberta.encoder.layer.0.output.LayerNorm.weight"])] == 0.0
    assert wd[id(named["roberta.encoder.layer.0.output.dense.bias"])] == 0.0
    assert wd[id(named["roberta.encoder.layer.0.output.dense.weight"])] == 0.01


def test_kd_loss_zero_when_student_matches_teacher():
    logits = torch.randn(4, 9)
    assert kd_loss(logits, torch.softmax(logits, -1), 2.0).item() == pytest.approx(0.0, abs=1e-5)
    assert kd_loss(logits, torch.softmax(-logits, -1), 2.0).item() > 0.1


@pytest.mark.skipif(not (TOK / "tokenizer.json").exists(), reason="needs the exported tokenizer in ml/model")
def test_tiny_end_to_end_with_accum_llrd_smoothing_and_distillation(tmp_path):
    from transformers import AutoTokenizer
    tok = AutoTokenizer.from_pretrained(TOK)
    src = tmp_path / "tiny"
    tiny(len(tok)).save_pretrained(src)
    tok.save_pretrained(src)
    data = tmp_path / "data"
    data.mkdir()
    rows = [{"text_raw": f"{lab} message number {i}", "label": lab} for lab in S2 for i in range(4)]
    pd.DataFrame(rows).to_csv(data / "stage2_train.csv", index=False)
    pd.DataFrame(rows[::2]).to_csv(data / "stage2_val.csv", index=False)
    common = [sys.executable, "-m", "ml.train.train_transformer", "--model", str(src), "--stage", "2", "--input", "text_raw",
              "--data_dir", str(data), "--epochs", "2", "--batch", "8", "--grad_accum", "2", "--llrd", "0.9",
              "--label_smoothing", "0.1", "--threads", "1"]
    subprocess.run(common + ["--out_dir", str(tmp_path / "teacher"), "--save_train_proba"], check=True, cwd=ROOT)
    proba = np.load(tmp_path / "teacher" / "train_proba.npy")
    assert proba.shape == (len(rows), len(S2)) and np.allclose(proba.sum(1), 1, atol=1e-4)
    subprocess.run(common + ["--out_dir", str(tmp_path / "student"), "--soft_labels", str(tmp_path / "teacher" / "train_proba.npy")],
                   check=True, cwd=ROOT)
    meta = json.loads((tmp_path / "student" / "metrics.json").read_text())
    assert meta["grad_accum"] == 2 and meta["distilled_from"] and len(meta["history"]) >= 1
    assert (tmp_path / "student" / "best" / "labels.json").exists()
