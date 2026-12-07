# Model Card: Pashe Thakbo TFGBV Classifier (v2)

> **Status: v2 selected on validation, tested once, served (7 Dec 2026).** Every number here was measured; nothing is a target or estimate unless it says so.
> **All evaluation data is synthetic** (written by AI models, not by people who experienced abuse). Read "Limitations" before quoting any number.

## Model details

| Field | Value |
|---|---|
| Model id | `V2B_text_raw_s42` |
| Base model | [`FacebookAI/xlm-roberta-large`](https://huggingface.co/FacebookAI/xlm-roberta-large) (MIT) |
| Task | Single-label text classification, 9 classes |
| Labels | `sextortion`, `leaked_image`, `deepfake`, `fake_profile`, `hacked`, `stalking`, `threats`, `doxxing`, `unclear` |
| Input | The message as typed (Bangla, Banglish or English), PII-scrubbed (phone numbers incl. Bangla digits, emails, URLs, @handles). No transliteration. Max 128 tokens. |
| Training | Candidate B of [PREREG_v2](ml/PREREG_v2.md) §3. Stage 1 (4-class abuse pre-training on public Bangla/Banglish comments), then Stage 2 (9 classes) on 4,597 synthetic messages. fp16, batch 8 × 2 accumulation, lr 1e-5, layer-wise LR decay 0.9, label smoothing 0.1, early stopping on val. Seeds 13, 42 and 2026 (148 GPU-minutes in total on a Kaggle T4). Seed 42 is served, the best of the three on validation. |
| Calibration | Temperature scaling (§4.4): served probabilities are softmax(logits / **T = 0.7329**), with T fitted on val_v2 by NLL. The temperature is part of the shipped model (`serving.json`). |
| Weights | The Kaggle checkpoint is fp16, 1.12 GB (SHA-256 `ffde7096…a2be8`, see [SELECTION.md](../results/v2/SELECTION.md)). The CPU service loads a float32 export, 2.24 GB, kept outside the repo (`C:/pt_models/V2B_s42`, mounted by `docker-compose.yml`). Not in git. |
| Not shipped | **int8.** PyTorch dynamic int8 costs 0.10–0.21 val macro-F1 on every v2 model (V2B-int8 0.803 vs 0.980), and all int8 entries but one fall below a class floor. |
| Decision rule | If the top label is `unclear`, or confidence < threshold → `ask_or_show_cards`; otherwise → `confirm_with_user`. The §4.5 threshold (the lowest value with val precision ≥ 0.90) comes out at **0.0**, because val precision is already 0.98 with no cut-off. So only `unclear` triggers the cards. |
| Fallback | v1 `M4_text_raw` (XLM-R base) stays in the image: `ML_MODEL_DIR=/app/ml/model docker compose up -d ml`. |
| Developers | Team Last_Call (AUST & AIUB), 2026 |
| Code license | MIT. The base model and datasets keep their own licenses (see [DATA.md](ml/DATA.md)). |

**Model is for non-commercial use until licence review: Stage 1 includes TB-OLID (AGPL-3.0) and one CC BY-NC-SA row.**

## Intended use

- **Use it for:** suggesting which kind of online abuse a message describes, so the app can offer the right steps. **The user always confirms**, and `unclear` messages get the choice cards instead of a suggestion.
- **Don't use it for:** deciding whether abuse "really" happened, legal decisions, moderation, profiling, or identifying people.

## Training data

| Data | Rows | Use |
|---|---|---|
| Public Bangla/Banglish abuse comments (8 datasets), mapped to sexual / threat / harassment / neutral | 91,665 | Stage 1 |
| Synthetic help-seeking messages from 3 writer families: Claude Opus (1,271), MiniMax M3.1 (1,573) and Inkling-2-small (1,753). Each row is kept only if both LLM judges (Nemotron Ultra, MiniMax M3.1) return its intended label. | 4,597 train / 1,085 val | Stage 2 |

**No real survivor messages are used anywhere.** Licenses and sources: [docs/ml/DATA.md](ml/DATA.md).

## Evaluation

The selection used **val_v2 only** (n = 1,085), by the pre-registered rule of [PREREG_v2](ml/PREREG_v2.md) §4 with amendment A8.

**test_v2** has n = 540: 60 per class, and per class 27 Bangla script, 24 Banglish and 9 English. It was written by Step-5, a family that wrote no training or validation row, and sealed by SHA-256 before any v2 training. It was evaluated **once**, after the winner was locked in a commit ([SELECTION.md](../results/v2/SELECTION.md)).

| Target (PREREG_v2 §1), test_v2 | Result | Met? |
|---|---|---|
| T1 macro-F1 ≥ 0.90 | **0.985** (95% CI 0.974–0.995; 1,000 resamples, seed 0) | yes |
| T2 `unclear` F1 ≥ 0.75 | 0.966 | yes |
| T3 every other class F1 ≥ 0.80 | lowest 0.967 (`stalking`) | yes |
| T4 Banglish vs Bangla gap ≤ 3 points | 0.27 points | yes |
| T5 p95 ≤ 400 ms, 2 threads, Docker | 336.6 ms (A8 median of 10 runs; p50 244.8 ms) | yes |
| T6 ECE ≤ 0.05 (15 bins, with T) | 0.006 (0.066 without T) | yes |
| T7 precision at the served threshold ≥ 0.90 | 0.985 at threshold 0.0, coverage 100% | yes |

### Other test_v2 numbers

- Accuracy 0.985 (532 of 540).
- 95% CI with 10,000 resamples (seed 0): 0.974–0.994.
- Per script: Bangla 0.983 (n = 243), Banglish 0.986 (n = 216), English 0.988 (n = 81).
- The user brief's 0.85 target is also met.

**Per-class F1 on test_v2** (60 rows each):

| class | F1 | precision | recall |
|---|---|---|---|
| sextortion | 0.992 | 0.984 | 1.000 |
| leaked_image | 0.984 | 0.968 | 1.000 |
| deepfake | 0.983 | 1.000 | 0.967 |
| fake_profile | 0.992 | 1.000 | 0.983 |
| hacked | 1.000 | 1.000 | 1.000 |
| stalking | 0.967 | 0.952 | 0.983 |
| threats | 0.992 | 1.000 | 0.983 |
| doxxing | 0.992 | 0.984 | 1.000 |
| unclear | 0.966 | 0.983 | 0.950 |

The confusion matrix is in [results/v2/confusion/test_v2_V2B_s42.csv](../results/v2/confusion/test_v2_V2B_s42.csv); all scores are in [results/v2/test_v2_scores.json](../results/v2/test_v2_scores.json).

### Validation (val_v2, n = 1,085)

- Seed 42: 0.982, accuracy 0.981.
- Mean of 3 seeds: 0.980 ± 0.002.
- Per script (seed 42): Bangla 0.992, Banglish 0.966, English 0.994.
- Lowest class: `unclear`, 0.955.
- ECE: 0.058 before T, 0.005 after T. The after-T value is fitted and scored on val, so it is optimistic; the test value above is the honest one.

**Test minus val:** +0.004 for the winner. The expected drop to an unseen writer did not appear; see Limitations.

### References only

Scored in the same test pass; they cannot change the selection.

- V2A (XLM-R base, seed 2026): test 0.976 (0.962–0.988).
- V2D (base student distilled from the V2B ensemble, seed 42): test 0.974 (0.960–0.987).
- Both have p95 ≈ 92–94 ms.

**test_v1** (n = 254; seen, so for continuity only): 0.960 (0.935–0.983). Banglish there is 0.923, against 0.981 for Bangla.

**Latency** (A8: median p95 of 10 runs, 20 warm-ups + 200 batch-1 requests, `TORCH_THREADS=2`, Docker, nothing else running): **336.6 ms** (runs 331–343 ms). A 20-message smoke test through the HTTP API measured p95 365 ms.

## Limitations

- **Synthetic data only.** Every number measures how well the model separates **AI-written scenarios**, not real messages. Real survivors write differently: shorter, angrier, mixed topics, local dialect, typos. Expect lower accuracy on real text until it is tested on real, consented data.
- **Test ≥ val is a warning, not a win.** test_v2 comes from a different writer (Step-5), yet the score went up, not down. Every test_v2 row was kept only if Nemotron and MiniMax both agreed with its intended label, and MiniMax also wrote a third of the training data. That filter keeps clear, prototypical messages, and test_v2 asked for short (6–12 word) messages. The test is therefore probably easier than real use. This explanation is plausible but not measured.
- **Small test set:** n = 540, 60 per class. One message moves a class F1 by about 1–2 points.
- **Banglish is the weak script on older writers:** 0.923 on test_v1 vs 0.981 Bangla, and 0.966 vs 0.992 on val. The test_v2 gap (0.27 points) is smaller than on those sets.
- **The threshold never abstains.** At 0.0, a low-confidence suggestion still goes to "confirm with user"; only `unclear` shows the cards. The confirm step is what protects the user.
- **Latency headroom is thin:** 336.6 ms p95 against a 400 ms limit, on this laptop. A slower CPU or longer messages can push it over. The base-size models (V2A/V2D, about 92–94 ms) are the fallback if that happens.
- **M5 not re-run:** the PREREG §5 LLM reference (Nemotron few-shot) was not scored on test_v2.

## Safety

| Risk | Mitigation |
|---|---|
| Wrong suggestion (e.g. `unclear` read as `stalking`) | The user confirms every suggestion; `unclear` shows the cards |
| Overconfidence | Temperature-scaled probabilities (test ECE 0.006), but synthetic only |
| Synthetic data doesn't match real language | Partner review and a real, consented evaluation set before any real use |
| Misuse to profile people | No API for third parties; request text is never logged or stored |
| License: Stage 1 includes CC BY-NC-SA (1 row) and AGPL-3.0 (TB-OLID) training data | Non-commercial use only until a human checks the AGPL question |

## Previous version (v1, 6 Dec 2026)

`M4_text_raw` (XLM-R base) scored test_v1 macro-F1 0.826 (0.781–0.871, n = 254), with `unclear` F1 0.526, p95 83.3 ms. It is kept as the fallback. Full v1 method: [docs/ml/REPORT.md](ml/REPORT.md).

v2 method and decisions: [PREREG_v2](ml/PREREG_v2.md), [DECISIONS](ml/DECISIONS.md) 61–67, [SELECTION.md](../results/v2/SELECTION.md), [leaderboard_v2.csv](../results/v2/leaderboard_v2.csv).

## Contact

prottoysahadip2@gmail.com

## On-device fallback in the frontend (`classifyLocal`)

| Field | Value |
|---|---|
| Location | `frontend/lib/chat/classify.ts` (runs in the browser) |
| Method | Bangla, Banglish and English keyword patterns per sign type, scored by hits |
| Labels | `sextortion`, `leaked`, `deepfake`, `fake`, `hacked`, `stalking`, `threats`, `doxxing` (UI names; `leaked` = `leaked_image`, `fake` = `fake_profile`) |
| Input | Text **after** PII scrubbing (`lib/chat/pii.ts`) and the crisis check (`lib/chat/crisis.ts`) |
| Output | Ranked suggestions, **never a final answer**; the visitor confirms or picks another type |
| When | Used when `NEXT_PUBLIC_CLASSIFIER_URL` is not set, the service fails, or the phone is offline |
| Evaluation | Not measured on test_v2 |
| Tests | `classify.test.ts`, `pii.test.ts`, `crisis.test.ts` |
