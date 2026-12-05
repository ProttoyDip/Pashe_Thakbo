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
