# Model Card: Pashe Thakbo TFGBV Classifier

> **Status: Planned → training.** The numbers below are targets until the evaluation runs. This card will be updated with measured results and the test-set size.

## Model details

| Field | Value |
|---|---|
| Base model | [`csebuetnlp/banglabert`](https://huggingface.co/csebuetnlp/banglabert) (ELECTRA discriminator) |
| Task | Single-label text classification, 8 classes |
| Labels | `sextortion`, `leaked_image`, `deepfake`, `fake_profile`, `hacked`, `stalking`, `threats`, `doxxing` |
| Preprocessing | PII scrub → Banglish transliteration (`kazalbrur/BanglishToBanglaTrsnsliteration`) → `csebuetnlp/normalizer` |
| Training | lr 2e-5, batch 16, up to 8 epochs, best checkpoint by macro-F1; split 70/15/15 (stratified) |
| Decision rule | confidence ≥ 0.60 → ask the user to confirm; below that → show the 8 cards |
| Developers | Team Last_Call (AUST & AIUB), 2026 |
| Code license | MIT; the base model and datasets keep their own licenses |

## Intended use

- **Use it for:** suggesting which kind of online abuse a message describes, so the app can propose the right steps. **The user always confirms.**
- **Don't use it for:** deciding whether abuse "really" happened, legal decisions, moderation, profiling, or identifying people.

## Training data

| Source | Use | License note |
|---|---|---|
| ~1,200 fictional examples written by the team (bn, Banglish, en) | Main training data | Our own; reviewed by the gender lead |
| BanglaHarassNet (Mendeley `cw6jrvxmhf/1`) | Possible augmentation | CC BY 4.0, but the page reserves rights for AI training, so **we use it only after the authors give permission** |
| Bangla Multilabel Cyberbully / Sexual Harassment / Threat (`sz5558wrd4/3`) | Possible augmentation | Check the license before use |
| BenCyber (`w727tnt32v/1`) | Possible augmentation | Check the license before use |

**No real survivor messages are used.**

## Evaluation

| Metric | Target | Result |
|---|---|---|
| Macro-F1 (test) | ≥ 0.85 | *pending* |
| Per-class F1 (lowest) | ≥ 0.75 | *pending* |
| Banglish vs Bangla F1 gap | ≤ 5 points | *pending* |
| p95 latency (2 vCPU) | < 400 ms | *pending* |

Results will be reported with the test-set size and 95% confidence intervals.

## Risks and limits

| Risk | Mitigation |
|---|---|
| Confusing similar classes (leaked image vs sextortion) | User confirmation; the plans share their safe first steps |
| Weaker on dialects and code-mixing | Banglish examples in training; parity test between bn and Banglish |
| Fictional data doesn't match real language | Partner review before any real use |
| Misuse to profile people | No API for third parties; text is not stored |

## Contact

prottoysahadip2@gmail.com
