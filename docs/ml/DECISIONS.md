# Decisions log

One line per decision made without asking.

1. `ml/app.py`, `ml/Dockerfile` and `docker-compose.yml` did not exist in the repo (the docs say "built"); created them from the spec in ARCHITECTURE.md §6.
2. Keys arrived mid-run (20:40): Kaggle (`KAGGLE_API_TOKEN`, stored in `.env` and `~/.kaggle/access_token`) and NVIDIA (`NVIDIA_API_KEY` in `.env`). Full plan applies: M2–M4 on Kaggle GPU, M5 and `nv_eval` via NVIDIA. The user said these keys will be rotated later.
3. The `kaggle` CLI 2.2.5 failed to import without `six`; installed `six`.
4. Local Python is 3.14 (only version installed); the Docker image uses python:3.11-slim. Packages pinned in `ml/requirements*.txt`.
5. A Tavily key was also supplied; nothing in this plan needs web search, so it is unused.
6. Docker image uses python:3.14-slim (not 3.11 as ARCHITECTURE.md says) so the pinned numpy/torch/transformers versions match the ones trained and tested locally.
