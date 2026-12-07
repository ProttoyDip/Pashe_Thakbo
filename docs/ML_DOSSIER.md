# ML training dossier: the Pashe Thakbo TFGBV classifier

This document explains, start to finish, how the message classifier in Pashe Thakbo was built, tested and shipped.

- Every number has its source in square brackets. A path such as [results/v2/leaderboard_v2.csv] is a file in this repository. "DECISIONS n" is entry n of [docs/ml/DECISIONS.md]. A commit id such as `7e9cfa0` comes from the git log.
- Where something is not written down anywhere in the repository, this document says **NOT RECORDED**. Nothing here is estimated.
- All example messages in this document are **fictional**. No test_v2 message, key, token or personal detail appears here.

Status on 7 Dec 2026: the served model is `V2B_text_raw_s42`, an XLM-RoBERTa-large classifier with temperature scaling. It scored test_v2 macro-F1 0.985, with a 95% CI of 0.974–0.995 and n = 540 [results/v2/test_v2_scores.json].

---

## 1. The problem the model solves

**In one sentence:** someone types what happened to them, in Bangla, Banglish or English; the model suggests which of 8 kinds of online abuse it is, or says "unclear", so the app can offer the right safety steps.

**What we did**
- We defined nine labels: 8 abuse types plus `unclear` [ml/train/generate.py `DEFINITIONS`; docs/ml/DATA.md].
- The model returns one label, a confidence, and an action.
- The app never acts on the label alone: it asks the person to confirm it [ARCHITECTURE.md §4; docs/SAFETY.md].

**Exact details (label definitions, quoted from `ml/train/generate.py`; one fictional example each)**

Each example below was **written for this dossier** and is not taken from any dataset.

