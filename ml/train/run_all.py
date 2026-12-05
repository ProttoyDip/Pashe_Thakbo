"""Rerun the whole pipeline: python -m ml.train.run_all [--skip-download] [--skip-kaggle]

Needs .env with NVIDIA_API_KEY and a Kaggle token (~/.kaggle/access_token or KAGGLE_API_TOKEN).
Steps: download -> Stage 2 assembly -> nv_eval -> frozen splits -> tests -> M1 -> Kaggle M2-M4 -> M5 (val)
       -> leaderboard + winner -> single test evaluation -> export to ml/model.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PY = sys.executable


def step(*args):
    print(">>", " ".join(args), flush=True)
    subprocess.run([PY, *args], cwd=ROOT, check=True)


def load_env():
    import os
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


def main():
    load_env()
    args = set(sys.argv[1:])
    if "--skip-download" not in args:
        step("-m", "ml.train.download")
    step("-m", "ml.train.generate", "opus")
    if not (ROOT / "data/raw/synthetic/nv_eval.csv").exists():
        step("-m", "ml.train.generate", "nv", "nvidia/nemotron-3-ultra-550b-a55b")
        step("-m", "ml.train.audit_nv", "nv")
        step("-m", "ml.train.generate", "gx", "gemini-3.1-pro-preview")
        step("-m", "ml.train.audit_nv", "gx")
    step("-m", "ml.train.data", "all")
    step("-m", "pytest", "ml/tests", "-q")
    step("-m", "ml.train.baseline")
    if "--skip-kaggle" not in args:
        step("-m", "ml.train.kaggle_runner", "dataset")
        for mid in ("M2", "M3", "M4"):
            step("-m", "ml.train.kaggle_runner", "push", mid)
            step("-m", "ml.train.kaggle_runner", "wait", mid)
    for llm in ("nvidia/nemotron-3-ultra-550b-a55b", "gpt-5.5"):
        step("-m", "ml.train.llm_baseline", "val", llm)
    step("-m", "ml.train.select_winner")
    step("-m", "ml.train.select_winner", "--test")
    for llm in ("nvidia/nemotron-3-ultra-550b-a55b", "gpt-5.5"):
        step("-m", "ml.train.llm_baseline", "test", llm)
    step("-m", "ml.train.select_winner", "--export")


if __name__ == "__main__":
    main()
