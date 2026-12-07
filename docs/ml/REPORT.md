# ML report: Pashe Thakbo TFGBV classifier

6 December 2026. Measured numbers only; each comes from a file under `results/` or a log under `build/logs/` (not committed). Decisions referenced as (D<n>) are in [DECISIONS.md](DECISIONS.md); the timeline is in [PROGRESS.md](PROGRESS.md).

> **v2 update (7 Dec 2026):** the served model is now V2B_text_raw_s42 (XLM-R large + temperature). It scored test_v2 macro-F1 0.985 (0.974–0.995, n = 540, evaluated once); see [SELECTION.md](../../results/v2/SELECTION.md), [test_v2_scores.json](../../results/v2/test_v2_scores.json) and the [model card](../MODEL_CARD.md). The rest of this report describes v1.

## 1. Result in one paragraph

Winner by the pre-registered rule: **M4_text_raw**, XLM-RoBERTa-base with Stage-1 abuse pre-training, fine-tuned on the raw text (no transliteration). Validation macro-F1 0.877 (0.849–0.901, mean of 3 seeds, n = 474). **Test macro-F1 0.826 (0.781–0.871), n = 254**, evaluated once. p95 latency 44.0 ms on the laptop CPU (4 threads) and 83.3 ms in the Docker container (2 threads). Weakest class: `unclear` (test F1 0.526). An API LLM reference (Nemotron Ultra, few-shot) scores 0.969 on the same test, at p95 6.1 s and with no local deployment.

## 2. Data

Full detail and counts: [DATA.md](DATA.md).

| Stage | Data | Rows | License |
|---|---|---|---|
| Stage 1 (4 classes: sexual / threat / harassment / neutral) | 8 public Bangla/Banglish datasets (harassment44k, BenCyber, Multilabel Cyberbully, Bengali Cyber Bullying, BD-SHS, OMANISHA, BanTH, TB-OLID), mapped, PII-scrubbed, deduplicated across datasets (47,682 duplicates removed) | 96,490 (91,665 train) | MIT, CC BY 4.0, CC BY-NC-SA 4.0 (1 row left after dedup), AGPL-3.0 (TB-OLID: kept out of the repo, not redistributed). BanglaHarassNet not downloaded (rights reserved for AI training). |
| Stage 2 (9 classes) | Synthetic help-seeking messages: Claude Opus (train + val), NVIDIA Nemotron Ultra (val + test), Google Gemini 3.1 Pro (val + test) | train 1,249 / val 474 / test 254 | Generated for this project |

**The Stage 2 data is synthetic, and that shapes every number below.**
- No real survivor messages and no team-written messages (0) were used.
- Training uses only Claude-written rows. The test set has no Claude-written rows (164 Nemotron, 90 Gemini), and a unit test enforces this split.
- So the test measures how well a model trained on one AI writer separates scenarios written by two other AI writers. It does not measure performance on real messages, which will differ in length, dialect, spelling and topic mixing.
- Per-class test support is 26–30 rows, so a single message moves per-class F1 by 2–4 points.

## 3. Candidates and protocol

| Id | Model | Inputs | Where trained |
|---|---|---|---|
| M1 | TF-IDF (char 2–5 + word 1–2) + logistic regression, C tuned on val | text_raw, text_bn | laptop CPU |
| M2 | `csebuetnlp/banglabert` | text_bn (Bangla script only) | Kaggle T4 (Stage 1 + 2, and Stage-2-only ablation), plus a CPU Stage-2-only run |
| M3 | `csebuetnlp/banglishbert` | text_raw, text_bn | Kaggle T4 (Stage 1 + 2, 3 seeds each), plus CPU Stage-2-only text_raw (3 seeds) |
| M4 | `FacebookAI/xlm-roberta-base` | text_raw (3 seeds), text_bn (1 evidence run, Stage-2-only) | Kaggle T4, plus CPU Stage-2-only text_raw (3 seeds) |
| M5 | Few-shot LLM via API (2 examples per class), reference only, not eligible | text_raw | API |

The winner rule was fixed before any results:
1. Highest mean val macro-F1 among M1–M4.
2. Within 1.0 point: higher lowest-class F1, then the smaller Banglish-vs-bn gap, then lower CPU p95.
3. Any p95 of 400 ms or more disqualifies a model.

The test split is used once, for the winner and the M5 reference only.

Transformer CIs are a 1,000-resample bootstrap of the seed-mean; M1/M5 CIs bootstrap the single run.

## 4. Validation leaderboard

