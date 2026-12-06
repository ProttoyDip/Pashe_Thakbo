# Model Card: Pashe Thakbo TFGBV Classifier

> **Status: trained, tested once, exported (6 Dec 2026).** Every number here was measured; nothing is a target or estimate unless it says so.
> **All evaluation data is synthetic** (written by AI models, not by people who experienced abuse). Read "What the numbers mean" before quoting any of them.

## Model details

| Field | Value |
|---|---|
| Model id | `M4_text_raw` |
| Base model | [`FacebookAI/xlm-roberta-base`](https://huggingface.co/FacebookAI/xlm-roberta-base) (MIT) |
| Task | Single-label text classification, 9 classes |
| Labels | `sextortion`, `leaked_image`, `deepfake`, `fake_profile`, `hacked`, `stalking`, `threats`, `doxxing`, `unclear` |
| Input | The message as typed (Bangla, Banglish or English), PII-scrubbed (phone numbers incl. Bangla digits, emails, URLs, @handles). **No transliteration.** Max 128 tokens. |
| Training | Stage 1: 4-class abuse pre-training on 91,665 public Bangla/Banglish comments (2 epochs, 23.9 min on a Kaggle Tesla T4; Stage-1 val macro-F1 0.756). Stage 2: 9-class fine-tuning on 1,249 synthetic messages (about 1.4 min per seed on the T4). Seeds 13, 42, 2026; the served checkpoint is seed 42, the best of the three on validation. |
| Weights | float32 safetensors, 1,112 MB (`ml/model/`, not in git). Kaggle checkpoints were fp16; the export is float32 because the service runs on CPU. |
| Decision rule | top label `unclear`, or confidence < **0.39** → `ask_or_show_cards`; otherwise → `confirm_with_user`. The threshold is the lowest value with precision ≥ 0.90 on validation (`ml/model/threshold.json`). |
| Developers | Team Last_Call (AUST & AIUB), 2026 |
| Code license | MIT; the base model and datasets keep their own licenses (see Training data). |

## Intended use

- **Use it for:** suggesting which kind of online abuse a message describes, so the app can offer the right steps. **The user always confirms**, and low-confidence or `unclear` messages get the choice cards instead of a suggestion.
- **Don't use it for:** deciding whether abuse "really" happened, legal decisions, moderation, profiling, or identifying people.

## Training data

| Data | Rows | Use | License |
|---|---|---|---|
| 8 public Bangla/Banglish abuse datasets, mapped to sexual / threat / harassment / neutral | 91,665 train (96,490 after dedup, 95/5 split) | Stage 1 | MIT, CC BY 4.0, CC BY-NC-SA 4.0 (1 row), AGPL-3.0 (TB-OLID, used for training only, not redistributed). Full table: [docs/ml/DATA.md](ml/DATA.md) |
| Synthetic help-seeking messages written by Claude Opus | 1,249 train | Stage 2 | Generated for this project |
| BanglaHarassNet | — | **Not downloaded**: its page reserves rights for AI training | — |

**No real survivor messages are used anywhere.** Team-written messages: 0.

## Evaluation

Validation: 474 rows (Claude, Nemotron and Gemini writers). Test: 254 rows written by NVIDIA Nemotron (164) and Google Gemini (90), **no Claude-written rows**, so a model cannot score well by learning the training writer's style. Test was evaluated **once**, after the winner was fixed.

| Metric (test, n = 254) | Old target | Result | Met? |
|---|---|---|---|
| Macro-F1 (95% bootstrap CI) | ≥ 0.85 | **0.826 (0.781–0.871)** | no |
| Lowest per-class F1 | ≥ 0.75 | 0.526 (`unclear`) | no |
| Banglish vs Bangla gap | ≤ 5 points | 3.1 points (Banglish 0.814, bn 0.844) | yes |
| p95 latency, 2 CPU threads (in the Docker container) | < 400 ms | 83.3 ms (p50 69.1) | yes |

Other test numbers: accuracy 0.835, weighted F1 0.829, ECE 0.047. English 0.806 (n = 45). By writer: Nemotron 0.828 (n = 164), Gemini 0.820 (n = 90).

Per-class F1 on test (26–30 rows each): sextortion 0.918, leaked_image 0.815, deepfake 0.857, fake_profile 0.877, hacked 0.893, stalking 0.704, threats 0.915, doxxing 0.929, unclear 0.526.

Validation (mean of 3 seeds): 0.877 (0.849–0.901); lowest class `unclear` 0.788.

Reference: a few-shot LLM (Nemotron Ultra 550B via API, not deployable here) scores 0.969 (0.947–0.988) on the same test, at p95 6.1 s per message. Nemotron also wrote 164 of the 254 test rows.

## What the numbers mean

- Every number measures how well the model separates **AI-written scenarios**, not real messages. Real survivors write differently: shorter, angrier, mixed topics, local dialect, typos. Expect lower accuracy on real text until it is tested on real, consented data.
- The test set is small (26–30 rows per class), so per-class F1 moves by several points with a handful of messages. Use the confidence intervals.
- The confidence threshold does not hold its precision on unseen writers: at 0.39, precision is 0.900 on validation but **0.838 on test** (coverage 99.6% on both). The confirm step is what protects the user, not the threshold.

## Known weaknesses

- **`unclear` is the weakest class:** 13 of the 26 unclear test messages were labelled `stalking` and 3 `threats` (unclear recall 0.385). Such a user gets a suggestion to confirm rather than the choice cards. Stalking precision is 0.595 for the same reason.
- Banglish is weaker than Bangla: 0.814 vs 0.844 on test, 0.853 vs 0.896 on validation.
- Stage 1 public data has almost no Banglish sexual content (33 rows), the main gap in public data.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Wrong suggestion (e.g. `unclear` read as `stalking`) | The user confirms every suggestion; low confidence or `unclear` shows the cards |
| Confusing similar classes (leaked_image vs sextortion, deepfake vs leaked_image) | User confirmation; the plans share their safe first steps |
| Synthetic data doesn't match real language | Partner review and a real, consented evaluation set before any real use |
| Misuse to profile people | No API for third parties; request text is never logged or stored |
| License: Stage 1 includes CC BY-NC-SA (1 row) and AGPL-3.0 (TB-OLID) training data | Non-commercial use only until a human checks the AGPL question and, if needed, Stage 1 is retrained without those sources |

Full method, ablations and incidents: [docs/ml/REPORT.md](ml/REPORT.md). Leaderboard: [results/leaderboard.md](../results/leaderboard.md).

## Contact

prottoysahadip2@gmail.com
