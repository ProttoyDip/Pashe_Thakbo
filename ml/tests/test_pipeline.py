from pathlib import Path

import pandas as pd
import pytest

from ml.train.data import S1_LABELS, most_severe, strat_split
from ml.train.generate import LABELS, near_dup_mask, norm_key
from ml.train.preprocess import scrub, script

PROC = Path(__file__).resolve().parents[2] / "data" / "processed"
needs_data = pytest.mark.skipif(not (PROC / "stage2_train.csv").exists(), reason="run python -m ml.train.data first")


# ---- label mapping ----
def test_most_severe_order():
    assert most_severe(1, 1, 1) == "sexual"
    assert most_severe(0, 1, 1) == "threat"
    assert most_severe(0, 0, 1) == "harassment"
    assert most_severe(0, 0, 0) is None


def test_label_sets():
    assert len(LABELS) == 9 and "unclear" in LABELS
    assert S1_LABELS == ["sexual", "threat", "harassment", "neutral"]


# ---- PII scrub ----
@pytest.mark.parametrize("raw", ["01712345678", "+8801812345678", "8801912345678", "017-1234-5678", "০১৭১২৩৪৫৬৭৮"])
def test_scrub_phone(raw):
    assert scrub(f"call {raw} now") == "call <phone> now"


def test_scrub_email_url_handle():
    s = scrub("mail a.b+c@mail.example.com see https://x.co/a and www.y.com @some_user")
    assert "<email>" in s and s.count("<url>") == 2 and "<user>" in s and "@" not in s


def test_scrub_keeps_normal_numbers():
    assert scrub("20 hajar taka, 24 ghonta") == "20 hajar taka, 24 ghonta"


def test_script():
    assert script("আমার আইডি") == "bn"
    assert script("amar id hack") == "latin"


# ---- dedup ----
def test_norm_key_and_near_dup():
    assert norm_key("Amar  ID, hack!") == norm_key("amar id hack")
    keep = near_dup_mask(["amar id hack hoye gese", "amar id hack hoye gese!", "keu amar basha post korse"])
    assert keep.tolist() == [True, False, True]


# ---- splits ----
def test_strat_split_stratifies():
    df = pd.DataFrame({"text": [f"t{i}" for i in range(200)], "label": ["a", "b"] * 100, "lang": ["bn"] * 100 + ["en"] * 100})
    a, b = strat_split(df, 0.15)
    assert len(set(a.index) & set(b.index)) == 0 and len(a) + len(b) == 200
    for _, g in b.groupby(["label", "lang"]):
        assert 6 <= len(g) <= 9  # ~15% of each 50-row cell


@needs_data
def test_no_overlap_train_val_test():
    tr, va, te = (pd.read_csv(PROC / f"stage2_{s}.csv") for s in ("train", "val", "test"))
    k = lambda d: set(d.text_raw.map(norm_key))
    assert not (k(tr) & k(va)) and not (k(tr) & k(te)) and not (k(va) & k(te))


@needs_data
def test_generator_separation():
    tr = pd.read_csv(PROC / "stage2_train.csv")
    assert set(tr.source) == {"opus"}  # no nv or team row in train


@needs_data
def test_all_labels_present_in_each_split():
    for s in ("train", "val", "test"):
        assert set(pd.read_csv(PROC / f"stage2_{s}.csv").label) == set(LABELS)


@needs_data
def test_stage1_labels():
    d = pd.read_csv(PROC / "stage1_train.csv", usecols=["label", "lang"])
    assert set(d.label) <= set(S1_LABELS)
    assert (d.lang == "banglish").mean() >= 0.24
