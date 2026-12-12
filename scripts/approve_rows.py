"""Turn the law reviewer's decisions into a migration. Never touches the database itself.

  python scripts/approve_rows.py --template review.csv     # every row still needs_human_review, the 9 priority rows first
  python scripts/approve_rows.py review.csv [--date 2026_12_14]
      -> db/migrations/<date>_library_review.sql  (the project lead applies it by hand)

CSV columns used: id, decision (approved | rejected), reviewer, note. Other columns (the template's context) are ignored.
approved -> review_status 'approved'. rejected -> review_status 'rejected' and, on laws and services, is_active false
(steps have no is_active; the gateway hides rejected rows on every table). One transaction; it stops if any id is
missing in the live table, so a stale CSV cannot half-apply. See docs/REVIEW_GUIDE.md.
"""
import csv
import datetime
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "db" / "seed"
TABLES = ("laws", "steps", "services")
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
# the 9 summaries that depend on a condition or an interpretation (docs/LIBRARY_REVIEW.md, "Summaries for a lawyer")
PRIORITY = ["e62c69ce-8ad0-5b7c-97f4-d7e716c3c535",  # threats   WCRP 2000 s9ক (background note)
            "ba55952d-4cda-5f16-a70a-7c3909a06d48",  # deepfake  Pornography Control Act 2012 s8(2)
            "f87984d9-3b54-5ab3-b10b-d4075f753752",  # fake_profile Cyber Security Act 2026 s21
            "ecc2a99e-216a-54e9-9ca0-3148505a2b2f",  # stalking  Domestic Violence Act 2010 s3(খ)(আ)
            "ae79626f-bf65-5001-a51c-bc4adee280d7",  # stalking  Domestic Violence Act 2010 s11
            "ece709b4-e846-581f-9149-823350646eaf",  # stalking  Domestic Violence Act 2010 s14(ঘ)
            "4c41a98a-a5a8-504d-89ec-3e7fc1eb81fc",  # stalking  Cyber Security Act 2026 s25
            "8270b99c-e46d-509e-8836-34d6c3cbe38e",  # doxxing   Cyber Security Act 2026 s25
            "8bcfff29-26f1-53c3-81cf-662dfc3da648"]  # trafficking Human Trafficking Act 2012 s6 (referral)


def seed() -> dict:
    return {t: [r for r in json.loads((SEED / f"{t}.json").read_text("utf-8")) if r.get("is_active", True)] for t in TABLES}


def table_of(lib: dict) -> dict:
    return {r["id"]: t for t in TABLES for r in lib[t]}


def one_line(s: str) -> str:
    return " ".join((s or "").split())[:200]


def read_csv(path: Path) -> list:
    with path.open(encoding="utf-8-sig", newline="") as f:
        return [{k.strip().lower(): (v or "").strip() for k, v in r.items() if k} for r in csv.DictReader(f)]


def build_sql(rows: list, lib: dict, date: str) -> str:
    where = table_of(lib)
    errs, seen, plan = [], set(), {(t, d): [] for t in TABLES for d in ("approved", "rejected")}
    for i, r in enumerate(rows, 2):  # line 1 is the header
        rid, d = r.get("id", "").lower(), r.get("decision", "").lower()
        if not d:
            continue  # template line not reviewed yet
        bad = []
        if not UUID.match(rid):
            bad.append("id is not a row id")
        elif rid not in where:
            bad.append(f"id {rid} is not an active laws/steps/services row")
        elif rid in seen:
            bad.append(f"id {rid} appears twice")
        if d not in ("approved", "rejected"):
            bad.append("decision must be approved or rejected")
        if not r.get("reviewer"):
            bad.append("reviewer is empty")
        if d == "rejected" and not r.get("note"):
            bad.append("a rejection needs a note (what is wrong)")
        if bad:
            errs += [f"line {i}: {b}" for b in bad]
            continue
        seen.add(rid)
        plan[(where[rid], d)].append(r | {"id": rid})
    if errs:
        raise ValueError("\n".join(errs))
    n = sum(len(v) for v in plan.values())
    if not n:
        raise ValueError("no decisions in the CSV")
    out = [f"-- DRAFT, NOT APPLIED. Library review decisions ({date.replace('_', '-')}), made by scripts/approve_rows.py.",
           "-- The project lead applies it by hand (Supabase SQL editor). ONE transaction, idempotent.",
           f"-- {n} rows: " + ", ".join(f"{t} {d} {len(v)}" for (t, d), v in plan.items() if v), "begin;", ""]
    for (t, d), rs in plan.items():
        if not rs:
            continue
        ids = ", ".join(f"'{r['id']}'" for r in rs)  # ids are checked against UUID above: safe to inline
        for r in rs:  # reviewer and note only ever land in a one-line comment
            out.append(f"-- {r['id']} {d} by {one_line(r['reviewer'])}: {one_line(r.get('note')) or '-'}")
        out.append(f"do $$ begin if (select count(*) from public.{t} where id in ({ids})) <> {len(rs)} then "
                   f"raise exception '{t}: some reviewed ids are missing'; end if; end $$;")
        sets = f"review_status = '{d}'" + (", is_active = false" if d == "rejected" and t != "steps" else "")
        out += [f"update public.{t} set {sets} where id in ({ids});", ""]
    return "\n".join(out + ["commit;", ""])


def template(lib: dict, path: Path) -> int:
    rows = []
    for t in TABLES:
        for r in lib[t]:
            if r.get("review_status") == "needs_human_review":
                rows.append({"id": r["id"], "decision": "", "reviewer": "", "note": "",
                             "priority": "1" if r["id"] in PRIORITY else "", "table": t, "type": r.get("abuse_code") or "",
                             "law": r.get("law_name") or r.get("name_en") or "", "section": r.get("section") or "",
                             "summary_en": r.get("summary_en") or r.get("text_en") or "",
                             "summary_bn": r.get("summary_bn") or r.get("text_bn") or "",
                             "quote": r.get("quote_bn") or r.get("quote_en") or "", "max_penalty": r.get("max_penalty") or "",
                             "source_url": r.get("source_url") or ""})
    rows.sort(key=lambda r: PRIORITY.index(r["id"]) if r["id"] in PRIORITY else len(PRIORITY))
    with path.open("w", encoding="utf-8-sig", newline="") as f:  # BOM so Excel shows Bangla correctly
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    return len(rows)


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == "--template":
        print("wrote", template(seed(), Path(a[1])), "rows to", a[1])
        sys.exit()
    date = a[a.index("--date") + 1] if "--date" in a else datetime.date.today().strftime("%Y_%m_%d")
    if not re.fullmatch(r"\d{4}_\d{2}_\d{2}", date):
        sys.exit("--date must look like 2026_12_14")
    try:
        text = build_sql(read_csv(Path(a[0])), seed(), date)
    except ValueError as e:
        sys.exit(f"nothing written:\n{e}")
    out = ROOT / "db" / "migrations" / f"{date}_library_review.sql"
    out.write_text(text, "utf-8", newline="\n")
    print("wrote", out.relative_to(ROOT), "- NOT applied; review it, then apply by hand")
