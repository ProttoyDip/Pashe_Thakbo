"""build_law_library.build() stops on a broken row with BuildError, also under python -O (no law file needed)."""
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import build_law_library as B  # noqa: E402

# one mapping whose penalty term is not in the section text: the build must refuse to write it
FAKE = """
import build_law_library as B
B.MAPPINGS = [B.M("threats", 1710, "25", "25", "ev", en="Threats are a crime.", bn="হুমকি অপরাধ।", pen=("not in text",))]
B.sections = lambda text: {"25": ("heading", "the ev words of the section")}
B.penalty = lambda cls, ev, terms: None
acts = {1710: {"url": "https://bdlaws.minlaw.gov.bd/act-1710.html", "text": "x"}}
"""


def test_missing_penalty_stops_the_build(monkeypatch):
    ns = {}
    monkeypatch.setattr(B, "MAPPINGS", B.MAPPINGS)  # restored after the fake replaces them
    monkeypatch.setattr(B, "sections", B.sections)
    monkeypatch.setattr(B, "penalty", B.penalty)
    exec(FAKE, ns)
    with pytest.raises(B.BuildError, match="penalty"):
        ns["B"].build(ns["acts"])


def test_missing_penalty_stops_the_build_under_python_O():
    code = FAKE + "\ntry:\n    B.build(acts)\nexcept B.BuildError:\n    raise SystemExit(3)\n"
    r = subprocess.run([sys.executable, "-O", "-c", code], cwd=ROOT / "scripts", capture_output=True, text=True,
                       env={"PYTHONIOENCODING": "utf-8", "SYSTEMROOT": __import__("os").environ.get("SYSTEMROOT", "")})
    assert r.returncode == 3, r.stderr


def test_rollback_refuses_when_rows_changed_unless_forced():
    applied = (ROOT / "db" / "migrations" / "2026_12_12_library_v2.sql").read_text("utf-8")
    assert applied.startswith("-- APPLIED")  # the record of what ran; the builder never rewrites it
    made = B.made_by(applied)
    assert len(made["laws"]) == 62 and "d38f51b1-f20f-5693-b6ba-08251f53bc0a" in made["laws"]
    down = B.rollback(applied)
    assert down == (ROOT / "db" / "migrations" / "2026_12_12_library_v2_rollback.sql").read_text("utf-8")  # file is current
    head, body = down.split("\nbegin;\n", 1)
    assert "WARNING" in head and "set_config('pashe.force_rollback', 'on', true)" in head
    check = body.index("rollback refused")
    assert check < body.index("delete from public.laws;") and check < body.index("drop column")  # before any change
    for t in ("laws", "steps", "services", "sources"):
        assert f"rollback refused: % {t} rows changed" in body and f"from public.{t}{B.SUFFIX} b" in body
    assert all(i in body for ids in made.values() for i in ids)  # rows library_v2 made are not counted as changes
    assert "\nbegin;\n" not in body and down.count("\ncommit;") == 1
