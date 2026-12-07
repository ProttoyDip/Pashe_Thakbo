"""Regenerate the API contract from api/main.py: openapi.yaml, then shared/api-types.ts (openapi-typescript).

Usage: python scripts/gen_contract.py   (needs Node/npx for the TypeScript step)
"""
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from api.main import app  # noqa: E402

(ROOT / "openapi.yaml").write_text(yaml.safe_dump(app.openapi(), sort_keys=False, allow_unicode=True), encoding="utf-8")
(ROOT / "shared").mkdir(exist_ok=True)
subprocess.run("npx --yes openapi-typescript@7 openapi.yaml -o shared/api-types.ts", cwd=ROOT, check=True, shell=True)
print("wrote openapi.yaml and shared/api-types.ts")
