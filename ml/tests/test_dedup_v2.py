"""PREREG_v2 §2: no pair across train_v2 / val_v2 / test_v1 / test_v2 has char 2-4gram cosine > 0.9 (text-only check, no score)."""
import itertools

import pandas as pd
import pytest

from ml.train.gen_v2 import OUT_V2, PROC, TEST_V2, clean, cross_dup, groups, parse_array


def test_cross_dup_flags_near_copies_only():
    old = ["amar facebook id hack hoye gese password change", "someone made a fake account with my photos"]
    new = ["amar facebook id hack hoye gese password change!!", "my brother keeps fighting with me about money"]
    assert list(cross_dup(new, old)) == [True, False]
    assert list(cross_dup([], old)) == [] and list(cross_dup(new, [])) == [False, False]


def test_groups_join_near_copies_and_keep_others_apart():
    g = groups(["amar id hack hoye gese", "amar id hack hoye gese plz help", "ami bhoy pachchi kichu ekta hocche"])
    assert g[0] == g[1] and g[0] != g[2]


def test_parse_array_salvages_a_cut_off_reply():
    assert parse_array('ok ["a", "b"] done') == ["a", "b"]
    assert parse_array('```json\n["a b", "c \\"q\\" d", "cut') == ["a b", 'c "q" d']
    with pytest.raises(ValueError):
        parse_array("no array here")


def test_clean_keeps_zwnj_drops_zwsp():
    assert clean("ক‌খ​  গ") == "ক‌খ গ"


SPLITS = {"train_v2": OUT_V2 / "stage2_train.csv", "val_v2": OUT_V2 / "stage2_val.csv",
          "test_v1": PROC / "stage2_test.csv", "test_v2": TEST_V2}


@pytest.mark.skipif(not all(p.exists() for p in SPLITS.values()), reason="v2 splits not built yet")
def test_no_near_duplicate_crosses_v2_splits():
    texts = {k: [clean(t) for t in pd.read_csv(p).text_raw.astype(str)] for k, p in SPLITS.items()}
    for a, b in itertools.combinations(SPLITS, 2):
        if {a, b} == {"val_v2", "test_v1"}:
            continue  # both hold v1-era rows, deduplicated against each other in v1
        n = int(cross_dup(texts[a], texts[b]).sum())
        assert n == 0, f"{n} rows of {a} are near copies of {b}"


def test_judge_roles_follow_prereg_amendment(monkeypatch):
    """Mistral never judges; Nemotron (wrote no training row) is on every audit; per-writer stats are reported."""
    from ml.train import gen_v2 as g
    assert g.WRITERS["mx"] not in g.JUDGES and g.WRITERS[g.TEST_WRITER] not in g.JUDGES and g.JUDGE_INDEPENDENT in g.JUDGES
    assert g.JUDGE_INDEPENDENT not in {g.WRITERS[t] for t in ("mm", "gl", "ik")}
    assert g.WRITERS[g.TEST_WRITER] not in {g.WRITERS[t] for t in ("mm", "gl", "ik")}  # test writer wrote no training row
    rows = [{"text": "a", "label": "hacked", "source": "mm"}, {"text": "b", "label": "hacked", "source": "ik"},
            {"text": "c", "label": "unclear", "source": "ik"}]
    votes = {g.JUDGES[0]: ["hacked", "hacked", "stalking"], g.JUDGES[1]: ["hacked", "fake_profile", "unclear"]}
    monkeypatch.setattr(g, "judge", lambda texts, m, **kw: votes[m])
    kept, st = g.audited(rows)
    assert [r["text"] for r in kept] == ["a"]
    assert st["per_writer"]["ik"]["rows"] == 2 and st["per_writer"]["ik"]["dropped"] == 2
    assert st["per_writer"]["ik"][f"agree_rate_{g.JUDGES[0].split('/')[-1]}"] == 0.5


def test_seal_gate_fails_short_cells_and_out_of_range_medians():
    """PREREG_v2 §8 A5: the seal refuses a cell under quota or a class median outside 8-16 words."""
    from ml.train import gen_v2 as g
    ten = "w " * 10
    rows = [{"text_raw": ten, "label": lab, "lang": lang} for lab in g.LABELS for lang, n in g.TEST_PER_CLASS.items() for _ in range(n)]
    full = pd.DataFrame(rows)
    assert g.seal_gate(full) == []
    short = full.drop(full[(full.label == "hacked") & (full.lang == "bn")].index[:1])
    assert g.seal_gate(short) == ["hacked|bn 26 < 27"]
    long = full.assign(text_raw=lambda d: d.text_raw.where(d.label != "unclear", "w " * 20))
    assert g.seal_gate(long) == ["unclear median 20.0 words outside 8-16"]


def test_seal_gate_allows_sextortion_up_to_18_words_only():
    """PREREG_v2 §8 A7: sextortion's median may reach 18 words; every other class stays at 8-16."""
    from ml.train import gen_v2 as g
    rows = [{"text_raw": "w " * 10, "label": lab, "lang": lang} for lab in g.LABELS for lang, n in g.TEST_PER_CLASS.items() for _ in range(n)]
    full = pd.DataFrame(rows)
    longer = lambda lab, k: full.assign(text_raw=lambda d: d.text_raw.where(d.label != lab, "w " * k))
    assert g.seal_gate(longer("sextortion", 18)) == []
    assert g.seal_gate(longer("sextortion", 19)) == ["sextortion median 19.0 words outside 8-18"]
    assert g.seal_gate(longer("threats", 17)) == ["threats median 17.0 words outside 8-16"]
