"""Apply the manual label audit to the NVIDIA-generated eval rows.

Reads data/raw/synthetic/nv_eval_raw.csv and nv_audit.json ({"drop": [row ids], "relabel": {row id: label}}),
writes nv_eval.csv and nv_audit_stats.json. Row ids are the 0-based row index in nv_eval_raw.csv.
"""
import json
from pathlib import Path

import pandas as pd

from .generate import LABELS

SYN = Path(__file__).resolve().parents[2] / "data" / "raw" / "synthetic"


def main():
    d = pd.read_csv(SYN / "nv_eval_raw.csv")
    a = json.loads((SYN / "nv_audit.json").read_text(encoding="utf-8")) if (SYN / "nv_audit.json").exists() else {"drop": [], "relabel": {}}
    for i, lab in a.get("relabel", {}).items():
        assert lab in LABELS, lab
        d.loc[int(i), "label"] = lab
    d = d.drop(index=[int(i) for i in a.get("drop", [])])
    d.to_csv(SYN / "nv_eval.csv", index=False)
    stats = {"raw": int(len(d) + len(a.get("drop", []))), "dropped": len(a.get("drop", [])),
             "relabelled": len(a.get("relabel", {})), "final": int(len(d)),
             "by_label": d.label.value_counts().to_dict(), "by_lang": d.lang.value_counts().to_dict()}
    (SYN / "nv_audit_stats.json").write_text(json.dumps(stats, indent=2))
    print(json.dumps(stats))


if __name__ == "__main__":
    main()
