# Decisions log

One line per decision made without asking.

1. `ml/app.py`, `ml/Dockerfile` and `docker-compose.yml` did not exist in the repo (the docs say "built"); created them from the spec in ARCHITECTURE.md §6.
2. Keys arrived mid-run (20:40): Kaggle (`KAGGLE_API_TOKEN`, stored in `.env` and `~/.kaggle/access_token`) and NVIDIA (`NVIDIA_API_KEY` in `.env`). Full plan applies: M2–M4 on Kaggle GPU, M5 and `nv_eval` via NVIDIA. The user said these keys will be rotated later.
3. The `kaggle` CLI 2.2.5 failed to import without `six`; installed `six`.
4. Local Python is 3.14 (only version installed); the Docker image uses python:3.11-slim. Packages pinned in `ml/requirements*.txt`.
5. A Tavily key was also supplied; nothing in this plan needs web search, so it is unused.
6. Docker image uses python:3.14-slim (not 3.11 as ARCHITECTURE.md says) so the pinned numpy/torch/transformers versions match the ones trained and tested locally.
7. Generator for nv_eval and the M5 LLM: nvidia/nemotron-3-ultra-550b-a55b (NVIDIA Nemotron family, not Claude). Kimi K3.1 Pro returned 503 (overloaded); Mistral Large 4 took ~12 min per batch and dropped connections.
8. User supplied an Experiential Labs gateway key mid-run (XPL_API_KEY in .env) and asked to "use the best models". Second independent eval slice generated with gemini-3.1-pro-preview (Google Gemini Pro), 20 rows/class, source tag "gx", half val / half test, never in train. Claude models on that gateway were not used for eval data.
9. Transliterator CER vs BanTH Bangla column = 0.759 on 500 rows (very poor). Added an M3 (BanglishBERT) text_raw variant, since its vocabulary covers Latin script; BanglaBERT (M2) stays text_bn only as specified.
10. Kaggle allows 2 batch GPU sessions at once, so M4 is pushed only after M2 or M3 finishes.
11. M1 text_bn's p95 latency is 2,214 ms on CPU because the T5 transliterator runs per message. Any text_bn variant therefore risks the 400 ms limit; the selection script measures each one rather than assuming.
12. M5 is run with two LLMs: gpt-5.5 (XPL gateway; it rejects `temperature`, so that parameter is omitted) and Nemotron Ultra (NVIDIA). Nemotron also wrote the nv eval rows, so its by-source breakdown is reported separately.
13. M5 first Nemotron val run scored 0.046 because max_tokens=60 truncated its JSON after hidden reasoning (finish_reason=length). Fixed: max_tokens=2000 for every model; rerun. The broken run is discarded.
14. 22:20: M2/M3 still QUEUED on Kaggle after ~40 min. Started the CPU fallback (M2 Stage-2 only, seed 42, text_bn) in parallel as insurance; Kaggle results replace it if they arrive.
15. 22:55: after ~75 min QUEUED on T4, the M2 kernel (no output yet) was deleted and re-pushed on the P100 accelerator (KAGGLE_ACCEL env in kaggle_runner) to try a different GPU queue; M3 kept its T4 place. Queued kernels count toward the 2-session limit.
16. 00:10: Kaggle still QUEUED (M3 ~2.5 h). CPU runs are Stage-2-only (Stage 1 = 91k rows is too slow on CPU). Adding M3 text_raw seeds 13 and 2026 and M4 (XLM-R) text_raw seeds 42/13/2026 on CPU, so the winner rule compares 3-seed means as specified. M2 text_bn stays single-seed on CPU (its val macro-F1 0.662 is far below the others; more seeds would not change selection). select_winner reads `results/cpu/` with the same layout as `results/kaggle/`; the leaderboard says where each run trained. CPU latency is measured only after all training stops.
