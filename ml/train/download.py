"""Download every Stage 1 source into data/raw/<name>/. Never executes downloaded files.

Usage: python -m ml.train.download
Writes data/raw/download_log.json with status per source.
"""
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"

MENDELEY = {
    "multilabel": ("sz5558wrd4", 3, None),
    "bencyber": ("w727tnt32v", 1, None),
    "omanisha": ("87767vkp84", 3, {"dataset.csv"}),
}
KAGGLE = {
    "faisal": "moshiurrahmanfaisal/bangla-cyber-bullying-dataset",
    "bdshs": "naurosromim/bdshs",
}
KAGGLE_BIN = shutil.which("kaggle") or str(Path(sys.executable).parent / "kaggle")
GITHUB_FILES = {
    "harassment44k": "https://raw.githubusercontent.com/ZarinTasnimBiash/Bangla-Text-Dataset-for-Online-Harassment-Detection/main/dataset.csv",
}


def get(url, tries=4, **kw):
    for i in range(tries):
        try:
            r = requests.get(url, timeout=120, **kw)
            r.raise_for_status()
            return r
        except requests.RequestException:
            if i == tries - 1:
                raise
            time.sleep(2 ** (i + 1))


def mendeley(name, ds, ver, only):
    out = RAW / name
    out.mkdir(parents=True, exist_ok=True)
    files = get(f"https://data.mendeley.com/public-api/datasets/{ds}/files?folder_id=root&version={ver}").json()
    got = []
    for f in files:
        fn = f["filename"]
        if only and fn not in only:
            continue
        if not fn.lower().endswith((".csv", ".txt", ".md", ".xlsx")):
            continue  # never fetch notebooks or code
        (out / fn).write_bytes(get(f["content_details"]["download_url"]).content)
        got.append(fn)
    return got


def kaggle_auth():
    k = Path.home() / ".kaggle"
    return bool(os.environ.get("KAGGLE_API_TOKEN") or (os.environ.get("KAGGLE_USERNAME") and os.environ.get("KAGGLE_KEY"))
                or (k / "kaggle.json").exists() or (k / "access_token").exists())


def kaggle_dl(name, slug):
    out = RAW / name
    out.mkdir(parents=True, exist_ok=True)
    subprocess.run([KAGGLE_BIN, "datasets", "download", "-d", slug, "-p", str(out), "--unzip"],
                   check=True, capture_output=True)
    return [p.name for p in out.iterdir()]


def banth():
    from datasets import load_dataset
    out = RAW / "banth"
    out.mkdir(parents=True, exist_ok=True)
    ds = load_dataset("aplycaebous/BanTH")
    names = []
    for split, d in ds.items():
        d.to_csv(out / f"{split}.csv", index=False)
        names.append(f"{split}.csv")
    return names


def tbolid():
    out = RAW / "tbolid"
    if out.exists():
        shutil.rmtree(out, ignore_errors=True)
    subprocess.run(["git", "clone", "--depth", "1", "https://github.com/LanguageTechnologyLab/TB-OLID", str(out)],
                   check=True, capture_output=True)
    return sorted(p.name for p in out.rglob("*.json"))


def main():
    log = {}

    def attempt(name, fn):
        try:
            log[name] = {"status": "ok", "files": fn()}
        except Exception as e:  # log and continue with the rest
            log[name] = {"status": "failed", "error": f"{type(e).__name__}: {e}"[:300]}
        print(name, log[name]["status"])

    for name, (ds, ver, only) in MENDELEY.items():
        attempt(name, lambda ds=ds, ver=ver, only=only, name=name: mendeley(name, ds, ver, only))
    for name, url in GITHUB_FILES.items():
        def gh(name=name, url=url):
            (RAW / name).mkdir(parents=True, exist_ok=True)
            (RAW / name / "dataset.csv").write_bytes(get(url).content)
            return ["dataset.csv"]
        attempt(name, gh)
    attempt("banth", banth)
    attempt("tbolid", tbolid)
    for name, slug in KAGGLE.items():
        if kaggle_auth():
            attempt(name, lambda name=name, slug=slug: kaggle_dl(name, slug))
        else:
            log[name] = {"status": "skipped", "error": "Skipped: no Kaggle key"}
            print(name, "skipped")
    log["harassnet"] = {"status": "skipped", "error": "Rights for AI training reserved; not downloaded"}
    (RAW / "download_log.json").write_text(json.dumps(log, indent=2))


if __name__ == "__main__":
    main()