The final table, which also goes in the pitch deck, is [results/leaderboard.md](../../results/leaderboard.md). The eligible rows and the best disqualified one:

| Model | Trained | Stage 1 | Seeds | Val macro-F1 (95% CI) | Lowest class F1 | bn / banglish / en | p50 / p95 ms |
|---|---|---|---|---|---|---|---|
| **M4_text_raw (winner)** | Kaggle T4 | yes | 3 | **0.877 (0.849–0.901)** | 0.788 (unclear) | 0.896 / 0.853 / 0.884 | 36.6 / 44.0 |
| M3_text_raw_s2only_cpu | laptop CPU | no | 3 | 0.865 (0.837–0.889) | 0.770 (unclear) | 0.914 / 0.811 / 0.866 | 37.6 / 48.0 |
| M4_text_raw_s2only_cpu | laptop CPU | no | 3 | 0.852 (0.823–0.878) | 0.734 (unclear) | 0.886 / 0.825 / 0.829 | 36.6 / 44.0 |
| M1_text_raw | laptop CPU | no | 1 | 0.851 (0.815–0.880) | 0.660 (unclear) | 0.862 / 0.857 / 0.796 | 1.4 / 1.7 |
| M3_text_raw | Kaggle T4 | yes | 3 | 0.851 (0.821–0.876) | 0.739 (stalking) | 0.916 / 0.786 / 0.833 | 37.6 / 48.0 |
| M2_text_bn_s2only (disqualified: p95) | Kaggle T4 | no | 1 | 0.670 (0.623–0.709) | 0.640 (sextortion) | 0.911 / 0.554 / 0.274 | 358.8 / 980.7 |
| M5 Nemotron Ultra (reference) | API | — | — | 0.991 (0.981–0.998) | 0.962 (stalking) | 0.990 / 0.990 / 1.000 | 4,170 / 11,227 |
| M5 gpt-5.5 (reference) | API | — | — | 0.985 (0.974–0.996) | 0.932 (unclear) | 0.981 / 0.990 / 0.986 | 2,089 / 5,207 |

All 7 text_bn rows fail the 400 ms limit (p95 896–1,047 ms); all text_raw rows pass.

**Why M4_text_raw won (D41):**
- It has the highest eligible val macro-F1, 0.8765.
- The next eligible model, M3_text_raw_s2only_cpu (0.8652), is 1.13 points lower, outside the 1.0-point window, so no tie-break was needed.
- For the record, M4 also leads on the tie-breaks: lowest-class F1 0.788 vs 0.770, and Banglish-vs-bn gap 0.043 vs 0.103.
- Its p95 (44.0 ms) is 9× under the limit.

## 5. Test (evaluated once)

| Model | Test macro-F1 (95% CI) | n | Accuracy | Lowest class F1 | bn / banglish / en | Nemotron / Gemini rows |
|---|---|---|---|---|---|---|
| **M4_text_raw** | **0.826 (0.781–0.871)** | 254 | 0.835 | 0.526 (unclear) | 0.844 / 0.814 / 0.806 (n 104 / 105 / 45) | 0.828 / 0.820 (n 164 / 90) |
| M5 Nemotron Ultra (reference) | 0.969 (0.947–0.988) | 254 | — | 0.885 (stalking) | 0.962 / 0.963 / 1.000 | 0.964 / 0.978 |
| M5 gpt-5.5 (reference) | not run: the gateway returned HTTP 429 on every chat call (D43) | | | | | |

There are no team-written rows in test (0), so there is no "team" slice.

Nemotron wrote 164 of the 254 test rows, which favours the Nemotron reference on those rows. It still scores 0.978 on the Gemini rows.

Per-class test results for the winner (precision / recall / F1, n):

| Class | P | R | F1 | n |
|---|---|---|---|---|
| sextortion | 0.903 | 0.933 | 0.918 | 30 |
| leaked_image | 0.846 | 0.786 | 0.815 | 28 |
| deepfake | 0.857 | 0.857 | 0.857 | 28 |
| fake_profile | 0.893 | 0.862 | 0.877 | 29 |
| hacked | 0.893 | 0.893 | 0.893 | 28 |
| stalking | 0.595 | 0.862 | 0.704 | 29 |
| threats | 0.844 | 1.000 | 0.915 | 27 |
| doxxing | 0.963 | 0.897 | 0.929 | 29 |
| unclear | 0.833 | 0.385 | 0.526 | 26 |

Calibration on test: ECE 0.047 (val 0.054).

