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
