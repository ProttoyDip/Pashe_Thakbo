# ML data

All numbers in this file come from `data/processed/data_report.json`, `data/raw/download_log.json` and `data/raw/synthetic/*_stats.json`, produced by `python -m ml.train.download`, `python -m ml.train.generate`, `python -m ml.train.audit_nv` and `python -m ml.train.data all`.
No data is committed. `data/` is git-ignored.

## Sources and licenses

| Folder | Dataset | How it was fetched | License | Used in |
|---|---|---|---|---|
| `harassment44k/` | Bangla Text Dataset for Online Harassment Detection (44,001 Facebook comments) | GitHub raw `dataset.csv` | MIT | Stage 1 |
| `bencyber/` | BenCyber (44,001 rows) | Mendeley `w727tnt32v` v1 | CC BY 4.0 | Stage 1 |
| `multilabel/` | Bangla Multilabel Cyberbully, Sexual Harassment, Threat & Spam | Mendeley `sz5558wrd4` v3 | CC BY 4.0 | Stage 1 |
| `faisal/` | Bengali Cyber Bullying Dataset (6,010 rows) | Kaggle `moshiurrahmanfaisal/bangla-cyber-bullying-dataset` | CC BY-NC-SA 4.0 | Stage 1 |
| `bdshs/` | BD-SHS | Kaggle `naurosromim/bdshs` | CC BY 4.0 / MIT | Stage 1 |
| `omanisha/` | OMANISHA (Bengali misogyny, 7,017 rows) | Mendeley `87767vkp84` v3, `dataset.csv` only | CC BY 4.0 | Stage 1 |
| `banth/` | BanTH (37,350 Banglish YouTube comments, with Bangla back-transliteration) | Hugging Face `aplycaebous/BanTH` | MIT | Stage 1, transliteration check |
| `tbolid/` | TB-OLID (5,000 Banglish Facebook comments) | `git clone` LanguageTechnologyLab/TB-OLID | AGPL-3.0: kept out of the repo, not redistributed | Stage 1 |
| — | BanglaHarassNet | **not downloaded**: the page reserves rights for AI training | — | — |

Because `faisal/` is CC BY-NC-SA, the Stage 1 checkpoint is for non-commercial use unless that source is removed and Stage 1 is retrained. After cross-dataset deduplication only 1 `faisal` row remains, so removing it changes almost nothing.

## Stage 1 mapping (4 classes: sexual / threat / harassment / neutral)

| Source | sexual | threat | harassment | neutral | dropped |
|---|---|---|---|---|---|
| harassment44k | sexual | threat | troll | not bully | religious |
| bencyber | Sexual Aggression | Violent Extremism | Harassment | Neutral | — |
| multilabel | sexual flag | threat flag | bully flag | no flag at all | rows with only religious / spam |
| faisal | sexual | Threat | troll | Neutral | Political |
| bdshs | — | callToViolence | gender | — | religion and every other type |
| omanisha | sexual harassment | — | derogation | non misogynistic | stereotype |
| banth | — | Abusive / Violence | Gender, Personal Offense | Label 0 | — |
| tbolid | — | — | offensive + individual target | not offensive | offensive with group/other target |

Multi-label rows take the most severe label (sexual > threat > harassment).
`harassment44k` is mapped first, so it wins on duplicates. `bencyber` and `faisal` are almost entirely copies of it, and 47,682 rows were removed as cross-dataset duplicates in total.
Text is PII-scrubbed (phone numbers including Bangla digits, emails, URLs, @handles), Unicode-normalised with the csebuetnlp normalizer, and split 95/5 stratified (seed 42).

### Stage 1 counts after dedup (96,490 rows; Banglish share 41.4%)

| source        |   harassment |   neutral |   sexual |   threat |   total |
|:--------------|-------------:|----------:|---------:|---------:|--------:|
| banth         |         6569 |     26509 |        0 |     2924 |   36002 |
| bdshs         |         3364 |         0 |        0 |     6797 |   10161 |
| bencyber      |            3 |         5 |        0 |        0 |       8 |
| faisal        |            0 |         0 |        1 |        0 |       1 |
| harassment44k |        10144 |     14153 |     8580 |     1631 |   34508 |
| multilabel    |         3258 |      1907 |     1397 |      168 |    6730 |
| omanisha      |         1527 |      2419 |     1323 |        0 |    5269 |
| tbolid        |         1192 |      2619 |        0 |        0 |    3811 |
| total         |        26057 |     47612 |    11301 |    11520 |   96490 |

| label      |   banglish |    bn |   total |
|:-----------|-----------:|------:|--------:|
| harassment |       7793 | 18264 |   26057 |
| neutral    |      29236 | 18376 |   47612 |
| sexual     |         33 | 11268 |   11301 |
| threat     |       2927 |  8593 |   11520 |
| total      |      39989 | 56501 |   96490 |


Banglish `sexual` is nearly absent (33 rows). Stage 1 teaches almost nothing about Banglish sexual content, which is the main gap in public data for this project.

## Transliteration (text_bn)

Banglish rows are converted to Bangla script with `kazalbrur/BanglishToBanglaTrsnsliteration` (T5, tokenizer `csebuetnlp/banglat5`).
On 500 BanTH rows the character error rate against BanTH's own Bangla column is **0.759**, which is poor. BanTH rows therefore use BanTH's own Bangla column as `text_bn`. Because of this result, M3 and M4 are also trained on the raw text (`text_raw`).