**Confidence threshold (D42):**
- The served threshold 0.39 is the lowest value with precision ≥ 0.90 on val (precision 0.900, coverage 99.6%).
- On test, the same threshold gives precision 0.838 at coverage 99.6%, so the 0.90 target does not carry over to unseen writers.
- The threshold was not re-tuned on test.

Figures:
- [confusion_winner_test.png](../../results/figures/confusion_winner_test.png)
- [test_per_class_and_slices.png](../../results/figures/test_per_class_and_slices.png)
- [per_class_f1_val.png](../../results/figures/per_class_f1_val.png)
- [reliability_winner_val.png](../../results/figures/reliability_winner_val.png)
- [ablation_stage1.png](../../results/figures/ablation_stage1.png)

## 6. Weakest class and language gap

- **`unclear`:** of the 26 unclear test messages, 10 were labelled correctly, 13 as `stalking` and 3 as `threats`. This is the largest single error and the reason stalking precision is 0.595. In the app, those users get a "did you mean stalking?" confirmation instead of the choice cards. On val, `unclear` is also the weakest class (0.788).
- **Banglish vs Bangla:**
  - Test: 0.814 vs 0.844 (3.1 points).
  - Val: 0.853 vs 0.896 (4.3 points).
  - English (smallest slice): 0.806 on test (n = 45), 0.884 on val.
- **Unseen writers:** the val score on Claude-written rows is 0.916, against 0.829 (Nemotron) and 0.859 (Gemini). The 5-point drop from val to test is consistent with test having no rows from the training writer.

## 7. The transliteration finding (text_bn)

- **Transliterator quality:** text_bn converts Banglish to Bangla script with `kazalbrur/BanglishToBanglaTrsnsliteration` (T5). Its character error rate against BanTH's own Bangla column is **0.759** on 500 rows.
- **How much of the input it touches:** in val, text_bn rewrites 100% of Banglish rows (195) and 100% of English rows (72) into Bangla script. That is 56% of val passing through a transliterator with that error rate (D31).
- **text_bn is worse for every model measured:**

| Model | text_raw | text_bn |
|---|---|---|
| M1 (TF-IDF + LR) | 0.851 | 0.657 |
| M3 BanglishBERT, Stage 1 + 2, 3 seeds (Kaggle) | 0.851 | 0.648 |
| M4 XLM-R | 0.877 (Stage 1 + 2, 3 seeds) | 0.618 (Stage-2-only, 1 seed) |

- **English and Banglish collapse under text_bn:** English macro-F1 for text_bn models is 0.27–0.34, and Banglish 0.46–0.55. Bangla stays at 0.84–0.92.
- **Latency:** transliteration adds about 300 ms at p50 and pushes p95 to 896–1,047 ms, so every text_bn variant fails the 400 ms limit regardless of accuracy.
- **Conclusion:** serve the raw text to a multilingual or Banglish-aware encoder. BanglaBERT (M2), which only reads Bangla script, can't be served under the rule.

## 8. Stage 1 ablation

| Model / input | With Stage 1 | Without Stage 1 | Comparison |
|---|---|---|---|
| M2 BanglaBERT, text_bn, seed 42 | 0.630 (0.588–0.672) | 0.670 (0.623–0.709) | Clean: same notebook, same T4, 1 seed |
| M3 BanglishBERT, text_raw, 3 seeds | 0.851 (Kaggle T4, fp16) | 0.865 (laptop CPU, fp32) | Confounded by hardware/precision |
| M4 XLM-R, text_raw, 3 seeds | 0.877 (Kaggle T4, fp16) | 0.852 (laptop CPU, fp32) | Confounded by hardware/precision |

Stage-1 4-class val macro-F1:

| Model / input | Stage-1 val macro-F1 | Time on T4 |
|---|---|---|
| M2 text_bn | 0.759 | 15.0 min |
| M3 text_bn | 0.752 | 14.8 min |
| M3 text_raw | 0.759 | 15.7 min |
| M4 text_raw | 0.756 | 23.9 min |

All four trained on 91,665 rows.

**Finding:** no consistent Stage-1 effect is measurable.
- The only clean comparison (M2, one seed) shows no gain, and the confidence intervals overlap.
- The two confounded comparisons point in opposite directions.
- The winner happens to include Stage 1.
- A same-hardware, 3-seed ablation for XLM-R would settle it; it was not run.

## 9. CPU runs vs Kaggle runs

