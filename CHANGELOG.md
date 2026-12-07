# 📝 Changelog

All notable changes to this project are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed (classifier v2, 7 Dec 2026)
- The served classifier is now **V2B_text_raw_s42**: XLM-R large with temperature scaling (T = 0.7329). It was chosen on val_v2 by the pre-registered rule (PREREG_v2 §4 + A8) and locked in a commit before the test was opened ([SELECTION.md](results/v2/SELECTION.md)).
- On test_v2 (n = 540, unseen writer, evaluated once): macro-F1 **0.985** (95% CI 0.974–0.995), accuracy 0.985, `unclear` F1 0.966, ECE 0.006, p95 336.6 ms at 2 threads. All 7 pre-registered targets are met. The data is synthetic; see the [model card](docs/MODEL_CARD.md) limitations.
- `docker-compose.yml` mounts the float32 export from outside the repo (`C:/pt_models/V2B_s42`). v1 stays in the image as a fallback (`ML_MODEL_DIR=/app/ml/model`).
- The `ml` image is rebuilt: the old image predated temperature support in `ml/app.py`.
- int8 is not shipped: it costs 0.10–0.21 macro-F1.

### Added
- Fine-tuned XLM-R classifier v1 (8 types + `unclear`), chosen on validation by a pre-registered rule; test macro-F1 0.826 on synthetic data

### Planned
- Awareness, Privacy and Safety pages
- API gateway and LLM agent with an output guard
- Lawyer and safety-lead review of all content; phone confirmation of every helpline

## [0.3.0] - 2026-12-08

### Added
- 🌐 **Next.js 16 frontend** (`frontend/`) with Bangla as the default language and an English switch
- 🏠 Home page with watercolour illustrations, feature cards and flip-to-learn sign cards
- 🌊 **How to get help** — the River Route with five illustrated steps, a path switch and a still safety check (`/start`)
- 💬 **Bondhu chat** (`/assistant`) — safety check, PII scrubbing, crisis detection, on-device sign suggestions (always confirmed) and sourced plans
- 👀 **Bondhu floating face** — draggable, eyes follow the pointer, tap to chat, hold for emergency help
- 🗂️ **Evidence Kit** — checklist, on-device SHA-256 fingerprints in a Web Worker, evidence log, ZIP/CSV export
- 🧹 **Takedown guide** — 3-question plan with age-safe routing, auto-playing explainer, platform guides, harm-type tabs with templates, memory-only report tracker, myth/fact flip cards, FAQ
- ⚖️ **Law & rights**, 📚 **Resources**, 👨‍👩‍👧 **Family practice coach**, 🚨 **Emergency** page and 👋 **About** page with team polaroids
- 🧪 Unit tests for PII scrubbing, crisis detection, classification, chat state, plan building, evidence, family coach and takedown rules (40 tests)
- 📚 Team-checked seed library with source and *checked on* for every item

### Changed
- 🎨 New brand system: cream / teal / mint / peach / coral / sun, red only for emergencies; Hind Siliguri, Inter and Galada fonts; polaroid and washi-tape style
- 📱 Compact, phone-first layouts with no horizontal scrolling from 320 px
- 🧭 Native scrolling replaced the Lenis smooth-scroll library
- 📄 All documentation rewritten to match the built product

## [0.2.0] - 2026-12-05

### Added
- Supabase project `pashe-thakbo` with Row Level Security; seed of 8 abuse types, 8 laws, 30 steps, 7 services and 5 sources
- `bump()` and `public_totals()` functions for anonymous counts
- FastAPI ML service with PII scrubbing; classifies the text as typed
- Docker Compose for local development
- Kaggle training notebooks (crash-safe per-run saving, resume, watchdog) for BanglaBERT, BanglishBERT and XLM-R
- Repository documentation: README, ARCHITECTURE, DESIGN, PLAN, SECURITY, CONTRIBUTING, CODE_OF_CONDUCT, SUPPORT, SAFETY, PRIVACY and MODEL_CARD

### Changed
- Redesigned after mentor feedback: no login, a family path, minimal optional data, routing to StopNCII and Take It Down instead of storing hashes on a server
- Legal content updated from the old ICT law to the Cyber Security Act 2026

## [0.1.0] - 2026-11-30

### Added
- Concept note, pitch deck and awareness landing page prototype
- Hackathon application submitted
