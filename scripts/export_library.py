"""Export the public library tables from Supabase into db/seed/<table>.json (read-only, anon key).

Usage: python scripts/export_library.py
Needs SUPABASE_URL and SUPABASE_ANON_KEY in .env (or the environment). daily_counts is skipped: it is live
telemetry, not library content.
"""
import json
import os
import sys
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "db" / "seed"
TABLES = {"abuse_types": "card_order", "sources": "id", "steps": "abuse_code,step_order,id",
          "laws": "abuse_code,id", "services": "id"}


def env(name):
    if os.environ.get(name):
        return os.environ[name]
    p = ROOT / ".env"
    for line in p.read_text(encoding="utf-8").splitlines() if p.exists() else []:
        k, _, v = line.partition("=")
        if k.strip() == name:
            return v.strip().strip('"').strip("'")
    return None


def main():
    url, key = env("SUPABASE_URL"), env("SUPABASE_ANON_KEY")
    if not url or not key:
        sys.exit("SUPABASE_URL and SUPABASE_ANON_KEY must be set in .env")
    OUT.mkdir(parents=True, exist_ok=True)
    headers = {"apikey": key, "Authorization": f"Bearer {key}"}
    with httpx.Client(base_url=url.rstrip("/") + "/rest/v1", headers=headers, timeout=30) as c:
        for table, order in TABLES.items():
            r = c.get(f"/{table}", params={"select": "*", "order": order})
            r.raise_for_status()
            rows = r.json()
            (OUT / f"{table}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"{table}: {len(rows)} rows")


if __name__ == "__main__":
    main()