- **CPU runs:** Stage-2-only, float32, on the laptop. 24–78 min per seed, with several runs overlapping in time. They started as insurance while the Kaggle queue was stuck for over 2 h (D14, D16).
- **Kaggle runs:** Stage 1 + Stage 2 with fp16 mixed precision on a Tesla T4. Stage 2 took about 1.4 min per seed. Whole sessions took 19.4 min (M2, 2 runs) and 36.1 min (M4, 4 runs).
- **Labelling:** both kinds stay on the leaderboard as separate rows, labelled by where they trained. CPU vs Kaggle differences mix the Stage-1 effect with hardware, precision and batch-order effects (D34), so they are not treated as a clean comparison.
- **Checkpoint checks:**
  - Every imported Kaggle checkpoint was reloaded on CPU as float32 and re-evaluated on val.
  - All matched the Kaggle-reported F1 within 0.002, for example M4 s42 at 0.898 vs 0.898. A difference of 0.005 or more would have been flagged.
  - Checkpoints pruned for the 1 GB zip limit were checked through their saved validation probabilities instead.

## 10. Latency: method and conditions

| Setting | Conditions | Method |
|---|---|---|
| Laptop CPU | 6 Dec 05:24–05:34. AMD Ryzen 9 5900HX (16 logical CPUs); no Docker containers, no other Python processes. An earlier attempt started while unrelated containers were up was discarded (D40). | 200 single requests (batch 1), 4 threads, after 5 warm-up requests; PII scrub included; for text_bn, transliteration from an empty cache. Transformer latency uses the base architecture with a fresh 9-class head, keyed by model and input (weights do not change the compute); M1 uses its saved pipeline. |
| Docker container | 08:09. Two unrelated lawconnect containers had restarted with Docker and were up at under 1% CPU; stopping them was not permitted to me (D44). | `ml.app` (scrub + model), 200 val messages, 5 warm-up requests, at the container's 2 threads and at 4 threads |

| Winner | p50 ms | p95 ms |
|---|---|---|
| Laptop, 4 threads | 36.6 | 44.0 |
| Container, 2 threads (as deployed) | 69.1 | 83.3 |
| Container, 4 threads | 44.1 | 54.9 |

The winner passes 400 ms at the container's own 2 threads, so the container stays at 2 threads.

## 11. Serving check (Docker)

`docker compose up -d --build ml`, then the calls below. All three messages are fictional.

```text
$ curl -s localhost:8000/health
{"status":"ok","model":"M4_text_raw","labels":["sextortion","leaked_image","deepfake","fake_profile","hacked","stalking","threats","doxxing","unclear"],"threshold":0.39}

$ curl -s -X POST localhost:8000/classify -H 'Content-Type: application/json' --data-binary @bn.json
# bn.json: {"text": "কেউ আমার ফেসবুক আইডি হ্যাক করে পাসওয়ার্ড বদলে দিয়েছে, এখন আমি ঢুকতে পারছি না"}
{"label":"hacked","confidence":0.9629,"action":"confirm_with_user","model":"M4_text_raw","scores":{"hacked":0.9629,"unclear":0.0073,"fake_profile":0.0067,"leaked_image":0.006,"sextortion":0.0054,"threats":0.0037,"stalking":0.0035,"doxxing":0.0029,"deepfake":0.0015}}

$ curl -s -X POST localhost:8000/classify -H 'Content-Type: application/json' --data-binary @banglish.json
# banglish.json: {"text": "keu amar chobi diye ekta fake account khule amar bondhuder message dicche"}
{"label":"fake_profile","confidence":0.9476,"action":"confirm_with_user","model":"M4_text_raw","scores":{"fake_profile":0.9476,"hacked":0.0215,"deepfake":0.0125,"stalking":0.0048,"unclear":0.0036,"doxxing":0.0034,"leaked_image":0.0026,"sextortion":0.0024,"threats":0.0016}}

$ curl -s -X POST localhost:8000/classify -H 'Content-Type: application/json' --data-binary @en.json
# en.json: {"text": "Someone I do not know keeps showing up where I go and texts me my location every day"}
{"label":"stalking","confidence":0.9195,"action":"confirm_with_user","model":"M4_text_raw","scores":{"stalking":0.9195,"doxxing":0.0427,"unclear":0.0095,"threats":0.0055,"leaked_image":0.0048,"deepfake":0.0047,"hacked":0.0046,"fake_profile":0.0045,"sextortion":0.0041}}
```

