# v2 selection (PREREG_v2 §4 + A8), locked before test_v2 is opened

Written Mon 07 Dec 2026 03:17 (Dhaka). Val_v2 only; test_v2 has not been read by any v2 model.

## Winner

- **V2B_text_raw_s42**: XLM-R large (candidate B), fp32 at serving, **with §4.4 temperature scaling, T = 0.7329**.
- §4.2 ranks models by the mean val macro-F1 over seeds: V2B 0.9799, ahead of V2D 0.9519 and V2A 0.9481 by more than 1.0 point, so no tiebreak (§4.3) applies.
- §4 does not say which seed ships. The seed with the best val macro-F1 is shipped: s42 0.9817 (s13 0.9799, s2026 0.978). It is the same checkpoint whose p95 entered A8.
- Checkpoint: `results/kaggle/V2B/results/V2B_text_raw/best_s42/model.safetensors`, float16 on disk (loaded as float32), 1119847434 bytes.
  - SHA-256 `ffde70966c9b6688471b18f79e11a3637cdcd0deed297e379eda64e1089a2be8`
- Calibration (§4.4): val ECE 0.0576 > 0.05, so T is fitted on val_v2 by NLL. Val ECE after T is 0.005 (fitted and scored on val, so optimistic). The served probabilities are softmax(logits / T).
- Threshold (§4.5, on calibrated val probabilities): **0.0**, with val precision 0.9806 and coverage 1.0.
  - This is the rule applied as written: val precision is already ≥ 0.90 with no cut-off, so the lowest qualifying value is 0.0. The service therefore never abstains on low confidence. It is reported, not changed.

## Eligibility (§4.1 with A8: median p95 of 10 runs, 2 threads, Docker)

| entry | val macro-F1 (mean) | val unclear F1 | p95 ms | p95 ≤ 400 | out because |
|---|---|---|---|---|---|
| V2A | 0.9481 | 0.906 | 92.4 | yes | — |
| V2B | 0.9799 | 0.955 | 336.6 | yes | — |
| V2D | 0.9519 | 0.923 | 94.1 | yes | — |
| V2A-int8 | 0.7590 | 0.643 | 34.1 | yes | below class floor: sextortion, leaked_image, stalking, threats, unclear |
| V2B-int8 | 0.8028 | 0.599 | 102.1 | yes | below class floor: hacked, stalking, unclear |
| V2D-int8 | 0.8588 | 0.774 | — | no | p95 not measured |
| V2B-ens3 | 0.9827 | 0.955 | 1072.0 | no | p95 1072 ms > 400 |
| C | 0.9817 | 0.955 | 1072.0 | no | p95 1072 ms > 400 |
| V2B-ens3-int8 | 0.8306 | 0.624 | 345.4 | yes | below class floor: hacked, stalking, unclear |
| C-int8 | 0.8299 | 0.616 | 345.4 | yes | below class floor: hacked, stalking, unclear |

- **C and V2B-3seed** (the same three V2B runs, mean of probabilities): p95 1072 ms, over the 400 ms limit. C's val macro-F1 (0.9817) is a single ensemble value; it is not eligible.
- **int8 entries:** V2A-, V2B-, V2B-ens3- and C-int8 fall below at least one per-class floor (unclear 0.75, other classes 0.80). V2D-int8 clears the floors but its p95 was not measured, and its val macro-F1 (0.8588) is far below V2B's. Dynamic int8 costs 0.10–0.21 macro-F1 on every model, so no int8 entry is shipped.
- A8 medians: V2A 92.4 ms, V2B 336.6 ms, V2D 94.1 ms (results/v2/latency_a8.json).

After this file is committed, the winner does not change, whatever test_v2 shows.
