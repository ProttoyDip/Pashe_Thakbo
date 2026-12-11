"""library.py must read the old schema (current Supabase) and library v2 (kind, age_band, review_status, null abuse_code)."""
from api import library as L

SRC = {"id": "s1", "title": "Act", "publisher": "bdlaws", "url": "https://bdlaws.minlaw.gov.bd/x", "last_checked": "2026-12-12",
       "checked_by": "t"}
TYPES = [{"code": c, "name_bn": c, "name_en": c, "card_order": i} for i, c in enumerate(("sextortion", "hacked"), 1)]
STEP = {"id": "st1", "abuse_code": "hacked", "audience": "both", "age_band": "any", "step_order": 1,
        "text_bn": "ক", "text_en": "a", "source_id": None}


def lib(laws, steps):
    return {"sources": [SRC], "abuse_types": TYPES, "laws": laws, "steps": steps, "services": []}


def old_law(i, code):  # old schema: no kind / age_band / review_status; procedure rows used abuse_code 'procedure'
    return {"id": i, "abuse_code": code, "law_name": "Act", "section": "1", "summary_bn": "ক", "summary_en": "a",
            "max_penalty": None, "source_id": "s1"}


def test_old_schema():
    lb = lib([old_law("l1", "hacked"), old_law("p1", "procedure")], [STEP])
    for code in ("hacked", "sextortion"):
        p = L.plan(lb, code, "self", "adult")
        assert [x["id"] for x in p["procedure"]] == ["p1"] and p["procedure"][0]["abuseCode"] is None
    p = L.plan(lb, "hacked", "self", "adult")
    assert [x["id"] for x in p["laws"]] == ["l1"] and p["laws"][0]["kind"] == "offence" and p["laws"][0]["ageBand"] == "any"
    assert p["steps"][0]["status"] == "missing_source" and p["steps"][0]["reviewStatus"] is None
    e = {x["id"]: x for x in L.entries(lb)}
    assert e["law-p1"]["topicIds"] == [] and e["law-p1"]["categoryId"] == "reporting"


def test_new_schema():
    laws = [dict(old_law("l1", "hacked"), kind="offence", age_band="any", quote_en="whoever …", review_status="needs_human_review"),
            dict(old_law("l2", "hacked"), kind="offence", age_band="under18"),
            dict(old_law("n1", "hacked"), kind="note"),
            dict(old_law("p1", None), kind="procedure"),
            dict(old_law("t1", None), kind="referral")]
    lb = lib(laws, [dict(STEP, review_status="needs_human_review")])
    adult, minor = L.plan(lb, "hacked", "self", "adult"), L.plan(lb, "hacked", "self", "under18")
    assert [x["id"] for x in adult["laws"]] == ["l1"] and [x["id"] for x in minor["laws"]] == ["l1", "l2"]
    assert adult["laws"][0]["quote"] == {"bn": None, "en": "whoever …"} and adult["laws"][0]["reviewStatus"] == "needs_human_review"
    assert [x["id"] for x in L.plan(lb, "sextortion", "self", "adult")["procedure"]] == ["p1"]
    s = adult["steps"][0]
    assert s["status"] == "under_review" and s["reviewStatus"] == "needs_human_review"  # shown, not hidden
    e = {x["id"]: x for x in L.entries(lb)}
    assert e["law-l2"]["audience"] == "under18" and e["law-t1"]["topicIds"] == []


def test_seed_emergency_rows_never_hidden():
    lb = L.load(offline=True)
    by = {s["contact"]: s for s in lb["services"]}
    for n in ("999", "109", "1098", "01320000888", "16699", "01320010146", "01320046470"):
        assert L.service(lb, by[n])["status"] == "general", n
    for r in lb["steps"]:
        if any(k in r["text_en"] for k in ("PCSW", "01320000888", "999", "109", "1098")):
            assert L.step(lb, r)["status"] != "missing_source", r["id"]


def test_bump_allowlist_matches_count_events():
    import re
    from pathlib import Path
    sql = (Path(__file__).resolve().parents[2] / "db" / "migrations" / "20261208_bump_allowlist.sql").read_text("utf-8")
    body = sql.split("commit;")[0]  # ignore the commented rollback
    lists = re.findall(r"in \(([^)]*)\)", body)
    assert len(lists) == 2
    for x in lists:
        assert set(re.findall(r"'(\w+)'", x)) == L.COUNT_EVENTS | {"visit"}
    assert all(len(e) <= 32 for e in L.COUNT_EVENTS)


def test_approve_rows_sql():
    import sys
    from pathlib import Path
    import pytest
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
    import approve_rows as A
    lb = A.seed()
    law, step = lb["laws"][0]["id"], lb["steps"][0]["id"]
    sql = A.build_sql([{"id": law, "decision": "rejected", "reviewer": "R", "note": "quote\nwrong; drop table x"},
                       {"id": step, "decision": "Approved", "reviewer": "R", "note": ""},
                       {"id": "", "decision": "", "reviewer": "", "note": ""}], lb, "2026_12_14")
    assert f"update public.laws set review_status = 'rejected', is_active = false where id in ('{law}');" in sql
    assert f"update public.steps set review_status = 'approved' where id in ('{step}');" in sql
    assert sql.count("begin;") == 1 and sql.rstrip().endswith("commit;")
    assert "-- " + law + " rejected by R: quote wrong; drop table x" in sql  # notes stay inside one comment line
    for bad in ({"id": "x'; drop", "decision": "approved", "reviewer": "R"},
                {"id": law, "decision": "maybe", "reviewer": "R"},
                {"id": law, "decision": "rejected", "reviewer": "R", "note": ""},
                {"id": law, "decision": "approved", "reviewer": ""}):
        with pytest.raises(ValueError):
            A.build_sql([bad], lb, "2026_12_14")
    with pytest.raises(ValueError):  # the same id twice
        A.build_sql([{"id": law, "decision": "approved", "reviewer": "R"}] * 2, lb, "2026_12_14")


def test_rejected_rows_hidden(tmp_path, monkeypatch):
    import json
    data = lib([dict(old_law("l1", "hacked"), review_status="rejected"), old_law("l2", "hacked")],
               [dict(STEP, review_status="rejected"), dict(STEP, id="st2")])
    for t in L.TABLES:
        (tmp_path / f"{t}.json").write_text(json.dumps(data[t]), "utf-8")
    monkeypatch.setattr(L, "SEED", tmp_path)
    monkeypatch.setattr(L, "_cache", {})
    lb = L.load(offline=True)
    assert [r["id"] for r in lb["laws"]] == ["l2"] and [r["id"] for r in lb["steps"]] == ["st2"]
