# Training run progress

| Time (BST) | Phase | Note |
|---|---|---|
| Sat 5 Dec 2026 20:16 | 0. Start | Repo has no `ml/`, no keys (Kaggle, NVIDIA), Docker daemon stopped |
| Sat 5 Dec 2026 20:30 | 1. Data | Keys added; deps installed; Stage 2 batches written (1,471 rows before dedup); downloads started |
| Sat 5 Dec 2026 21:40 | 2. Splits frozen | Stage 1 + Stage 2 built; nv (Nemotron Ultra, 327) + gx (Gemini 3.1 Pro, 180) eval; translit CER 0.759; tests 16/16 |
