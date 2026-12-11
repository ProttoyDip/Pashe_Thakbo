"""The draft law library v2 builder: every kept row is backed by the official text (scripts/build_law_library.py)."""
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import build_law_library as B  # noqa: E402

LAW = sorted((ROOT / "data" / "legal").glob("*.md"))
pytestmark = pytest.mark.skipif(not LAW, reason="official law file not present")


@pytest.fixture(scope="module")
def rows():
    return B.build(B.load(LAW))  # build() asserts the quote / summary / penalty rules itself


def test_every_kept_quote_is_in_the_official_section(rows):
    acts = B.load(LAW)
    for r in (r for r in rows if r["keep"]):
        text = " ".join(B.clean(B.sections(acts[r["act"]]["text"])[r["sec"]][1]).split())
        for part in r["quote"].split("…"):
            assert part.strip() in text, (r["code"], r["label"], part)


def test_every_type_has_rows_and_procedure_is_shared(rows):
    for g in B.GROUPS:
        assert any(r["code"] == g and r["keep"] for r in rows), g
    sql = B.law_rows(rows)
    assert all(r["review_status"] == "needs_human_review" for r in sql)
    assert all(r["abuse_code"] is None for r in sql if r["kind"] in ("procedure", "referral"))
    assert len({r["id"] for r in sql}) == len(sql)  # ids are stable and unique, so the migration is idempotent


def test_cross_reference_does_not_split_a_clause():
    assert B.clauses("(৩) যদি কোনো ব্যক্তি উপ-ধারা (১) এর অধীন অপরাধ করেন। (৪) পরের") == [
        "(৩) যদি কোনো ব্যক্তি উপ-ধারা (১) এর অধীন অপরাধ করেন।", "(৪) পরের"]