**Serving contract:**
- Labels come from `labels.json` and the threshold from `threshold.json`.
- `unclear` or confidence < threshold → `ask_or_show_cards`.
- The model id is returned with every response.
- Request text is never logged.
- `ml/tests/test_app.py` checks these rules and that serving preprocessing equals the training scrub.

**Rollback:** `ml/model/` is not in git (1.1 GB). Re-create it from the Kaggle checkpoint with `python -m ml.train.select_winner --export`. The fallback model is M1_text_raw (2 MB, val 0.851, p95 1.7 ms): copy `build/m1/m1_text_raw.pkl` to `ml/model/model.pkl` with `serving.json` input `text_raw`, and the same app serves it.

## 12. Incidents and fixes

| When | What happened | Fix |
|---|---|---|
| Kaggle queue | Batch GPU kernels stayed QUEUED for 2.5 h or more. Queued kernels count toward the 2-session limit, and the P100 is retired (D15, D18, D26). | Moved to interactive notebooks pushed with Quick Save (`--no-run`) and Run All in the editor |
| Notebook bug | The config was embedded as JSON, so `false` raised NameError and every batch kernel would have crashed (D17) | `repr(cfg)`, plus a test that compiles every generated cell |
| **M3 lost (01:00)** | The M3 run finished, but "Error Starting Kernel" during zipping restarted the session. With "No persistence", every result was wiped (D23). | Per-run saving (fp16 checkpoint, metrics, predictions), an atomic partial zip after every run, resume that skips saved runs, size pruning under 1 GB, persistence "Files only" (D24–D27) |
| **M3 stall (02:00–03:20)** | GPU and CPU went idle with no output for 40+ min right after a model load. Root cause not proven; the log had warned about unauthenticated HF Hub requests (D29). | HF auth from a Kaggle Secret (prints only yes/no), model pre-download with retries, an offline-load probe, a 15-min silence watchdog that kills and moves on, heartbeat lines every 2 min (D30). M3 was then imported complete (6/6 runs) from its partial zip (D33). |
| Run All | An exception in the training cell could stop Run All before the final cell | Every run and Stage-1 step is wrapped; errors go to `summary.json`; the final cell works even if training never ran (D39, tested) |
| Import race | The Downloads watcher and a manual import of M4 ran at the same time | Both stopped; M4 re-imported once, cleanly (D38) |
| M5 | The first Nemotron val run scored 0.046: `max_tokens=60` cut the JSON after hidden reasoning (D13). The gpt-5.5 test run hit HTTP 429 (D43). | `max_tokens=2000`, rerun; the gpt-5.5 test is reported as not run |

## 13. What a human must review

1. **Real-data validity.**
   - Every score is on AI-written messages.
   - Before any real use, a partner organisation should review the labels and the response plans.
   - Build a small consented, de-identified evaluation set of real messages.
2. **The `unclear` → `stalking` error.**
   - Half the unclear test messages get a stalking suggestion.
   - Decide whether that is acceptable with the confirm step, or whether stalking suggestions need a lower-commitment wording.
3. **The threshold.**
   - Precision at the served threshold is 0.838 on test, not 0.90.
   - Decide whether to keep 0.39, or to set a threshold on validation rows from the non-training writers only. That would be a new pre-registered choice, checked on new data, never on this test set.
4. **Licenses.**
   - Stage 1 includes AGPL-3.0 data (TB-OLID) and 1 CC BY-NC-SA row.
   - Someone must decide whether weights trained on AGPL data can ship. If not, retrain Stage 1 without TB-OLID and `faisal/`.
   - Until then: non-commercial use only.
5. **Stage 2 labels.**
   - 33 Nemotron rows were dropped in a manual audit; the Gemini rows were not audited by a person.
   - A gender/safety lead should spot-check val and test labels, especially `unclear`.
6. **Keys.** Every API key pasted during this run should be rotated: NVIDIA, Kaggle, Experiential Labs, Hugging Face and Tavily.

## 14. Reproduce

```bash
python -m ml.train.data all                      # processed splits (needs the raw data, see DATA.md)
python -m ml.train.baseline                      # M1; `baseline latency` re-measures only
python -m ml.train.kaggle_runner push M4         # Kaggle notebook; Run All in the editor
python -m ml.train.import_kaggle --model M4 --zip ~/Downloads/res_M4.zip
python -m ml.train.select_winner                 # leaderboard, selection, figures (val only)
python -m ml.train.select_winner --test          # once; refuses to run twice
python -m ml.train.select_winner --export        # ml/model
docker compose up -d --build ml
```
