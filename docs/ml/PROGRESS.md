# Training run progress

| Time (BST) | Phase | Note |
|---|---|---|
| Sat 5 Dec 2026 20:16 | 0. Start | Repo has no `ml/`, no keys (Kaggle, NVIDIA), Docker daemon stopped |
| Sat 5 Dec 2026 20:30 | 1. Data | Keys added; deps installed; Stage 2 batches written (1,471 rows before dedup); downloads started |
| Sat 5 Dec 2026 21:40 | 2. Splits frozen | Stage 1 + Stage 2 built; nv (Nemotron Ultra, 327) + gx (Gemini 3.1 Pro, 180) eval; translit CER 0.759; tests 16/16 |
| Sat 5 Dec 2026 21:49 | 3. Baselines | M1 done on laptop (text_raw val 0.851, text_bn 0.657); M5 gpt-5.5 val 0.985; M2 and M3 pushed to Kaggle T4 and queued; M4 waits for a free GPU session (limit 2) |
| Sun 6 Dec 2026 00:10 | 4. CPU fallback | Kaggle still queued. CPU: M2 text_bn S2-only 0.662, M3 text_raw S2-only s42 0.862; M3 s13/s2026 + M4 text_raw x3 seeds running |
| Sun 6 Dec 2026 00:45 | 5. Kaggle interactive | Notebook generator fixed (repr CFG) + compile test (23 tests pass); import_kaggle.py written and tested; M3 running interactively on Kaggle T4; watching ~/Downloads for res_M3.zip / res.zip; next: import M3, then M2 notebook URL |
| Sun 6 Dec 2026 01:17 | 6. Kaggle rerun | Incident: Kaggle M3 results lost on session restart (no persistence). Notebooks now save + zip after every run, resume, Quick-Save push; 8 notebook tests pass. CPU backups: M3 text_raw s42 0.862, s13 0.859; M4 text_raw s42 running. Next: OPEN https://www.kaggle.com/code/prottoysahadip08/pashe-thakbo-train-m3 |
| Sun 6 Dec 2026 02:18 | 6b. CPU backup | CPU M3 text_raw S2-only 3 seeds done: 0.8615 / 0.8594 / 0.8748 (s42/s13/s2026); CPU M4 text_raw s42 0.8394, s13 running. No Kaggle zip in Downloads yet. Next: OPEN https://www.kaggle.com/code/prottoysahadip08/pashe-thakbo-train-m3 |
| Sun 6 Dec 2026 03:25 | 7. Draft selection (val only) | CPU backups done. Idle-CPU latency measured. Draft winner M3_text_raw_s2only_cpu val 0.865 [0.837, 0.889] p95 70.8 ms; M4 text_raw CPU 0.852; M1 text_raw 0.851; all text_bn variants fail p95 < 400 ms (translit). Test NOT run: waiting for Kaggle. Next: OPEN https://www.kaggle.com/code/prottoysahadip08/pashe-thakbo-train-m3 |
| Sun 6 Dec 2026 03:35 | 8. Stall fixes | Kaggle M3 rerun stalled at Stage-1 text_raw start; HF auth + predownload + offline check + watchdog + heartbeat added; 25 tests pass; dataset re-versioned; M2 and M4 notebooks saved (v2). Waiting for res_M3_partial.zip, then push M3. Next: OPEN https://www.kaggle.com/code/prottoysahadip08/pashe-thakbo-train-m3 after the push |
| Sun 6 Dec 2026 03:40 | 9. M3 imported | M3 complete (6/6 runs, Stage 1): text_raw val 0.851 [0.821, 0.876], text_bn 0.649; p95 57 / 1,193 ms. text_bn trimmed for M2/M4; 26 tests pass. Next: OPEN https://www.kaggle.com/code/prottoysahadip08/pashe-thakbo-train-m2 (2 runs, est. 20 min) |
| Sun 6 Dec 2026 04:21 | 10. M2 imported | M2 complete (2/2, 19.4 min on T4): text_bn Stage1+S2 val 0.630, Stage-2-only 0.670; both p95 > 400 ms. Next: OPEN https://www.kaggle.com/code/prottoysahadip08/pashe-thakbo-train-m4 (4 runs, est. 35 min) |
| Sun 6 Dec 2026 05:16 | 11. M4 imported, Run All fix | M4 complete (4/4, 36.1 min on T4): text_raw val 0.8765 [0.849, 0.901], text_bn s2only 0.618; checks match. Training cell now never stops Run All; 27 tests pass. Next: idle-CPU latency for every candidate |
| Sun 6 Dec 2026 10:21 | 12. Selection, test, export | Clean idle latency (all text_raw pass, all text_bn fail). Winner M4_text_raw val 0.8765, test 0.826 [0.781, 0.871] n=254; M5 Nemotron test 0.969; gpt-5.5 test skipped (HTTP 429). Exported float32 to ml/model; Docker /health + 3 /classify OK; container p95 83.3 ms (2 threads). 29 tests pass. Next: MODEL_CARD, REPORT |
| Sun 6 Dec 2026 10:25 | 13. Docs | MODEL_CARD.md rewritten, docs/ml/REPORT.md written (measured numbers only), leaderboard.md final with the test section. Next: review |
| Sun 6 Dec 2026 10:40 | v2-0. Pre-registration | PREREG_v2.md committed (518a3cd): targets T1–T7, data protocol, selection rule |
| Sun 6 Dec 2026 14:30 | v2-1. Data generation | Writers fixed: test_v2 = Mistral Large 4; train = Opus (150 new rows) + MiniMax (2,090 raw) + Inkling-2-small (GLM cut: 8 failed jobs, 0 rows). Judges Nemotron + MiniMax (PREREG §8 A1–A4). test_v2 building, not sealed yet. Trainer (LLRD, label smoothing, grad accumulation, distillation), V2A/V2B/V2D notebooks, int8/ensemble/temperature serving written and tested. No training row used yet |