## Stage 2 (9 classes) — all synthetic

| Set | Written by | Rows written | After dedup / audit | Used for |
|---|---|---|---|---|
| opus | Claude Opus (this run) | 1,471 | 1,470 (1 exact duplicate; label audit flagged 1, dropped 0) | 85% train, 15% val |
| nv | NVIDIA `nemotron-3-ultra-550b-a55b` | 360 | 327 (33 dropped in manual audit: off-label, ambiguous or near-copies) | half val, half test |
| gx | Google `gemini-3.1-pro-preview` via the Experiential Labs gateway | 180 | 180 (0 dropped) | half val, half test |
| team | real team-written messages | 0 | — | absent |

All Stage 2 text is fictional, with no real names, numbers or places and nothing sexually explicit. Training uses **only** Claude-written rows, and the test set has **no** Claude-written rows, so a model cannot score well by learning one generator's style. A unit test checks this split.

### Stage 2 counts per split (label × generator/language)

### train
| label        |   opus/banglish |   opus/bn |   opus/en |   total |
|:-------------|----------------:|----------:|----------:|--------:|
| deepfake     |              55 |        58 |        24 |     137 |
| doxxing      |              54 |        54 |        24 |     132 |
| fake_profile |              55 |        59 |        24 |     138 |
| hacked       |              54 |        55 |        24 |     133 |
| leaked_image |              61 |        63 |        24 |     148 |
| sextortion   |              61 |        66 |        24 |     151 |
| stalking     |              55 |        60 |        24 |     139 |
| threats      |              55 |        57 |        24 |     136 |
| unclear      |              56 |        56 |        23 |     135 |
| total        |             506 |       528 |       215 |    1249 |

### val
| label        |   gx/banglish |   gx/bn |   gx/en |   nv/banglish |   nv/bn |   nv/en |   opus/banglish |   opus/bn |   opus/en |   total |
|:-------------|--------------:|--------:|--------:|--------------:|--------:|--------:|----------------:|----------:|----------:|--------:|
| deepfake     |             4 |       5 |       1 |             7 |       7 |       3 |              10 |        10 |         4 |      51 |
| doxxing      |             4 |       5 |       1 |             8 |       8 |       3 |              10 |        10 |         4 |      53 |
| fake_profile |             4 |       5 |       1 |             8 |       7 |       3 |              10 |        10 |         4 |      52 |
| hacked       |             4 |       5 |       1 |             7 |       7 |       3 |              10 |        10 |         4 |      51 |
| leaked_image |             4 |       5 |       1 |             7 |       9 |       3 |              11 |        11 |         4 |      55 |
| sextortion   |             4 |       5 |       1 |             7 |       9 |       3 |              11 |        12 |         4 |      56 |
| stalking     |             4 |       5 |       1 |             8 |       9 |       3 |              10 |        10 |         4 |      54 |
| threats      |             4 |       5 |       1 |             8 |       7 |       3 |              10 |        10 |         4 |      52 |
| unclear      |             4 |       5 |       1 |             7 |       6 |       3 |              10 |        10 |         4 |      50 |
| total        |            36 |      45 |       9 |            67 |      69 |      27 |              92 |        93 |        36 |     474 |

### test
| label        |   gx/banglish |   gx/bn |   gx/en |   nv/banglish |   nv/bn |   nv/en |   total |
|:-------------|--------------:|--------:|--------:|--------------:|--------:|--------:|--------:|
| deepfake     |             4 |       4 |       2 |             7 |       8 |       3 |      28 |
| doxxing      |             4 |       4 |       2 |             8 |       8 |       3 |      29 |
| fake_profile |             4 |       4 |       2 |             8 |       8 |       3 |      29 |
| hacked       |             4 |       4 |       2 |             8 |       7 |       3 |      28 |
| leaked_image |             4 |       4 |       2 |             7 |       8 |       3 |      28 |
| sextortion   |             4 |       4 |       2 |             8 |       9 |       3 |      30 |
| stalking     |             4 |       4 |       2 |             8 |       8 |       3 |      29 |
| threats      |             4 |       4 |       2 |             8 |       6 |       3 |      27 |
| unclear      |             4 |       4 |       2 |             7 |       6 |       3 |      26 |
| total        |            36 |      36 |      18 |            69 |      68 |      27 |     254 |


## Known limits

- Stage 2 has no real victim reports. Every Stage 2 number is **Synthetic-data**: it measures how well a model separates generated scenarios, not how it handles real messages.
- English is a minority in Stage 2 (about 17% of rows).
- The val and test sets are small (474 and 254 rows), so per-class F1 on test rests on 26–30 rows per class. Read the bootstrap CIs.

## `unclear` definition (v2, used for all v2 data)

`unclear` covers four kinds of message:

1. **Vague distress with no identifiable abuse type** ("something bad is happening, please help").
2. **A general question:** how to report, whether something is legal, account settings.
3. **Everyday conflict or worry that is not online abuse:** an argument, a worried parent, a breakup, an ex who calls once.
4. **A mixed case** where no single abuse type is clearly the main one.

Hard negatives belong here: messages that sound like stalking or threats but describe normal worry or a normal argument. The same text is in `ml/train/generate.py` (`DEFINITIONS["unclear"]`). See [PREREG_v2.md](PREREG_v2.md).
