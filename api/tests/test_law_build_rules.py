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
