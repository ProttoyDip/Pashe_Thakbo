"""library.py must read the old schema (current Supabase) and library v2 (kind, age_band, review_status, null abuse_code)."""
import pytest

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


# ---- links in the library (2026_12_12_links_to_library.sql) ----------------------------------------------------------
def _lib_with(rows=(), hidden=()):
    from api import modes
    lib = modes.L.load(offline=True)
    return {**lib, "sources": list(lib["sources"]) + list(rows), "hidden_sources": set(hidden)}


def test_link_live_row_wins():
    from api import modes
    sid = modes.link_id("report:whatsapp")
    ln = modes.link(_lib_with([{"id": sid, "title": "WA", "url": "https://faq.whatsapp.com/x", "last_checked": "2026-12-13"}]),
                    "report:whatsapp")
    assert ln == {"authority": "WA", "url": "https://faq.whatsapp.com/x", "status": "general", "checkedOn": "2026-12-13"}


def test_link_inactive_row_shows_not_verified_never_fallback():
    from api import modes
    ln = modes.link(_lib_with(hidden=[modes.link_id("report:whatsapp")]), "report:whatsapp")
    assert ln["url"] is None and ln["status"] == "under_review" and ln["checkedOn"] is None


@pytest.mark.parametrize("url", [None, ""])
def test_link_row_without_url_shows_not_verified_never_fallback(url):
    from api import modes
    sid = modes.link_id("report:whatsapp")
    ln = modes.link(_lib_with([{"id": sid, "title": "WA", "url": url, "last_checked": "2026-12-13"}]), "report:whatsapp")
    assert ln["url"] is None and ln["status"] == "under_review"


def test_link_rejected_or_inactive_row_shows_not_verified(monkeypatch):
    from api import modes
    rows = {t: L.load(offline=True)[t] for t in L.TABLES}
    rej, off = modes.link_id("report:whatsapp"), modes.link_id("report:youtube")
    rows["sources"] = rows["sources"] + [
        {"id": rej, "title": "WA", "url": "https://faq.whatsapp.com/x", "is_active": True, "review_status": "rejected"},
        {"id": off, "title": "YT", "url": "https://support.google.com/youtube/x", "is_active": False}]
    monkeypatch.setattr(L, "_cache", {})
    monkeypatch.setattr(L, "_live", lambda: rows)
    lib = L.load(offline=False)
    assert lib["origin"] == "supabase"
    for key in ("report:whatsapp", "report:youtube"):
        ln = modes.link(lib, key)
        assert ln["url"] is None and ln["status"] == "under_review", key


def test_link_offline_fallback_only_for_checked():
    from api import modes
    lib = _lib_with()
    assert modes.link(lib, "report:whatsapp")["url"] == modes.LINKS["report:whatsapp"][2]
    assert modes.link(lib, "report:instagram")["url"] is None  # never confirmed: no link in any mode


def test_hidden_sources_from_load(monkeypatch, tmp_path):
    import json
    from api import library as L
    for t in L.TABLES:
        rows = json.loads((L.SEED / f"{t}.json").read_text("utf-8"))
        if t == "sources":
            rows.append({"id": "off-1", "title": "x", "url": "https://x", "is_active": False})
        (tmp_path / f"{t}.json").write_text(json.dumps(rows), "utf-8")
    monkeypatch.setattr(L, "SEED", tmp_path)
    monkeypatch.setattr(L, "_cache", {})
    lib = L.load(offline=True)
    assert "off-1" in lib["hidden_sources"] and all(s["id"] != "off-1" for s in lib["sources"])


def test_device_safety_and_report_pack_hide_inactive_links():
    from api import modes
    lib = _lib_with(hidden=[modes.link_id(modes.NNEDV), modes.link_id("report:facebook:fake_profile")])
    d = modes.device_safety(lib, "android", "hacked")
    assert d["safetyFirst"]["source"]["url"] is None and d["steps"][0]["status"] == "under_review"
    fb = modes.report_pack(lib, "fake_profile", ["facebook"], [], "adult")[0]
    assert fb["sourceUrl"] is None and fb["formUrl"] is None and fb["status"] == "under_review"


ROOT = __import__("pathlib").Path(__file__).resolve().parents[2]


def test_links_sql_matches_registry():
    import importlib.util
    from api import modes
    spec = importlib.util.spec_from_file_location("ltl", ROOT / "scripts" / "links_to_library.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    up, down = m.build()
    assert up.count("insert into public.sources") == len(modes.LINKS) and up.strip().startswith("-- APPLIED 2026-12-12")
    assert up.count("begin;") == 1 and up.count("commit;") == 1 and "on conflict (id) do update" in up
    assert all(modes.link_id(k) in up and modes.link_id(k) in down for k in modes.LINKS)
    assert up == (ROOT / "db" / "migrations" / "2026_12_12_links_to_library.sql").read_text("utf-8")  # committed file is current
    # F6: a re-run never overwrites a reviewer's is_active / review_status
    assert all("is_active = excluded" not in c and "review_status = excluded" not in c for c in up.split("on conflict")[1:])
    # F2: the header counts are the rows written; the APPLIED line survives a re-run
    assert up.splitlines()[0] == m.APPLIED and f"({up.count('insert into public.sources')} links written, " in up
    active = up.count("true, 'needs_human_review')")
    assert active == sum(1 for *_, c in modes.LINKS.values() if c) and f"{active} active on insert" in up
    assert "delete from public.sources;" not in down  # never rewrite the table: other rows are FK targets


def test_stale_library_is_served_at_once_and_refreshed_in_the_background(monkeypatch):
    import time
    rows = {t: L.load(offline=True)[t] for t in L.TABLES}
    stale = {"origin": "seed"}
    monkeypatch.setattr(L, "_cache", {False: {"until": 0, "lib": stale}})

    def slow():
        time.sleep(0.5)  # a dead network: no visitor may wait on this
        return rows
    monkeypatch.setattr(L, "_live", slow)
    t = time.time()
    assert L.load(offline=False) is stale and time.time() - t < 0.2
    for _ in range(50):
        if L._cache[False]["lib"] is not stale:
            break
        time.sleep(0.05)
    assert L._cache[False]["lib"]["origin"] == "supabase"
