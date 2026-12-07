# 🧠 Model Card: Pashe Thakbo sign classifier

> **Status:** an **on-device keyword classifier is live** in the app today. A fine-tuned **BanglaBERT** model is **planned** behind the same contract. Numbers below are targets until the evaluation runs.

---

## 1. What runs today — `classifyLocal`

| Field | Value |
|---|---|
| Location | `frontend/lib/chat/classify.ts` (runs in the browser) |
| Method | Bangla, Banglish and English keyword patterns per sign type, scored by hits |
| Labels | `sextortion`, `leaked`, `deepfake`, `fake`, `hacked`, `stalking`, `threats`, `doxxing` |
| Input | Text **after** PII scrubbing (`lib/chat/pii.ts`) and crisis check (`lib/chat/crisis.ts`) |
| Output | Ranked suggestions — **never a final answer**; the visitor confirms or picks another type |
| Tests | `classify.test.ts`, `pii.test.ts`, `crisis.test.ts` |

## 2. Planned model — BanglaBERT

| Field | Value |
|---|---|
| Base model | [`csebuetnlp/banglabert`](https://huggingface.co/csebuetnlp/banglabert) (ELECTRA discriminator) |
| Task | Single-label text classification, 8 classes |
| Preprocessing | PII scrub → Banglish transliteration → `csebuetnlp/normalizer` |
| Training | lr 2e-5, batch 16, up to 8 epochs, best checkpoint by macro-F1; split 70/15/15 (stratified) |
| Contract | `POST /classify` → `{label, confidence, action}`; used only when `NEXT_PUBLIC_CLASSIFIER_URL` is set |
| Decision rule | confidence ≥ 0.60 → ask to confirm; below → show the sign cards |

---

## ✅ Intended use

- **Use it for:** suggesting which kind of online abuse a message describes, so the app can propose the right steps. **The user always confirms.**
- **Don't use it for:** deciding whether abuse "really" happened, legal decisions, moderation, profiling or identifying people.

## 📚 Training data (planned)

| Source | Use | License note |
|---|---|---|
| ~1,200 fictional examples written by the team (bn, Banglish, en) | Main training data | Our own; reviewed by the gender lead |
| BanglaHarassNet (Mendeley `cw6jrvxmhf/1`) | Possible augmentation | Only with the authors' permission for AI training |
| Bangla Multilabel Cyberbully / Sexual Harassment / Threat (`sz5558wrd4/3`) | Possible augmentation | Check the license first |
| BenCyber (`w727tnt32v/1`) | Possible augmentation | Check the license first |

**No real survivor messages are used.**

## 📏 Evaluation targets

| Metric | Target | Result |
|---|---|---|
| Macro-F1 (test) | ≥ 0.85 | *pending* |
| Lowest per-class F1 | ≥ 0.75 | *pending* |
| Banglish vs Bangla F1 gap | ≤ 5 points | *pending* |
| p95 latency (2 vCPU) | < 400 ms | *pending* |

## ⚠️ Risks and limits

| Risk | Mitigation |
|---|---|
| Confusing similar classes (leaked vs sextortion) | User confirmation; plans share safe first steps |
| Weak on dialects and code-mixing | Banglish examples; parity test between bn and Banglish |
| Keyword classifier misses unusual wording | Shows all sign cards when nothing matches |
| Misuse to profile people | No third-party API; text is not stored |

Contact: **prottoysahadip2@gmail.com**
