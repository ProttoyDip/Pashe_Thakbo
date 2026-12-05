"""Apply the manual label audit to an independently generated eval set (tag nv or gx).

Reads data/raw/synthetic/<tag>_eval_raw.csv and <tag>_audit.json ({"drop": [row ids], "relabel": {row id: label}}),
writes <tag>_eval.csv and <tag>_audit_stats.json. Row ids are the 0-based row index in the raw file.

"""
import json
from pathlib import Path

import pandas as pd

from .generate import LABELS

SYN = Path(__file__).resolve().parents[2] / "data" / "raw" / "synthetic"

def main(tag="nv"):
    d = pd.read_csv(SYN / f"{tag}_eval_raw.csv")
    a = json.loads((SYN / f"{tag}_audit.json").read_text(encoding="utf-8")) if (SYN / f"{tag}_audit.json").exists() else {"drop": [], "relabel": {}}
    for i, lab in a.get("relabel", {}).items():
        assert lab in LABELS, lab
        d.loc[int(i), "label"] = lab
    d = d.drop(index=[int(i) for i in a.get("drop", [])])
    d.to_csv(SYN / f"{tag}_eval.csv", index=False)
    stats = {"raw": int(len(d) + len(a.get("drop", []))), "dropped": len(a.get("drop", [])),
             "relabelled": len(a.get("relabel", {})), "final": int(len(d)),
             "by_label": d.label.value_counts().to_dict(), "by_lang": d.lang.value_counts().to_dict()}
    (SYN / f"{tag}_audit_stats.json").write_text(json.dumps(stats, indent=2))
    print(json.dumps(stats))

if __name__ == "__main__":
    import sys
    main(*(sys.argv[1:2]))