## v2 GPU-hour estimate (Kaggle Tesla T4, one GPU per session)

**An estimate, not a measurement.** It scales the v1 T4 timings:
- XLM-R base Stage 1 (91,665 rows, 2 epochs, batch 32): 23.9 min.
- Stage 2: 1.4 min per seed on 1,249 rows.
- Whole M4 session: 36.1 min.

Assumptions:
- train_v2 is about 4,000 rows, so Stage 2 takes about 3.2× longer than v1.
- XLM-R large costs about 3.5× base per token.
- B's batch 8 runs about 1.3× slower than batch 32 on the same data.
- Each session adds about 10–15 min for model download, fp16 saving and zipping.

| Notebook | Runs | Stage 1 | Stage 2 (3 seeds) | Overhead | Estimate | Range |
|---|---|---|---|---|---|---|
| V2A: XLM-R base, v1 recipe | Stage 1 + 3 seeds | ~24 min | ~3 × 4.5 min | ~10 min | **~0.8 h** | 0.6–1.0 h |
| V2B: XLM-R large, B recipe | Stage 1 + 3 seeds | ~110 min | ~3 × 20 min | ~15 min | **~3.1 h** | 2.5–4.0 h |
| V2D: base student (KD from the B or C teacher) | Stage 1 + 3 seeds | ~24 min | ~3 × 5 min | ~10 min | **~0.8 h** | 0.6–1.0 h |
| **Total** | | | | | **~4.7 h** | 3.7–6.0 h |

- Quota: about 25 h of the 30 h/week were left when v2 started.
- V2B has a 5 h budget: no new run starts after 5 h, and each finished run is zipped immediately.
- V2D runs last, because it needs the teacher's train probabilities in the dataset.
- Per seed (GPU-hours, estimate): V2A ~0.08 h, V2B ~0.33 h, V2D ~0.08 h. Stage 1 runs once per notebook and every seed starts from it: V2B's Stage 1 (~1.8 h) is shared by its 3 seeds. Each seed is saved with a partial zip, so a crash loses at most the seed in progress.
- `python -m ml.train.kaggle_runner schedule [HH:MM]` prints the order and estimated Dhaka finish times, including each seed's partial zip.
- Measured GPU minutes are recorded here after each import.
| Mon 7 Dec 2026 02:25 | v2 transfer + val report | TRANSFER OK V2A (MD5 04873ed9, 1543 MB) and V2B (MD5 7782c980, 3097 MB), via Kaggle part datasets; local = Kaggle within 0.001 on all 6 runs. Val macro-F1 (mean ± sd over 3 seeds): V2A 0.948 ± 0.006, V2B 0.980 ± 0.002, C = V2B 3 seeds 0.982; int8 costs ~0.15–0.21 (V2A-int8 0.759, V2B-int8 0.803). Docker p95 at 2 threads: V2A 98.5 ms, V2B 358–415 ms over 5 passes (3 of 5 ≤ 400), C 1072 ms. GPU time: V2A 53.3 min, V2B 148.2 min. Leakage counts all 0. V2D notebook Quick-Saved (teacher C). No winner selected; test_v2 sealed |
| Mon 7 Dec 2026 03:10 | V2D import + A8 latency | TRANSFER OK V2D (MD5 eb38b3ce, 1543 MB); local = Kaggle within 0.001 on 3 runs. V2D val macro-F1 0.952 ± 0.005, V2D-int8 0.859. A8 median p95 over 10 interleaved runs: V2A 92.4 ms, V2B 336.6 ms, V2D 94.1 ms, all eligible; v1 control 102.1 ms. Leader under §4 + A8: V2B (T ≈ 0.73). test_v2 sealed |
| Mon 7 Dec 2026 03:45 | v2 selected, tested once, shipped | Locked V2B_text_raw_s42 + T 0.7329 (7e9cfa01) before test. test_v2 once (a314d5f): macro-F1 0.985 (0.974–0.995), acc 0.985, unclear 0.966, ECE 0.006, all targets met; V2A 0.976 / V2D 0.974 reference. Served from C:/pt_models via compose (image rebuilt for T); API smoke p95 365 ms; 60 tests pass |
