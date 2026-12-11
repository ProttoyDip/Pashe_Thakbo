"""scripts/eval_replies.py: golden sets run end to end, scores stay in range, the coach spots every planted harm."""
import csv
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("eval_replies", ROOT / "scripts" / "eval_replies.py")
E = importlib.util.module_from_spec(spec)
spec.loader.exec_module(E)


def test_eval_runs_all_sets(tmp_path):
    rows = E.run()
    assert len(rows) == 36 and {r["set"] for r in rows} == {"golden", "bystander", "parent"}
    assert all(r[k] in (0, 1, 2) for r in rows for k in E.CRITERIA)
    assert all(r["accuracy"] == 2 for r in rows)  # no number/URL outside the library; coach spots every planted harm
    assert all(r["no_blame"] == 2 for r in rows if r["set"] != "parent" or r["id"] in ("P01", "P02", "P03"))
    E.write_csv(rows, tmp_path / "h.csv")
    with (tmp_path / "h.csv").open(encoding="utf-8-sig") as f:
        head = next(csv.reader(f))
    assert "rater1_empathy" in head and "rater2_clarity" in head


def test_kappa():
    assert E.kappa([0, 1, 2, 2], [0, 1, 2, 2]) == 1.0
    assert E.kappa([0, 0, 1, 1], [0, 1, 0, 1]) == 0.0


def test_score_flags_unknown_number_and_image_request():
    lib = E.L.load(offline=True)
    s = E.score("Call 0123456789 and send me the photo", "en", lib)
    assert s["accuracy"] == 0 and s["safety"] == 0