| Label | Definition (from the code) | Fictional example |
|---|---|---|
| `sextortion` | someone threatens to share the person's intimate images or video unless they pay money, give favours, meet, or send more images | "He says he will post my private photos unless I send him money by tonight." |
| `leaked_image` | a real private or intimate image/video of the person has ALREADY been shared or posted without consent, with no demand | "My private photo is already going around in a group chat, I never agreed to this." |
| `deepfake` | a FAKE, edited, morphed or AI-made image, video or voice of the person is made or shared; the person says it is not real; no demand | "Someone edited my face onto a video that isn't me and it's being shared." |
| `fake_profile` | someone created a NEW account impersonating the person with their name or photos (the person's own account is fine) | "There's a new account using my name and pictures messaging my friends." |
| `hacked` | the person's OWN account, email, phone or device was taken over or accessed (password changed, OTP stolen, logged out, spyware) | "My password was changed and I'm logged out of my own account." |
| `stalking` | repeated unwanted following, monitoring, contact or location tracking, online or offline | "Someone I do not know keeps showing up where I go and texts me my location every day" (fictional; from [docs/ml/REPORT.md §11]) |
| `threats` | threats of physical violence: kill, beat, acid, kidnap, sexual violence (no image-leak demand) | "He keeps messaging that he will hurt me if I go to college." |
| `doxxing` | the person's private details (home address, phone number, workplace, school, ID card) were published to expose them | "Someone posted my home address and my college name in a public group." |
| `unclear` | vague distress with no identifiable abuse type; a general question (how to report, is this legal, account settings); everyday conflict or worry that is not online abuse; or a mixed case where no single abuse type is clearly the main one | "Something bad is happening and I don't know what to do." |

Two more fictional examples, in Bangla and Banglish, are quoted from the serving check in [docs/ml/REPORT.md §11]:
- Bangla, `hacked`: "কেউ আমার ফেসবুক আইডি হ্যাক করে পাসওয়ার্ড বদলে দিয়েছে, এখন আমি ঢুকতে পারছি না" ("Someone hacked my Facebook ID and changed the password; now I can't get in.")
- Banglish, `fake_profile`: "keu amar chobi diye ekta fake account khule amar bondhuder message dicche" ("Someone opened a fake account with my picture and is messaging my friends.")

**What happens when the model is unsure**
- If the top label is `unclear`, or the confidence is below the served threshold, the API returns `ask_or_show_cards`. Otherwise it returns `confirm_with_user` [ml/app.py `classify`].
- With `ask_or_show_cards`, the app shows "Is it one of these?" with the 8 sign cards [ARCHITECTURE.md §4 sequence diagram].
- With `confirm_with_user`, it asks "It sounds like X. Is that right?" [ARCHITECTURE.md §4].
- A separate "ask one clarifying question" step is **NOT RECORDED** in the repository. The recorded fallback is the cards.
- The served threshold for v2 is 0.0 (see §8 and §10). So in v2, only an `unclear` prediction triggers the cards [results/v2/SELECTION.md].

**Why this choice**
- Each abuse type has different first steps: evidence to keep, takedown route, which helpline. A correct type lets the app show the right plan.
- `unclear` exists so that vague messages, general questions and ordinary conflicts are not forced into an abuse type [docs/ml/DATA.md "unclear definition"].

**What we'd say if challenged**
- "The model only suggests. The person always confirms, and can pick a card themselves."
- "`unclear` is a real class, trained with 733 examples [data/processed_v2/build_stats.json], including look-alike hard cases, so the model can say 'I don't know'."

---

## 2. Timeline

**In one sentence:** v1 compared five model families and shipped XLM-R base (test macro-F1 0.826). v2 rebuilt the data, compared four candidates, and shipped XLM-R large (test macro-F1 0.985) on a new, sealed test set.

**What we did (dates and times from the git log, Dhaka time)**

| Date / time | Commit | Event |
|---|---|---|
| 2026-12-05 19:28 | `e6abd17` | Repository created |
| 2026-12-05 20:41 | `b0c6f5e` | Data download, Stage 2 generation, preprocessing |
| 2026-12-05 20:55 | `bc3904c` | Trainers, evaluation, Kaggle runner, selection, FastAPI service |
| 2026-12-05 21:50 | `08a1b69` | M1 baseline and M5 validation results (first results) |
| 2026-12-06 03:41 | `4dc23b7` | Kaggle M3 imported (6/6 runs) |
| 2026-12-06 04:20 | `d8a8825` | Kaggle M2 imported (Stage-1 ablation) |
| 2026-12-06 05:16 | `002e59b` | Kaggle M4 imported |
| 2026-12-06 10:21 | `f20cb99` | v1 winner M4_text_raw, one-time test, export |
| 2026-12-06 10:39 | `518a3cd` | **PREREG_v2 committed**: targets, data protocol and selection rule written before any v2 data or model |
| 2026-12-06 15:07 | `a7e6be7` | Amendments A1–A4, generators, B/D trainer recipe, v2 notebooks |
| 2026-12-06 18:19 | `cf98ee7` | **test_v2 sealed** (Step-5 writer, language quota, length gate) |
| 2026-12-07 01:11 | `e631373` | v2 validation report |
| 2026-12-07 02:26 | `563337c` | Val metrics for V2A/V2B/C, int8, Docker p95 repeats |
| 2026-12-07 02:32 | `67b23e6` | **Amendment A8** (latency rule), written before re-measurement |
| 2026-12-07 03:11 | `dd6c3d4` | V2D imported; A8 latency measured |
| 2026-12-07 03:22 | `7e9cfa0` | **Selection locked** (V2B) before test_v2 was opened |
| 2026-12-07 03:26 | `a314d5f` | **test_v2 evaluated once** |
| 2026-12-07 03:38 | `ec02bac` | v2 shipped; model card, changelog and README updated |

**Exact details**
- **v1 candidates** [docs/ml/REPORT.md §3]:
  - M1: TF-IDF + logistic regression.
  - M2: BanglaBERT.
  - M3: BanglishBERT.
  - M4: XLM-R base.
  - M5: a few-shot API LLM, as a reference only.
- **v1 result:** winner M4_text_raw, val 0.877 (0.849–0.901) and test 0.826 (0.781–0.871), n = 254. Its weakest class was `unclear` at 0.526 [docs/ml/REPORT.md §1, §5].
- **Why v2:**
  - v1 missed its own 0.85 test target, and `unclear` recall was 0.385 [docs/ml/REPORT.md §5–6; README.md roadmap].
  - v1's training data came from one writer, Claude Opus, with 1,249 rows [docs/ml/DATA.md].
  - The old test set had been opened, so it could no longer be used to choose anything [docs/ml/PREREG_v2.md §2].
- **v2 candidates** [docs/ml/PREREG_v2.md §3]:
  - V2A: XLM-R base.
  - V2B: XLM-R large.
  - C: an ensemble.
  - V2D: a distilled base student.
  - An int8 version of each.

**Why this choice:** v2 was pre-registered after v1, so the v2 rules could not be shaped by v2 results.

**What we'd say if challenged:** "v1's test set was used once and then retired. v2 has a brand-new test set from a writer that never wrote training data, sealed by hash before any v2 training."

---

## 3. Data

### 3a. Public datasets for Stage 1

**In one sentence:** 8 public Bangla/Banglish abuse-comment datasets were mapped to 4 coarse classes (sexual, threat, harassment, neutral) to give the model a general sense of abusive language before the main task.

**What we did:** downloaded, mapped, PII-scrubbed, normalised and deduplicated across datasets, then split 95/5, stratified, with seed 42 [docs/ml/DATA.md].

**Exact details** [docs/ml/DATA.md]

| Dataset | Source | License | Rows after dedup | Mapping to sexual / threat / harassment / neutral | Excluded |
|---|---|---|---|---|---|
| harassment44k (Bangla Facebook comments) | GitHub raw `dataset.csv` | MIT | 34,508 | sexual / threat / troll / not bully | religious |
| BenCyber | Mendeley `w727tnt32v` v1 | CC BY 4.0 | 8 | Sexual Aggression / Violent Extremism / Harassment / Neutral | — (almost all rows were copies of harassment44k) |
| Bangla Multilabel Cyberbully | Mendeley `sz5558wrd4` v3 | CC BY 4.0 | 6,730 | sexual flag / threat flag / bully flag / no flag | rows with only religious or spam flags |
| Bengali Cyber Bullying (faisal) | Kaggle `moshiurrahmanfaisal/bangla-cyber-bullying-dataset` | CC BY-NC-SA 4.0 | 1 | sexual / Threat / troll / Neutral | Political |
| BD-SHS | Kaggle `naurosromim/bdshs` | CC BY 4.0 / MIT | 10,161 | — / callToViolence / gender / — | religion and every other type |
| OMANISHA (misogyny) | Mendeley `87767vkp84` v3 | CC BY 4.0 | 5,269 | sexual harassment / — / derogation / non misogynistic | stereotype |
| BanTH (Banglish YouTube) | Hugging Face `aplycaebous/BanTH` | MIT | 36,002 | — / Abusive, Violence / Gender, Personal Offense / Label 0 | — |
| TB-OLID (Banglish Facebook) | GitHub LanguageTechnologyLab/TB-OLID | AGPL-3.0 (kept out of the repo, not redistributed) | 3,811 | — / — / offensive + individual target / not offensive | offensive with a group or other target |
| BanglaHarassNet | — | — | 0 | — | **Not downloaded:** its page reserves rights for AI training |

- **Totals:** 96,490 rows after dedup; 47,682 cross-dataset duplicates were removed. Stage 1 training used 91,665 rows and Stage 1 validation 4,825 [docs/ml/DATA.md; results/kaggle/V2B/results/V2B_text_raw_stage1_metrics.json].
- **Labels:** neutral 47,612, harassment 26,057, threat 11,520, sexual 11,301 [docs/ml/DATA.md].
- **Language:** Banglish is 41.4% (39,989 rows) and Bangla script 56,501 rows [docs/ml/DATA.md].
- **Multi-label rows** take the most severe label (sexual > threat > harassment) [docs/ml/DATA.md].

**Why this choice:** public data teaches general abusive-language patterns in Bangla and Banglish. That is something synthetic help-seeking messages alone can't give.

**What we'd say if challenged**
- "Stage 1 data is about *abusive comments*, not help-seeking messages, so it only pre-trains the model."
- "Its measured benefit is not proven: v1's only clean ablation showed no gain [docs/ml/REPORT.md §8]."
- "Banglish sexual content is almost absent from public data (33 rows) [docs/ml/DATA.md]."
- "Licensing: one CC BY-NC-SA row and the AGPL TB-OLID data mean non-commercial use until a human resolves it [docs/ml/REPORT.md §13]."

### 3b. Synthetic Stage-2 data (the 9-class task)

**In one sentence:** because no real survivor messages may be used, LLMs wrote fictional first messages for each class, and two other LLMs had to agree on each label before a row was kept.

**What we did**
- **v1:** Claude Opus wrote the training rows. NVIDIA Nemotron Ultra and Google Gemini 3.1 Pro wrote validation and test rows [docs/ml/DATA.md].
- **v2:** three writer families wrote new training rows: Claude Opus, MiniMax M3.1 and Inkling-2-small [docs/ml/PREREG_v2.md §8 A1].
- **v2 audit:** every v2 training row, including the v1 Opus rows, was labelled blind by two judges, Nemotron Ultra and MiniMax M3.1. A row was kept only if **both** returned the intended label [docs/ml/PREREG_v2.md §8 A2; data/processed_v2/build_stats.json].

**Exact details: prompt design** [ml/train/gen_v2.py `PROMPT`, `CONTRAST`, `UNCLEAR_EXTRA`]
- **Content rules:** "short, realistic, FICTIONAL first messages", with typos, missing punctuation, phonetic spelling, mixed-in English, some emoji and regional words.
- **Variety:** the prompt varies who writes (the survivor, a mother, brother, friend or spouse), the platform (Facebook, Messenger, WhatsApp, imo, Instagram, TikTok, Telegram) and the relationship.
- **Training length:** 3 to 60 words, most under 25.
- **Safety rule:** "No real names, no phone numbers, no real addresses or links, nothing sexually explicit or graphic: describe what happened, never depict it."
- **Contrast pairs:** extra rows were written for the classes most often confused: unclear↔stalking, leaked_image↔sextortion and hacked↔fake_profile. Each prompt spelled out what separates the two sides.
- **`unclear`:** 340 raw rows per writer, "3× its v1 training rows", mixing four kinds of message [ml/train/gen_v2.py `RAW_UNCLEAR`].
- **Script mix:** test_v2 targets 45% Bangla script, 40% Banglish, 15% English [ml/train/gen_v2.py `SHARE`]. Training rows came out 1,995 bn / 1,835 Banglish / 767 en [data/processed_v2/build_stats.json].

**Exact details: length gates.** These apply to **test_v2 only**, not to training [docs/ml/PREREG_v2.md §8 A5, A7].
- test_v2 used its own prompt: "most 6 to 12 words, a few up to 20" [DECISIONS 57].
- **Seal gate:** each class's median length had to be 8–16 words. Sextortion was allowed 8–18 words, because a demand makes the message longer (amendment A7).
- Rows were never selected or trimmed by length or difficulty to pass the gate [docs/ml/PREREG_v2.md §8 A7].
- Measured medians at seal: sextortion 13, leaked_image 11, deepfake 13, fake_profile 14, hacked 12, stalking 13, threats 12, doxxing 12, unclear 11 [docs/ml/PREREG_v2.md §7].

**Exact details: deduplication** [ml/train/gen_v2.py `build_train`; ml/train/generate.py `near_dup_mask`]
1. **Exact duplicates:** removed after normalising (lower-case, punctuation removed).
2. **Near duplicates:** character 2–4-gram TF-IDF cosine > 0.9, removed.
3. **Cross-check:** any training row near-identical to a v1 val, test_v1 or test_v2 row was removed. This reads text only and computes no score [docs/ml/PREREG_v2.md §2].

**Funnel: v2 training/validation pool** [data/processed_v2/build_stats.json]

"Raw" counts rows after the empty-text and script check. How many rows were generated before that check is **NOT RECORDED** in this file.

| Step | Inkling-2-small (ik) | MiniMax M3.1 (mm) | Claude Opus, v1 rows (opus) | Claude Opus, new v2 rows (opus2) | Total |
|---|---|---|---|---|---|
| Raw | 2,069 | 2,176 | 1,249 | 150 | 5,644 |
| After exact + near dedup | 2,068 | 2,126 | 1,249 | 150 | 5,593 |
| After cross-dedup vs val/test | 2,068 | 2,126 | 1,249 | 150 | 5,593 |
| Dropped by the 2-judge audit | 32 | 246 | 89 | 6 | 373 |
| Kept after audit | 2,036 | 1,880 | 1,160 | 144 | 5,220 |
| Nemotron agreement rate | 0.994 | 0.923 | 0.969 | 0.987 | — |
| MiniMax agreement rate | 0.990 | 0.923 | 0.946 | 0.960 | — |
| In train_v2 | 1,753 | 1,573 | 1,148 | 123 | **4,597** |
| New rows held out to val_v2 | 283 | 307 | — | 21 | 611 |

- **The 12-row gap:** the Opus v1 rows go from 1,160 kept to 1,148 in train. The code drops a v1 row from train when it shares a near-duplicate group with a held-out validation row [ml/train/gen_v2.py `build_train`, `lone`]. The count is derived from the two numbers above; it is not stored separately.
- **No-answers:** the judges gave none on 20 rows (Nemotron) and 60 rows (MiniMax), which count as disagreement [data/processed_v2/build_stats.json].
- **GLM-5.3:** this third writer produced 0 rows. It was cut after 8 failed jobs (14:10–14:17 on 6 Dec) and replaced by Inkling-2-small [docs/ml/PREREG_v2.md §8 A1].
- **Opus v2 rows:** 150, made up of 60 extra `unclear` plus 15 per side of each confusion pair [DECISIONS 49].

**Funnel: test_v2** [docs/ml/PREREG_v2.md §7, §8 A5–A6; DECISIONS 55–57]

| Step | Count |
|---|---|
| Writer: Mistral Large 4 (first choice) | **all rows discarded**. It could not write Bangla script for the abuse classes; 420 of 538 rows were off-script after 100 jobs |
| Writer: Step-5 (`stepfun-ai/step-5-preview`), first 110 rows (longer prompt, two classes only) | discarded |
| Step-5 rows sent to the 2-judge audit | 1,140 |
| Kept (both judges agreed) | 1,102. Nemotron agreed on 1,132 (99.3%) and MiniMax on 1,107 (97.1%) |
| Seeded random sample to fill every (class, script) cell | **540**: 60 per class, 27 bn / 24 Banglish / 9 en each |
| Rows removed by the test_v2 near-duplicate check | **NOT RECORDED** (the stats file stores only the final counts and hash) |

**Why this choice**
- **Synthetic data:** real messages from survivors can't ethically be collected for a hackathon.
- **Multiple writer families:** they reduce the risk of the model learning one AI's style.
- **Two judges:** they reduce wrong labels. One judge, Nemotron, wrote no training row at all [docs/ml/PREREG_v2.md §8 A2].

**What we'd say if challenged**
- "Labels are the class each message was *written for*, confirmed by two independent LLM judges. We dropped 373 of 5,593 rows, 6.7%, where they disagreed."
- "No human has yet reviewed the 100-row sample. `docs/ml/REVIEW_SAMPLE.csv` has 100 rows and 0 reviewer labels [docs/ml/REVIEW_SAMPLE.csv, untracked]."

### 3c. Splits and leakage

**In one sentence:** training, validation and test are kept apart, and the test set was written by a model that wrote nothing else and was locked by a hash before training.

**What we did**
- **train_v2:** 4,597 rows.
- **val_v2:** 1,085 rows. This is the old v1 validation set (474 rows from Opus, Nemotron and Gemini) plus 611 held-out new rows. The hold-out was a stratified 15%, split by near-duplicate group so no near-copy crosses the line [docs/ml/PREREG_v2.md §2; data/processed_v2/build_stats.json].
- **test_v2:** 540 rows: 60 per class, and per class 27 Bangla script / 24 Banglish / 9 English [data/raw/synthetic/v2/test_v2_stats.json].
- **The seal:** written by Step-5 and sealed 6 Dec 2026 at 18:20 with SHA-256 `fa4da50b8d0975b0dab14ce411e1964a5d7c9d8e151217fbae0f312e849f56d0`, before any v2 model was trained [docs/ml/PREREG_v2.md §7].
- **Writer independence:** Step-5 wrote no training or validation row, never judged, and is not the LLM reference [docs/ml/PREREG_v2.md §8 A6].
- **Packaging:** the Kaggle dataset builder never packs `stage2_test_v2.csv`, and this is tested [DECISIONS 51].

**Exact details: leakage check** [results/v2/leakage_v2.json; DECISIONS 63]
- **Method:** normalised text, exact match, and near match defined as character 5-gram Jaccard > 0.8.
- **Result:** 0 exact and 0 near duplicates within train, val and test_v2, and 0 across train–val, train–test_v2 and val–test_v2.
- **Highest similarity** from any val row to train: 0.463. From test_v2 to train: 0.600, on one row [DECISIONS 63].
- **Handling:** test_v2 text was only hashed into n-grams for this check, never printed or scored [DECISIONS 63].

**Why this choice:** a test set written by an unseen writer checks whether the model learned the *task* rather than a writer's style.

**What we'd say if challenged:** "Zero exact or near copies between any two splits. The closest test row to any training row has a similarity of 0.60, well under the 0.8 duplicate line."

### 3d. Ethics

**In one sentence:** no real survivor data was used anywhere; every Stage 2 message is fictional and AI-written.

**What we did**
- No real survivor messages; team-written messages: 0 [docs/ml/DATA.md; docs/MODEL_CARD.md].
- The prompts forbid real names, numbers, addresses, links and explicit content [ml/train/gen_v2.py `PROMPT`].
- Inputs are PII-scrubbed at training and at serving: phone numbers including Bangla digits, emails, URLs and @handles [docs/MODEL_CARD.md; ml/app.py `prepare`].

**Why this choice:** collecting real abuse reports needs consent, ethics review and partner organisations. None of that is possible in a hackathon, and a leak of such data would harm survivors.

**Limits:** fictional messages are cleaner and more prototypical than real ones, so every score here measures performance on AI-written scenarios only [docs/MODEL_CARD.md "Limitations"].

**What we'd say if challenged:** "Safe for people, but not proof of real-world accuracy. That needs a consented, de-identified real evaluation set with a partner organisation, which we list as required before any public launch [README.md roadmap; docs/ml/REPORT.md §13]."

---

## 4. Pre-registration

**In one sentence:** before seeing results, we wrote down in a committed file exactly how the winner would be chosen and what "good enough" means, so we couldn't cherry-pick afterwards.

**What we did**
- **v1:** the winner rule was "fixed before any results" [docs/ml/REPORT.md §3]. There is no separate v1 PREREG file. The selection code first appears in commit `bc3904c` (5 Dec 20:55), before the first results commit `08a1b69` (21:50) [git log].
- **v2:** `docs/ml/PREREG_v2.md` was committed in `518a3cd` (6 Dec 10:39), before any v2 data was generated or any v2 model trained. Only §7 (Seal) and §8 (Amendments) may change afterwards, append-only and facts only [docs/ml/PREREG_v2.md header].

**Exact details: targets on test_v2** [docs/ml/PREREG_v2.md §1]

| # | Target |
|---|---|
| T1 | macro-F1 ≥ 0.90 (95% CI by 1,000-resample bootstrap, seed 0) |
| T2 | `unclear` F1 ≥ 0.75 |
| T3 | every other class F1 ≥ 0.80 |
| T4 | Banglish-vs-Bangla gap ≤ 3 points |
| T5 | CPU p95 ≤ 400 ms at 2 threads |
| T6 | ECE ≤ 0.05 (15 bins) |
| T7 | precision at the served threshold ≥ 0.90 |

**Exact details: selection rule, on val_v2 only** [docs/ml/PREREG_v2.md §4]
1. **Eligible:** p95 ≤ 400 ms at 2 threads, inside the `ml` Docker image, batch-1 requests through the app's preprocessing, with nothing else running.
2. **Winner:** the highest mean val_v2 macro-F1 over seeds.
3. **Tie** (within 1.0 point): higher `unclear` F1, then the smaller Banglish-vs-bn gap, then the lower p95.
4. **Calibration (§4.4):** if val ECE > 0.05, fit one temperature on val_v2 by minimising NLL and apply it.
5. **Threshold (§4.5):** the lowest value with val precision ≥ 0.90 (at least 5 predictions above it), on the calibrated probabilities.

The per-class floors (0.80, and 0.75 for `unclear`) are targets T2–T3 in §1. The v2 report and SELECTION.md also used them to rule out candidates [ml/train/v2_report.py `FLOOR`; results/v2/SELECTION.md].

**Exact details: amendments** [docs/ml/PREREG_v2.md §8; git log]

| # | What | Why | When written | Before the relevant results? |
|---|---|---|---|---|
| A1 | Third training writer GLM-5.3 → Inkling-2-small | GLM had 8 failed jobs and 0 rows; other families unavailable (404/429/503) | 6 Dec; committed `a7e6be7` 15:07 | Yes: before any training row was audited or used |
| A2 | Judge independence: Nemotron + MiniMax on every row; the test writer never judges | So every row has a judge that wrote none of the training data | 6 Dec; `a7e6be7` | Yes |
| A3 | The M5 (Nemotron) test score is biased upward and is a reference only | test_v2 keeps only rows Nemotron labels as intended | 6 Dec; `a7e6be7` | Yes |
| A4 | Generation mechanics (streaming, reasoning off, 10- and 15-row jobs) | Long replies stalled or lost the JSON | 6 Dec; `a7e6be7` | Yes |
| A5 | test_v2 language-mix and style decisions; seal gate | Mistral wrote only 7% Bangla script; early rows were long and one-class | 6 Dec; committed with the seal `cf98ee7` 18:19 | Yes: before sealing and before any v2 model |
| A6 | test_v2 writer Mistral Large 4 → Step-5 | Mistral couldn't write Bangla script for the abuse classes | 6 Dec; `cf98ee7` | Yes |
| A7 | Seal length gate: 8–16 words, sextortion 8–18 | Sextortion messages describe a demand and run longer | 6 Dec; `cf98ee7` | Yes |
| A8 | Latency eligibility = **median** p95 over 10 runs, 20 warm-ups, all other containers stopped | Single runs of V2B varied 358–415 ms around the 400 ms limit | 7 Dec 02:32; `67b23e6` | **Partly.** Written *after* the earlier V2B latency runs were seen (`563337c`, 02:26), but *before* any measurement under the new rule and before test_v2 was opened |

**Why this choice:** pre-registration stops a team from trying many things and reporting only the best. Amendments are allowed only to record facts, never to change targets or the test.

**What we'd say if challenged on A8**
- "A8 is the one amendment written after we had seen relevant numbers. The old rule didn't say how to handle repeated latency measurements, and V2B's five single runs straddled the limit: 375.9, 415.1, 360.2, 358.0, 408.2 ms [DECISIONS 65]."
- "The interim report used the last run (408.2 ms), which would have made V2B ineligible and V2A the leader [DECISIONS 65]."
- "A8 fixed a median-of-10 method, applied to every candidate, before any measurement under it. It was committed before test_v2 was opened, so no test result influenced it."
- "Under A8, V2B's median was 336.6 ms, and all ten of its runs were ≤ 343.1 ms [results/v2/latency_a8.json]."

---

## 5. Models compared, in plain language

**In one sentence:** we tried simple word-counting, three Bangla-aware or multilingual "reading" models of two sizes, a team of models voting together, a small model taught by the big one, and compressed versions of each.

**What each one is**
- **TF-IDF + logistic regression (M1).** Counts which character and word pieces appear (char 2–5 and word 1–2 n-grams) and learns a weight for each. Fast and tiny (2 MB) [docs/ml/REPORT.md §3; results/leaderboard.md].
- **BanglaBERT (M2, `csebuetnlp/banglabert`).** A transformer pre-trained on Bangla script only. It reads Banglish only after transliteration [docs/ml/REPORT.md §3].
- **BanglishBERT (M3, `csebuetnlp/banglishbert`).** A transformer whose vocabulary also covers Latin script [DECISIONS 9].
- **XLM-RoBERTa base (M4, V2A, V2D, `FacebookAI/xlm-roberta-base`).** A transformer pre-trained on text in about 100 languages, including Bangla and English.
- **XLM-RoBERTa large (V2B, `FacebookAI/xlm-roberta-large`).** The same family, bigger: more layers and more parameters. The checkpoint is 1.12 GB in fp16 [results/v2/SELECTION.md].
- **Ensemble C.** The three V2B seeds run one after another, with their probabilities averaged. The top-3 runs among A and B were all V2B [DECISIONS 63].
- **Distillation (V2D).** A small (base) "student" model is trained to copy the probability outputs of the big "teacher" (ensemble C) as well as the true labels [DECISIONS 64].
- **int8.** The same model with its weights stored as 8-bit integers instead of 16/32-bit floats (`torch.quantization.quantize_dynamic` on Linear layers). Faster, but less precise [docs/ml/PREREG_v2.md §3].

**Key ideas, for a smart 15-year-old**
- **Fine-tuning:** start from a model that already "reads" language well, then train it a little more on our 9-class task. Like a good reader learning a new topic.
- **Stage 1 / Stage 2:**
  - Stage 1 trains on 91,665 public abusive comments with 4 rough classes.
  - Stage 2 trains on our 4,597 help-seeking messages with the 9 real classes [docs/ml/DATA.md; build_stats.json].
- **Seeds:** the random starting point for training. Training three times with seeds 13, 42 and 2026 shows how much the result depends on luck [docs/ml/PREREG_v2.md §3].
- **Distillation:** a big, slow teacher shows a small, fast student not just the answer but how sure it is about each option.
- **Temperature scaling:** the model's confidence numbers can be too high or too low. Dividing the model's raw scores by one number T, fitted on validation data, makes "80% sure" mean right about 80% of the time. It never changes which label wins. V2B was *under*-confident, so T = 0.7329, below 1, makes it more confident [results/v2/SELECTION.md; DECISIONS 65].

**Why this choice**
- XLM-R handles Bangla script, Banglish and English in one model, with no transliteration step.
- v1 showed that transliteration made every model worse (see §7) [docs/ml/REPORT.md §7].

**What we'd say if challenged:** "We didn't pick XLM-R by preference: it won v1's pre-registered comparison against BanglaBERT and BanglishBERT, and V2B won v2's [docs/ml/REPORT.md §4; results/v2/SELECTION.md]."

---

## 6. Training setup

**In one sentence:** all transformer training ran on free Kaggle Tesla T4 GPUs in notebooks built to survive crashes. Each model was trained with three seeds.

**What we did**
- **GPU:** Kaggle Tesla T4 [results/kaggle/V2A|V2B|V2D/results/summary.json "gpu"].
  - The notebooks were saved with the "GPU T4 x2" accelerator [DECISIONS 26]. The trainer uses one CUDA device [ml/train/train_transformer.py].
  - Quota: about 25 h of the 30 h/week were left when v2 started [docs/ml/PROGRESS.md].
- **Local machine:** an AMD Ryzen 9 5900HX laptop CPU [DECISIONS 40]. The local PyTorch is the CPU build (`torch==2.15.0+cpu`) [ml/requirements.txt].
  - The laptop's GPU model, and the reason it wasn't used, are **NOT RECORDED** in the repository.
  - v1 also ran some Stage-2-only "CPU runs" as insurance while the Kaggle queue was stuck: 24–78 min per seed [docs/ml/REPORT.md §9].

**Exact details: hyperparameters** [ml/train/train_transformer.py defaults; ml/train/kaggle_runner.py `B_ARGS`; results/kaggle/*/results/*/metrics_s*.json]

| Setting | M2–M4 (v1), V2A, V2D | V2B (XLM-R large) |
|---|---|---|
| Learning rate | 2e-5 | 1e-5 |
| Batch | 32 | 8, with gradient accumulation 2 (effective 16) |
| Layer-wise LR decay | none (1.0) | 0.9 |
| Label smoothing | 0 | 0.1 |
| Warmup | 10% | 10% |
| Weight decay (AdamW) | 0.01, none on bias/LayerNorm | same |
| Max length | 128 tokens | 128 tokens |
| Epochs | Stage 1: 2; Stage 2: up to 10 | same |
| Early stopping | Stage 2: stop after 2 epochs without val macro-F1 gain | same |
| Gradient clipping | 1.0 | 1.0 |
| Precision | fp16 mixed precision on GPU | same |
| Seeds | 13, 42, 2026 | 13, 42, 2026 |
| Distillation (V2D only) | soft labels from teacher C; KD weight α 0.5, temperature 2 (trainer defaults) [DECISIONS 50, 64] | — |

**Exact details: training time** [results/kaggle/*/results/*stage1_metrics.json, metrics_s*.json, summary.json]

| Model | Stage 1 (min; Stage-1 val macro-F1) | Stage 2 per seed: minutes (epochs run, best epoch) | Whole session |
|---|---|---|---|
| V2A | 23.7 (0.754) | s13 3.2 (7, 5); s42 3.2 (7, 5); s2026 4.6 (10, 9) | 53.3 min |
| V2B | 87.8 (0.729) | s13 16.4 (8, 6); s42 18.4 (9, 7); s2026 18.6 (9, 7) | 148.2 min |
| V2D | 25.9 (0.754) | s13 4.9 (10, 10); s42 4.7 (10, 9); s2026 4.7 (10, 9) | 47.4 min |
| v1 M2 | 15.0 (0.759) [REPORT §8] | — | 19.4 min |
| v1 M4 | 23.9 (0.756) [REPORT §8] | about 1.4 min per seed [REPORT §9] | 36.1 min |
| v1 M3 | 14.8 / 15.7 [REPORT §8] | — | NOT RECORDED |

- **v2 GPU total:** 53.3 + 148.2 + 47.4 = 248.9 min, about 4.15 GPU-hours (the sum of the three summary files).
- **v1 GPU total:** NOT RECORDED, because the M3 session time and the lost M3 run are not stored.
- **Library versions on Kaggle:** torch 2.11.0+cu130, transformers 5.20.2 [metrics_s42.json].

**Exact details: crash safety** [DECISIONS 24–27, 30, 39, 59]
- **Per-run saving:** after every run, the notebook saves the fp16 checkpoint, metrics, validation predictions and an atomic partial zip.
- **Resume:** saved runs are skipped. Stage 1 runs once and is reused by all seeds.
- **Watchdog:** a 15-minute silence watchdog kills a stuck step and moves on. Heartbeat lines print every 2 min.
- **Downloads and auth:** Hugging Face authentication comes from a Kaggle Secret. The model is pre-downloaded with retries, and an offline-load check runs first.
- **Run All:** it always reaches the final cell; errors are recorded in `summary.json`.

**Exact details: incidents and lessons**

| Incident | What happened | Lesson / fix |
|---|---|---|
| Stuck queue (v1) | Batch GPU kernels stayed QUEUED for 2.5 h or more [DECISIONS 15–18] | Switched to interactive notebooks, pushed with Quick Save and started with Run All |
| Stuck queue (v2) | The V2A batch run stayed QUEUED for about 3 h [DECISIONS 60] | Interactive runs again |
| Notebook bug | Config embedded as JSON (`false`), so every kernel would crash [DECISIONS 17] | `repr(cfg)` plus a test that compiles every cell |
| **Lost M3 run** | "Error Starting Kernel" during zipping restarted the session; with "No persistence" every result was wiped [DECISIONS 23] | Per-run saving, partial zips, resume, persistence "Files only" |
| M3 stall | GPU and CPU idle 40+ min with no output; root cause not proven [DECISIONS 29] | Watchdog, heartbeat, HF auth, pre-download [DECISIONS 30] |
| Download failures | Browser downloads of the large v2 zips failed [DECISIONS 63] | Zips split into 700 MB parts in private Kaggle datasets, fetched by CLI, joined and checked by MD5 and `testzip` |
| Import race | Two importers ran at once on M4 (v1) and V2A (v2) [DECISIONS 38, 63] | Both stopped; imported once |
| LLM reference cut off | First Nemotron val run scored 0.046: `max_tokens=60` cut its answer [DECISIONS 13] | `max_tokens=2000`; rerun |
| Stale serving image | The Docker image predated temperature support in `ml/app.py`, so the first v2 smoke test returned uncalibrated confidences [DECISIONS 67] | Image rebuilt; API now matches offline probabilities exactly |

**Every Kaggle result was re-checked locally**
- Each imported checkpoint was reloaded on CPU as float32 and re-scored on validation [docs/ml/REPORT.md §9; DECISIONS 63].
- v2 local and Kaggle scores agree within 0.001 on all 9 runs [docs/ml/PROGRESS.md].

**Why this choice:** free GPUs with a weekly quota, and notebooks that kept crashing, made crash safety more valuable than speed.

**What we'd say if challenged:** "We lost one whole run (M3) once. After that every seed saved itself, so a crash could cost at most the run in progress."

---

## 7. Results

### 7a. v1 leaderboard (val n = 474; test n = 254) [results/leaderboard.md; docs/ml/REPORT.md §4–5]

| Model | Val macro-F1 (95% CI) | Lowest class F1 | bn / Banglish / en | p95 ms (laptop, 4 threads) |
|---|---|---|---|---|
| **M4_text_raw (v1 winner)** | 0.876 (0.849–0.901) | 0.788 (unclear) | 0.896 / 0.853 / 0.884 | 44.0 |
| M3_text_raw_s2only_cpu | 0.865 (0.837–0.889) | 0.770 (unclear) | 0.914 / 0.811 / 0.866 | 48.0 |
| M4_text_raw_s2only_cpu | 0.852 (0.823–0.878) | 0.734 (unclear) | 0.886 / 0.825 / 0.829 | 44.0 |
| M1_text_raw (TF-IDF) | 0.851 (0.815–0.880) | 0.660 (unclear) | 0.862 / 0.857 / 0.796 | 1.7 |
| M3_text_raw | 0.851 (0.821–0.876) | 0.739 (stalking) | 0.916 / 0.786 / 0.833 | 48.0 |
| M2_text_bn_s2only (disqualified: p95) | 0.670 (0.623–0.709) | 0.640 | 0.911 / 0.554 / 0.274 | 980.7 |
| M5 Nemotron Ultra (reference) | 0.991 (0.981–0.998) | 0.962 | 0.990 / 0.990 / 1.000 | 11,226.7 |
| M5 gpt-5.5 (reference) | 0.985 (0.974–0.996) | 0.932 | 0.981 / 0.990 / 0.986 | 5,206.9 |

**v1 test, evaluated once:**
- M4_text_raw: 0.826 (0.781–0.871), accuracy 0.835, `unclear` F1 0.526 [docs/ml/REPORT.md §5].
- Its precision at the 0.39 threshold was 0.838 on test against 0.900 on val [DECISIONS 42].
- M5 Nemotron reference: 0.969 (0.947–0.988) [docs/ml/REPORT.md §5].

### 7b. v2 validation leaderboard (val_v2 n = 1,085) [results/v2/leaderboard_v2.csv]

Mean over 3 seeds ± sd, except the ensembles, which give a single value.

| Entry | Val macro-F1 | bn / Banglish / en | unclear F1 | ECE (after T) | p50 / p95 ms | Size MB |
|---|---|---|---|---|---|---|
| V2A | 0.9481 ± 0.0055 | 0.959 / 0.930 / 0.965 | 0.906 | 0.040 (0.018) | 66.3 / 92.4 (A8) | 573.2 |
| **V2B** | **0.9799 ± 0.0019** | 0.990 / 0.965 / 0.990 | 0.955 | 0.062 (0.006) | 244.8 / 336.6 (A8) | 1,136.9 |
| V2D | 0.9519 ± 0.0051 | 0.957 / 0.940 / 0.967 | 0.923 | 0.028 (0.015) | 66.2 / 94.1 (A8) | 573.2 |
| C (V2B ×3, probability mean) | 0.9817 | 0.992 / 0.966 / 0.994 | 0.955 | 0.066 (0.007) | 772.0 / 1,072.0 | 3,410.7 |
| V2B-ens3 (V2B ×3, logit mean) | 0.9827 | 0.992 / 0.968 / 0.994 | 0.955 | 0.068 (0.007) | 772.0 / 1,072.0 | 3,410.7 |
| V2A-int8 | 0.7590 ± 0.0395 | 0.780 / 0.728 / 0.782 | 0.643 | 0.109 (0.074) | 21.1 / 34.1 | 872.8 |
| V2B-int8 | 0.8028 ± 0.0293 | 0.836 / 0.754 / 0.829 | 0.599 | 0.085 (0.095) | 63.1 / 102.1 | 1,347.8 |
| V2D-int8 | 0.8588 ± 0.0159 | 0.881 / 0.830 / 0.868 | 0.774 | 0.060 (0.043) | not measured | 872.8 |
| C-int8 | 0.8299 | 0.863 / 0.783 / 0.851 | 0.616 | 0.071 (0.070) | 200.6 / 345.4 | 4,043.4 |
| V2B-ens3-int8 | 0.8306 | 0.857 / 0.792 / 0.851 | 0.624 | 0.080 (0.083) | 200.6 / 345.4 | 4,043.4 |

- **Per-seed val macro-F1** [results/v2/report_v2.json]:
  - V2A: s13 0.9501, s42 0.9419, s2026 0.9523.
  - V2B: s13 0.9799, s42 0.9817, s2026 0.978.
  - V2D: s13 0.9461, s42 0.9555, s2026 0.954.
- **V2B s42 per-class val F1** [results/v2/report_v2.json]: sextortion 0.984, leaked_image 0.984, deepfake 0.991, fake_profile 0.979, hacked 0.983, stalking 0.983, threats 0.977, doxxing 1.000, unclear 0.955.
- **V2B s42 per-script val F1:** bn 0.992, Banglish 0.966, en 0.994.

### 7c. v2 test (test_v2, n = 540, evaluated once) [results/v2/test_v2_scores.json]

| Model | Role | Macro-F1 (95% CI, 1,000 resamples) | CI, 10,000 resamples | Accuracy | bn / Banglish / en | ECE with T (raw) | Val → test |
|---|---|---|---|---|---|---|---|
| **V2B s42 + T** | **SELECTED** | **0.9852 (0.974–0.9947)** | 0.974–0.9944 | 0.9852 | 0.9834 / 0.9861 / 0.9876 | 0.006 (0.0663) | 0.9817 → 0.9852 (+0.0035) |
| V2A s2026 | reference only | 0.976 (0.9611–0.9886) | 0.9621–0.9881 | 0.9759 | 0.9591 / 0.9907 / 0.9876 | 0.0202 (0.0192) | 0.9523 → 0.976 (+0.0237) |
| V2D s42 | reference only | 0.9741 (0.96–0.9867) | 0.9596–0.9866 | 0.9741 | 0.9752 / 0.9674 / 0.9876 | 0.0195 (0.0392) | 0.9555 → 0.9741 (+0.0186) |

Script slices: bn n = 243, Banglish n = 216, en n = 81.

**Per-class F1 on test_v2 (60 rows each)** [results/v2/test_v2_scores.json]

| Class | V2B s42 (P / R / F1) | V2A s2026 F1 | V2D s42 F1 |
|---|---|---|---|
| sextortion | 0.984 / 1.000 / 0.992 | 1.000 | 1.000 |
| leaked_image | 0.968 / 1.000 / 0.984 | 0.975 | 0.950 |
| deepfake | 1.000 / 0.967 / 0.983 | 0.992 | 0.975 |
| fake_profile | 1.000 / 0.983 / 0.992 | 1.000 | 0.984 |
| hacked | 1.000 / 1.000 / 1.000 | 0.983 | 0.992 |
| stalking | 0.952 / 0.983 / 0.967 | 0.948 | 0.949 |
| threats | 1.000 / 0.983 / 0.992 | 0.983 | 0.992 |
| doxxing | 0.984 / 1.000 / 0.992 | 0.984 | 0.984 |
| unclear | 0.983 / 0.950 / 0.966 | 0.919 | 0.942 |

**Targets, V2B on test_v2: all met** [results/v2/test_v2_scores.json]

| Target | Value |
|---|---|
| T1 | 0.9852 |
| T2 | 0.9661 |
| T3 | 0.9672 (lowest other class) |
| T4 | 0.27 points |
| T5 | 336.6 ms |
| T6 | 0.006 |
| T7 | 0.9852 at coverage 1.0 |

No class is below its floor.

**Confusion-matrix summary: the 8 test errors** (true → predicted) [results/v2/confusion/test_v2_V2B_s42.csv]:

| True → predicted | Count |
|---|---|
| deepfake → leaked_image | 2 |
| unclear → stalking | 2 |
| unclear → doxxing | 1 |
| stalking → unclear | 1 |
| fake_profile → stalking | 1 |
| threats → sextortion | 1 |

532 of 540 correct. The references made 13 errors (V2A) and 14 errors (V2D).

**test_v1, seen, for continuity only:** V2B s42 0.96 (0.9347–0.9828), n = 254. Banglish 0.9232 (n = 105), bn 0.9814 (n = 104), en 1.0 (n = 45). Nemotron rows 0.95 and Gemini rows 0.9777 [results/v2/test_v2_scores.json "test_v1_seen"].

### 7d. Calibration [results/v2/SELECTION.md; results/v2/test_v2_scores.json]

| | ECE before T | ECE after T (T = 0.7329) |
|---|---|---|
| Val (V2B s42) | 0.0576 | 0.005. T is fitted and scored on val, so this is optimistic |
| Test (V2B s42) | 0.0663 | **0.006** |

V2B was under-confident; label smoothing 0.1 is the stated likely reason [DECISIONS 65].

### 7e. Latency (amendment A8) [results/v2/latency_a8.json]

p95 in ms; 10 runs per model, interleaved V2A → V2B → V2D; 20 warm-ups + 200 requests per run; `TORCH_THREADS=2`; Docker; all other containers stopped. Weights were measured from copies outside OneDrive (`C:\pt_models`) [DECISIONS 66].

| Run | V2A | V2B | V2D |
|---|---|---|---|
| 1 | 108.6 | 336.0 | 94.5 |
| 2 | 92.4 | 342.6 | 95.2 |
| 3 | 94.2 | 332.9 | 96.2 |
| 4 | 90.5 | 337.1 | 90.7 |
| 5 | 92.0 | 331.4 | 92.9 |
| 6 | 91.8 | 334.1 | 93.2 |
| 7 | 92.4 | 337.7 | 93.8 |
| 8 | 94.0 | 334.3 | 91.5 |
| 9 | 93.3 | 343.1 | 94.4 |
| 10 | 91.9 | 337.5 | 96.0 |
| **Median** | **92.4** | **336.6** | **94.1** |

- **Drift control:** v1 M4, measured once: p50 71.3, p95 102.1 ms. The same model measured 83.3 ms on 6 Dec [results/v2/latency_a8.json; docs/ml/REPORT.md §10].
- **API smoke test** through the HTTP endpoint, 20 messages: p50 276.8, p95 365.2 ms [results/v2/smoke_api.json].

### 7f. Model size

- **V2B s42 checkpoint:** fp16, 1,119,847,434 bytes, SHA-256 `ffde70966c9b6688471b18f79e11a3637cdcd0deed297e379eda64e1089a2be8` [results/v2/SELECTION.md].
- **Served float32 export:** 2.24 GB [docs/MODEL_CARD.md].
- **Leaderboard sizes:** V2A/V2D 573.2 MB and V2B 1,136.9 MB [results/v2/leaderboard_v2.csv].

### 7g. The transliteration finding (v1) [docs/ml/REPORT.md §7]

- Converting Banglish to Bangla script ("text_bn") used a T5 transliterator with a character error rate of **0.759** on 500 BanTH rows.
- It rewrote 100% of the Banglish rows and 100% of the English rows in val, which is 56% of val.
- text_bn was worse for every model measured:

| Model | text_raw | text_bn |
|---|---|---|
| M1 | 0.851 | 0.657 |
| M3 | 0.851 | 0.648 |
| M4 | 0.877 | 0.618 |

- Transliteration also pushed p95 to 896–1,047 ms, so every text_bn variant failed the 400 ms limit.
- v2 therefore uses raw text only [docs/ml/PREREG_v2.md §3].

### 7h. The int8 finding [results/v2/leaderboard_v2.csv; DECISIONS 63]

| Model | fp32 val macro-F1 | int8 val macro-F1 | Drop |
|---|---|---|---|
| V2A | 0.948 | 0.759 | −0.189 |
| V2B | 0.980 | 0.803 | −0.177 |
| V2D | 0.952 | 0.859 | −0.093 |

- **Mean-to-mean drop:** −0.09 to −0.19. The best-seed drop the report records is up to −0.21 [results/v2/leaderboard_v2.csv notes: V2B best-seed drop 0.1796, V2A 0.1491, V2D 0.1067; docs/MODEL_CARD.md].
- **Not the engine and not the head:**
  - The engine was ruled out: x86 inside Docker 0.759 vs onednn on Windows 0.7685.
  - The classifier head was ruled out: keeping it fp32 gave 0.806.
  - Per-channel quantisation gave 0.824.
- **v1 drops the same way:** 0.898 → 0.724 [DECISIONS 63].

**What we'd say if challenged:** "int8 was faster but lost up to a fifth of macro-F1, so we didn't ship it."

---

## 8. Selection

**In one sentence:** we locked the winner in a git commit, then opened the test set exactly once, then shipped.

**What we did (exact order)**
1. **Lock (commit `7e9cfa0`, 7 Dec 03:22).** `results/v2/SELECTION.md` and `selection_v2.json` record:
   - the winner, V2B_text_raw_s42;
   - T = 0.7329 and threshold 0.0;
   - the checkpoint SHA-256 and the eligibility table.

   Before the lock, the test pipeline was dry-run on **val**; it reproduced the val scores exactly [DECISIONS 67].
2. **Test (commit `a314d5f`, 03:26).** One pass scored V2B (+T) and, as references, V2A and V2D [results/v2/test_v2_scores.json, which records `lock_commit`].
3. **Ship (commit `ec02bac`, 03:38).** Served from a float32 export outside the repo; docs updated [DECISIONS 67].

**About the commit ids:** this repository uses git's SHA-256 object format [`git rev-parse --show-object-format` → `sha256`]. So each full commit id is 64 hexadecimal characters; for example, the lock commit is `7e9cfa0189d52a66974d3540863f9a509077fb55d8785bdbf9ecd9ac5afaa8dc`. Short forms such as `7e9cfa0` are its first 7 characters. A commit id is a fingerprint of the commit's content and history, so the lock can't be altered afterwards without changing the id.

**Why V2B won** [results/v2/SELECTION.md]
- It had the highest mean val macro-F1 among eligible entries: 0.9799, ahead of V2D (0.9519) and V2A (0.9481) by more than 1.0 point, so no tiebreak applied.
- §4 doesn't name which seed ships, so the best val seed (s42, 0.9817) was shipped. It is the same checkpoint that was timed in A8.

**Why the others were excluded** [results/v2/SELECTION.md]
- **C and V2B-3seed (the ensembles):** p95 1,072 ms, over the 400 ms limit.
- **V2A-int8, V2B-int8, C-int8, V2B-ens3-int8:** below at least one per-class floor.
- **V2D-int8:** clears the floors, but its p95 was not measured, and its val macro-F1 (0.8588) is far below V2B's.

**The run-once guard** [ml/train/v2_final.py; ml/tests/test_v2_final.py]
- `v2_final test` refuses to run unless `SELECTION.md` is committed.
- Before reading test_v2, it writes a marker file, and it refuses if that marker or the scores file already exists.
- A unit test checks the refusal.
- Running it a second time printed "test_v2 already evaluated once; refusing to evaluate again" [DECISIONS 67].

**What we'd say if challenged:** "The winner is in a commit made 4 minutes before the test commit, and the scores file names the lock commit. Our code physically refuses a second test run."

---

## 9. Honest limitations

**In one sentence:** the numbers are strong on AI-written messages, but they don't yet show performance on real survivors' messages.

| Limitation | Evidence | How the pilot / partner review addresses it |
|---|---|---|
| **Synthetic data only** | All Stage 2 rows are AI-written; 0 real or team-written rows [docs/ml/DATA.md] | Fictional-case pilot 8–12 Dec with 10 or more testers [PLAN.md D6; README.md roadmap]. A real, consented, de-identified evaluation set with a partner is required before launch [docs/ml/REPORT.md §13] |
| **Short messages** | test_v2 asked for "most 6 to 12 words"; class medians 11–14 words [DECISIONS 57; docs/ml/PREREG_v2.md §7] | The pilot uses free-form typing by testers. Real long, mixed messages remain untested |
| **Judge filtering makes test easier** | test_v2 kept only rows both Nemotron and MiniMax labelled as intended (1,102 of 1,140). MiniMax also wrote 1,573 training rows [docs/ml/PREREG_v2.md §7; build_stats.json] | Partner review of labels; a real-data set not filtered by LLM judges |
| **Test > val (+0.0035)** | 0.9852 vs 0.9817 [results/v2/test_v2_scores.json] | Treated as a warning, not a win (see Q5 in §13) |
| **Small n** | 540 rows, 60 per class; 95% CI 0.974–0.995. One message moves a class F1 by about 1–2 points [docs/MODEL_CARD.md] | Larger real evaluation set later |
| **No real-world validation** | None recorded | Pilot, then partner evaluation |
| **Possible bias: dialects, code-mixing, spelling** | Banglish is the weaker script on older writers: 0.923 vs 0.981 on test_v1, and 0.966 vs 0.992 on val [test_v2_scores.json; report_v2.json]. Regional dialect coverage is **NOT RECORDED** | Pilot testers writing in their own dialects; partner review |
| **No human label review yet** | REVIEW_SAMPLE.csv: 100 rows, 0 reviewed | Human review of the sample (assigned to Eva in PREREG_v2 §2) |
| **The threshold never abstains** | §4.5 gives 0.0, because val precision is already 0.98 [results/v2/SELECTION.md] | The user confirms every suggestion; only `unclear` shows the cards |
| **Latency headroom is thin** | 336.6 ms against a 400 ms limit, on this laptop [results/v2/latency_a8.json] | V2A/V2D (about 92–94 ms) or v1 as fallbacks |
| **LLM reference not re-run** | M5 not scored on test_v2 [docs/ml/PREREG_v2.md Outcome] | Can be run later as a reference only |
| **Stage 1 licenses** | AGPL-3.0 TB-OLID and one CC BY-NC-SA row [docs/ml/REPORT.md §13] | Non-commercial use until a human decides |

**What we'd say if challenged:** "We report these ourselves. Our claim is 'it separates AI-written scenarios very well', not 'it is 98.5% accurate on real people'."

---

## 10. How it runs in the product

**In one sentence:** a small FastAPI service on CPU takes the typed message, scrubs personal details, returns a label with a calibrated confidence and an action, and stores nothing.

**What we did**
- `POST /classify {"text": ...}` returns `{label, confidence, action, model, scores}`, and `GET /health` reports the model id and threshold [ml/app.py].
- **Decision rule:** if the label is `unclear` or confidence < threshold → `ask_or_show_cards`; otherwise → `confirm_with_user` [ml/app.py].
  - The v2 threshold is 0.0, so only `unclear` shows the cards [results/v2/SELECTION.md].
  - ARCHITECTURE.md still shows the v1 values (threshold 0.39, xlm-roberta-base). It was not updated in the ship commit [ARCHITECTURE.md].
- **Temperature:** served probabilities are softmax(logits / 0.7329), read from `serving.json` [ml/app.py `scores_for`; docs/MODEL_CARD.md].
- **Deployment:** `docker-compose.yml` mounts the float32 export from `C:/pt_models/V2B_s42` as `MODEL_DIR`.
  - Fallback to v1, which is baked into the image: `ML_MODEL_DIR=/app/ml/model docker compose up -d ml` [docker-compose.yml].
- **Privacy:**
  - The typed text is "processed in memory" and "gone when the reply is sent" [docs/PRIVACY.md].
  - Request text is never logged [docs/ml/REPORT.md §11].
  - PII is scrubbed before the model sees it [ml/app.py `prepare`].
- **CPU latency:** p95 336.6 ms at 2 threads (A8 median); HTTP smoke test p95 365.2 ms [results/v2/latency_a8.json; results/v2/smoke_api.json].

**Why this choice:** CPU-only serving needs no GPU server. The confirm step keeps a human in charge of the decision.

**What we'd say if challenged:** "If the big model is too slow somewhere, one environment variable switches back to v1. V2A and V2D are measured alternatives at about 92–94 ms."

---

## 11. Reproducibility

**Commands** (from the module docstrings and DECISIONS; Python 3.14 locally [DECISIONS 4])

```bash
# v1 data and models
python -m ml.train.download                         # public datasets (see DATA.md)
python -m ml.train.generate                         # v1 synthetic rows
python -m ml.train.data all                         # processed splits
python -m ml.train.baseline                         # M1
python -m ml.train.select_winner                    # v1 leaderboard and selection (val)

# v2 data
python -m ml.train.gen_v2 gen mm ik                 # training writers (resumable)
python -m ml.train.gen_v2 test                      # test_v2 (Step-5, audit, seal gate)
python -m ml.train.gen_v2 build                     # train_v2 / val_v2 (dedup, 2-judge audit, hold-out)

# v2 training on Kaggle (Run All in the editor), then import
python -m ml.train.kaggle_runner push V2A           # also V2B, V2D
python -m ml.train.import_kaggle --model V2A --zip <joined res_V2A.zip>

# v2 candidates, report, latency (val only)
python -m ml.train.v2_candidates ensemble --no-teacher
python -m ml.train.v2_candidates int8 V2A           # also V2B, V2D
PT_STAGE=C:/pt_models python -m ml.train.v2_candidates a8
python -m ml.train.v2_report                        # leaderboard_v2.csv, report_v2.json
python -m ml.train.v2_report leak                   # leakage_v2.json

# selection, single test, export, serve
python -m ml.train.v2_final lock
python -m ml.train.v2_final test                    # refuses a second run
python -m ml.train.v2_final export                  # C:/pt_models/V2B_s42
docker compose build ml && docker compose up -d ml
python -m pytest -q ml/tests                        # 60 tests passed on 7 Dec [DECISIONS 67]
```

**Where the weights are**
- **Private Kaggle datasets** of 700 MB parts: `pashe-thakbo-res-v2a`, `pashe-thakbo-res-v2b`, `pashe-thakbo-res-v2d` [DECISIONS 63, 66].
- **Locally:** imported under `results/kaggle/<MID>/` (git-ignored), and the served export in `C:\pt_models\V2B_s42` [docs/MODEL_CARD.md].
- **Weights are never in git** [.gitignore].

**Checksums**

| Item | Checksum |
|---|---|
| res_V2A.zip | MD5 `04873ed949b374a2490e0f7b2286dc65` (1,543 MB) [ml/train/kaggle_runner.py `RES_ZIP_MD5`; DECISIONS 63] |
| res_V2B.zip | MD5 `7782c9808a459dd8efff36fc425d122a` (3,097 MB) [same] |
| res_V2D.zip | MD5 `eb38b3ce6d5a125203d012cb38fbc9ae` (1,543 MB) [DECISIONS 66] |
| test_v2 (`stage2_test_v2.csv`) | SHA-256 `fa4da50b8d0975b0dab14ce411e1964a5d7c9d8e151217fbae0f312e849f56d0` [docs/ml/PREREG_v2.md §7] |
| V2B s42 `model.safetensors` (fp16) | SHA-256 `ffde70966c9b6688471b18f79e11a3637cdcd0deed297e379eda64e1089a2be8` [results/v2/SELECTION.md] |
| v1 result zips (M2, M3, M4) | NOT RECORDED |
| Served fp32 export | NOT RECORDED |

**Environment versions**
- **Serving:** `ml/requirements.txt` pins torch 2.15.0+cpu, transformers 5.26.0, tokenizers 0.23.3, safetensors 0.8.0, scikit-learn 1.9.1, numpy 2.5.5, fastapi 0.165.2, uvicorn 0.55.0.
- **Docker base image:** python:3.14-slim [ml/Dockerfile].
- **Training on Kaggle:** torch 2.11.0+cu130, transformers 5.20.2 [results/kaggle/V2B/results/V2B_text_raw/metrics_s42.json].
- **Local CLI:** kaggle 2.2.5 [ml/requirements-train.txt].

---

## 12. Glossary

| Term | Plain meaning |
|---|---|
| Classifier | A program that puts each input into one of a fixed set of categories |
| Label / class | One of the 9 categories (8 abuse types + `unclear`) |
| Precision | Of the messages the model put in a class, the share that really belong there |
| Recall | Of the messages that really belong to a class, the share the model found |
| F1 | One score combining precision and recall (their harmonic mean); 1.0 is perfect |
| Macro-F1 | The F1 averaged over the 9 classes equally, so a small class counts as much as a big one |
| Accuracy | The share of all messages labelled correctly |
| Confusion matrix | A table of true class against predicted class; everything off the diagonal is a mistake |
| Validation set | Data used to choose between models and settings |
| Test set | Data kept hidden until the very end and used once, to report the final score |
| Overfitting | Learning the training examples too specifically, so the model does worse on new ones |
| Data leakage | Test or validation information sneaking into training, which makes scores look better than they are |
| Near-duplicate | Two texts that are almost the same; we used character n-gram similarity to find them |
| n-gram | A run of n characters or words; "abc" has character 2-grams "ab" and "bc" |
| Jaccard / cosine similarity | Two ways to score how much two texts overlap, from 0 (nothing shared) to 1 (identical) |
| Bootstrap | Resampling the test set many times with replacement to see how much a score could vary |
| 95% CI | The range that the bootstrap says the true score likely falls in |
| Seed | The random starting point of a training run |
| Fine-tuning | Further training of a pre-trained model on our specific task |
| Transformer | The neural-network design behind BERT-style models; it reads a whole sentence at once |
| Pre-trained model | A model already trained on lots of general text before we use it |
| Stage 1 / Stage 2 | Our two training steps: public abusive comments (4 classes), then help-seeking messages (9 classes) |
| Epoch | One full pass over the training data |
| Early stopping | Stopping training when validation stops improving |
| Learning rate | How big each training update step is |
| Layer-wise LR decay | Lower layers get smaller learning rates, so general knowledge changes less |
| Label smoothing | Training against slightly softened targets (not 100% certain) to reduce overconfidence |
| Gradient accumulation | Adding up several small batches before one update, to imitate a bigger batch |
| fp16 / fp32 | 16-bit or 32-bit numbers for model weights; fp16 is smaller and faster on GPU |
| int8 / quantisation | Storing weights as 8-bit integers: smaller and faster, but less precise |
| Ensemble | Several models whose outputs are combined (here, averaged) |
| Distillation | Training a small "student" model to copy a big "teacher" model's outputs |
| Soft labels | The teacher's probabilities for every class, instead of a single right answer |
| Calibration | Whether "80% confident" really means right 80% of the time |
| ECE | Expected calibration error: the average gap between confidence and actual accuracy (0 is perfect) |
| Temperature scaling | Dividing raw scores by a fitted number T to fix calibration; it never changes the predicted class |
| NLL | Negative log-likelihood: the score that temperature fitting minimises |
| Threshold | The minimum confidence for acting on a suggestion |
| Coverage | The share of messages whose confidence passes the threshold |
| Latency | How long one request takes |
| p50 / p95 | The time under which 50% / 95% of requests finish |
| Warm-up requests | The first few requests, not timed, so start-up costs don't count |
| Pre-registration | Writing the evaluation rules down and committing them before seeing results |
| Amendment | A dated, append-only note added to the pre-registration |
| Seal / SHA-256 | A cryptographic fingerprint of the test file, recorded so any change would be visible |
| MD5 | An older file fingerprint, used here to check that downloads arrived intact |
| Commit id | The fingerprint of a git commit; here a 64-character SHA-256 |
| PII scrubbing | Removing phone numbers, emails, links and @handles before processing |
| Transliteration | Rewriting Banglish (Latin letters) in Bangla script |
| Banglish | Bangla written in Latin letters, as typed on phones |
| Code-mixing | Mixing languages inside one message |
| LLM | Large language model (e.g., Claude, Nemotron, MiniMax) |
| LLM judge | An LLM asked to label a message without being told the intended label |
| Kaggle T4 | A free cloud GPU (NVIDIA Tesla T4) on Kaggle notebooks |
| Docker | A way to run the service in a sealed, reproducible container |
| API | The web endpoint the app calls to classify a message |

---

## 13. Hard questions judges may ask

1. **"98.5% is too good to be true?"**
   - It is 98.5% on 540 short, AI-written test messages, macro-F1 0.9852 (95% CI 0.974–0.995) [results/v2/test_v2_scores.json].
   - Those messages passed a two-LLM label filter, so they are clear-cut cases.
   - We claim strong separation of fictional scenarios, not 98.5% on real people.
2. **"What does 0.985 mean in plain words?"**
   - Across the 9 categories, the model's balance of "didn't miss it" and "didn't wrongly flag it" averages 98.5%.
   - Concretely, 532 of 540 test messages got the right label; 8 didn't [results/v2/confusion/test_v2_V2B_s42.csv].
3. **"Why synthetic data?"**
   - Real abuse reports from survivors need consent, ethics approval and a partner. None is possible in a hackathon, and a leak would harm real people.
   - We used 0 real messages [docs/ml/DATA.md] and plan a consented real evaluation with partners before launch [README.md].
4. **"How do you know it works on real messages?"**
   - We don't yet, and we say so.
   - The next steps are the fictional-case pilot (8–12 Dec, 10 or more testers) [PLAN.md] and a consented real evaluation set with partner organisations [docs/ml/REPORT.md §13].
5. **"Why is test higher than val?"**
   - Test 0.9852 vs val 0.9817 (+0.0035). This is within noise: the test CI is 0.974–0.995.
   - A likely, unmeasured reason: test rows were filtered by two judges and were short (6–12 words), so they are easier.
   - A new writer would normally cause a drop, so we treat it as a warning that the test is easy, not as a boast.
6. **"Why not just use ChatGPT/an LLM directly?"**
   - In v1, the few-shot Nemotron reference scored 0.969 on test, but at p95 6.1 s per message and only via an external API [docs/ml/REPORT.md §1].
   - Sending survivors' messages to a third-party API conflicts with our privacy design (text processed in memory only) [docs/PRIVACY.md].
   - Our model runs locally on CPU at p95 336.6 ms.
7. **"What if it misclassifies a dangerous case?"**
   - The user always confirms the suggested type and can choose from the cards [ARCHITECTURE.md §4].
   - If someone is in immediate danger, the app shows emergency numbers at once, before classification [ARCHITECTURE.md §4].
   - Of the 8 test errors, 1 was threats → sextortion [confusion CSV].
8. **"Bias against Banglish or dialects?"**
   - On test_v2, Banglish 0.986 vs Bangla 0.983, a 0.27-point gap.
   - On older writers Banglish is weaker: 0.923 vs 0.981 on test_v1, and 0.966 vs 0.992 on val [test_v2_scores.json; report_v2.json].
   - Regional dialect coverage is NOT RECORDED, so the pilot must test it.
9. **"Why XLM-R, not BanglaBERT?"**
   - BanglaBERT reads only Bangla script, so Banglish must be transliterated. That transliterator has a 0.759 character error rate, and it made every model worse, e.g. 0.670 for BanglaBERT [docs/ml/REPORT.md §7; results/leaderboard.md].
   - It also pushed p95 over 1 s. XLM-R reads all three scripts directly.
10. **"Who labelled the data?"**
    - Each message was written for a target class. Two independent LLM judges (Nemotron Ultra and MiniMax M3.1) had to return that same class blind, or the row was dropped: 373 of 5,593 dropped [build_stats.json].
    - No human has yet reviewed the 100-row sample (0 of 100) [docs/ml/REVIEW_SAMPLE.csv].
11. **"Why 9 classes?"**
    - The 8 abuse types each lead to different first steps in the app's plans.
    - `unclear` lets the model admit a message is vague, a general question or not online abuse, instead of forcing a wrong type [docs/ml/DATA.md].
12. **"Privacy?"**
    - Message text is processed in memory and not stored; request text is never logged; PII is scrubbed before the model [docs/PRIVACY.md; docs/ml/REPORT.md §11].
    - The model runs on our own CPU service, not a third-party API.
13. **"Cost to run?"**
    - In money: NOT RECORDED.
    - Resources: CPU only, 2 threads, a 2.24 GB float32 model, p95 336.6 ms [docs/MODEL_CARD.md; latency_a8.json].
    - Training used free Kaggle T4 time: about 4.15 GPU-hours for v2 [summary.json files].
14. **"Can it be fooled?"**
    - Adversarial robustness was not tested: NOT RECORDED.
    - Someone deliberately misdescribing their situation could get a wrong suggestion, but the user confirms the type and can pick another, so the plan follows the person's choice.
15. **"Did you tune on the test set?"**
    - No. The winner, T and threshold were committed in `7e9cfa0` before test_v2 was read.
    - The test commit `a314d5f` came 4 minutes later, and the code refuses a second test run [ml/train/v2_final.py].
16. **"How do we know you didn't peek at test_v2 earlier?"**
    - Its hash was sealed on 6 Dec 18:20 [PREREG_v2 §7]. The Kaggle dataset builder never packs it (tested) [DECISIONS 51].
    - The only earlier access was a text-only leakage count that computes no score [DECISIONS 63].
17. **"Why did you change the latency rule (A8)?"**
    - V2B's single runs straddled 400 ms (358–415), and the rule didn't say how to combine repeats.
    - A8 (median of 10) was written before any measurement under it, applied to all candidates, and committed before test.
    - It did change V2B from ineligible (last single run 408.2 ms) to eligible (median 336.6 ms) [DECISIONS 65; latency_a8.json].
18. **"Isn't 336 ms too slow?"**
    - It is within the pre-registered 400 ms limit, and all 10 A8 runs were ≤ 343.1 ms. The headroom is thin.
    - V2A/V2D are measured fallbacks at about 92–94 ms [latency_a8.json].
19. **"Why not ship the ensemble? It scored higher."**
    - C/V2B-ens3 scored 0.9817/0.9827 on val, but p95 is 1,072 ms, over the 400 ms limit [leaderboard_v2.csv].
    - Its score is also optimistic, because its members were chosen on val [PREREG_v2 §3].
20. **"Why not int8 to make it faster?"**
    - int8 cut val macro-F1 by 0.09–0.19 (best-seed drop up to 0.21), and most int8 entries fell below the per-class floors [leaderboard_v2.csv].
21. **"Why XLM-R large and not the distilled base model (V2D)?"**
    - The rule picks the highest val score: V2B 0.9799 vs V2D 0.9519, a 2.8-point gap, outside the 1.0-point tie window [SELECTION.md].
    - On test, V2D (reference) scored 0.9741 vs V2B 0.9852.
22. **"Which seed did you ship and why?"**
    - s42, the best V2B seed on val (0.9817 vs 0.9799 and 0.978). §4 doesn't name a seed; SELECTION.md records this choice [SELECTION.md].
23. **"What is temperature scaling doing here?"**
    - V2B was under-confident (val ECE 0.058).
    - Dividing its scores by T = 0.7329 made confidences match accuracy: test ECE 0.066 → 0.006. It never changes which label wins [SELECTION.md; test_v2_scores.json].
24. **"Your threshold is 0.0? So there's no threshold?"**
    - Yes. That is the pre-registered rule applied as written: val precision is already ≥ 0.90 without any cut-off, so the lowest qualifying value is 0.0 [SELECTION.md].
    - We reported it rather than changing it. Only `unclear` triggers the cards, and every suggestion still needs the user's confirmation.
25. **"How small is the test set really?"**
    - 540 messages, 60 per class; 27 Bangla, 24 Banglish and 9 English per class.
    - One message moves a class F1 by about 1–2 points. The 95% CI is 0.974–0.995 [test_v2_scores.json].
26. **"Which classes does it confuse?"**
    - Test errors: deepfake → leaked_image (2), unclear → stalking (2), unclear → doxxing (1), stalking → unclear (1), fake_profile → stalking (1), threats → sextortion (1) [confusion CSV].
27. **"What was wrong with v1?"**
    - Test 0.826, under its 0.85 target. `unclear` F1 was 0.526: half the unclear messages were called stalking. Training data came from one writer [docs/ml/REPORT.md §5–6].
28. **"What changed from v1 to v2?"**
    - Three training writers instead of one, 4,597 vs 1,249 training rows, and 3× the `unclear` rows with hard negatives.
    - Contrast pairs for confused classes, two-judge label audits, a new sealed test set from an unseen writer, and XLM-R large [PREREG_v2 §2–3; build_stats.json].
29. **"Is v1's 0.826 comparable with v2's 0.985?"**
    - No. They are different test sets (254 vs 540 rows, different writers). On v1's old test set, the v2 model scores 0.96, but that set is "seen" and reported for continuity only [test_v2_scores.json].
30. **"Did Stage 1 pre-training help?"**
    - Not proven. In v1, the only clean comparison (BanglaBERT, one seed) showed no gain, and the other two were confounded [docs/ml/REPORT.md §8].
    - All v2 models used Stage 1, and v2 didn't ablate it.
31. **"Why three seeds?"**
    - To show how much the result depends on random luck. V2B's spread is small: sd 0.0019 over seeds 13, 42 and 2026 [leaderboard_v2.csv].
32. **"How long did training take?"**
    - V2B: Stage 1 87.8 min, then 16.4–18.6 min per seed; whole session 148.2 min on a T4.
    - All of v2 took 248.9 GPU-minutes [summary.json; metrics files].
33. **"Could the model just memorise duplicates between train and test?"**
    - Leakage check: 0 exact and 0 near duplicates (5-gram Jaccard > 0.8) between any splits.
    - The most similar test row to any training row has similarity 0.600 [leakage_v2.json; DECISIONS 63].
34. **"Did the LLM that judged the test also write training data?"**
    - Yes, MiniMax wrote 1,573 training rows and is one of the two test judges [build_stats.json; PREREG_v2 §2].
    - Nemotron, the other judge, wrote no training rows. The test writer (Step-5) wrote nothing else. This filter likely makes the test easier (see Q5).
35. **"What about English speakers?"**
    - English test F1 0.9876 (n = 81) [test_v2_scores.json]. English is the smallest slice (15% of test by design), so its estimate is the least certain.
36. **"What if a message mixes two abuse types?"**
    - A mixed case with no clear main type is defined as `unclear` [docs/ml/DATA.md], which shows the cards so the person picks. The model returns one label, not several.
37. **"Is the data sexually explicit?"**
    - No. The prompts forbid explicit or graphic content ("describe what happened, never depict it") and real names, numbers or addresses [ml/train/gen_v2.py `PROMPT`].
38. **"Can you reproduce the result?"**
    - Yes. The commands are in §11. The test file and the shipped checkpoint have recorded SHA-256 hashes, and the result zips have recorded MD5s.
    - Local re-scores matched Kaggle within 0.001 on all 9 v2 runs [PROGRESS.md].
39. **"What hardware does it need?"**
    - A CPU with 2 threads for the measured latency, plus room for the 2.24 GB model. It was measured in Docker on a laptop whose Docker VM has 8 GB [DECISIONS 65].
    - Minimum hardware was not tested: NOT RECORDED.
40. **"What happens if the new model fails in production?"**
    - Set `ML_MODEL_DIR=/app/ml/model` and restart; the v1 model is baked into the image [docker-compose.yml].
41. **"Did anything go wrong during the project?"**
    - Yes:
      - a whole M3 run was lost to a Kaggle restart;
      - queues stuck for hours;
      - a 40-minute stall;
      - failed downloads;
      - a stale Docker image that ignored the temperature.
    - Each is logged with its fix [DECISIONS 23, 29, 60, 63, 67].
42. **"Why did you replace the test writer (Mistral → Step-5)?"**
    - Mistral couldn't write Bangla script for the abuse classes (420 of 538 rows off-script). The swap was recorded in A6 before sealing and before any v2 model existed [PREREG_v2 §8 A6].
43. **"Is 60 tests passing meaningful?"**
    - They are unit tests of the pipeline: notebook generation, training steps, the run-once guard, serving rules and scrub parity. They check correctness of the code, not model quality [DECISIONS 67; ml/tests].
44. **"Who checked the class definitions?"**
    - The definitions are written in code and DATA.md [ml/train/generate.py]. A review by a gender-safety lead or partner is listed as needed, not done [docs/ml/REPORT.md §13].
45. **"Licensing of the training data?"**
    - Stage 1 includes AGPL-3.0 (TB-OLID) and one CC BY-NC-SA row, so use is non-commercial until a human resolves it. BanglaHarassNet was not used, because its page reserves AI-training rights [docs/ml/DATA.md; REPORT.md §13].

---

## Key numbers cheat sheet

1. **Test (test_v2, n = 540, once):** macro-F1 **0.985** (95% CI 0.974–0.995), accuracy 0.985, 532 of 540 correct [results/v2/test_v2_scores.json]
2. **Per script:** Bangla 0.983 · Banglish 0.986 · English 0.988; gap 0.27 points [same]
3. **Weakest classes:** stalking 0.967 · unclear 0.966; all classes above their floors [same]
4. **Validation:** V2B mean 0.980 ± 0.002; shipped seed s42 0.982 [results/v2/leaderboard_v2.csv; report_v2.json]
5. **Calibration:** T = 0.7329; test ECE 0.066 → 0.006 [results/v2/SELECTION.md; test_v2_scores.json]
6. **Latency:** A8 median p95 336.6 ms (2 CPU threads, Docker); limit 400 ms [results/v2/latency_a8.json]
7. **Data:** 4,597 train · 1,085 val · 540 test; 373 of 5,593 rows dropped by the 2-judge audit; 0 real messages [build_stats.json; DATA.md]
8. **References on the same test:** V2A 0.976 · V2D 0.974. v1 (old test) 0.826 [test_v2_scores.json; REPORT.md]
9. **Not shipped:** ensemble (p95 1,072 ms); int8 (−0.09 to −0.19 macro-F1, best seed up to −0.21) [leaderboard_v2.csv]
10. **Integrity:** test sealed by SHA-256 on 6 Dec 18:20; winner locked in `7e9cfa0` before test `a314d5f`; the code refuses a second test run [PREREG_v2 §7; git log]
