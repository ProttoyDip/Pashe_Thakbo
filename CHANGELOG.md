# 📝 Changelog

All notable changes to this project are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added (final build, 12 Dec 2026)
- Voice input `POST /api/voice/transcribe`: local faster-whisper, audio in memory only, with the crisis check on the transcript. The WER harness is in `scripts/wer_eval.py`.
- Evidence log `POST /api/evidence/record`: a hashed log of what she saved, with the exact Evidence Act s65B(1) and (4) words and a certificate guide. It never claims the log is enough for court.
- "Is this abuse?" self-check (`GET`/`POST /api/selfcheck`) and bystander mode (`POST /api/bystander`, SSE), with 9 golden bystander tests (3 situations × 3 languages).
- Parent practice coach (`/api/coach/scenarios`, `/api/coach/lessons`, `POST /api/coach`, SSE): 6 scenarios, an emotional-only teen persona behind a filter, and LIVES feedback that flags blame, shame, punishment, minimising, deleting evidence and confronting. The summary has a family safety plan. Learn mode has 8 lessons and 25 "say this instead" pairs, including "Be there unconditionally" and self-harm warning signs.
- Case file `POST /api/case/build`: timeline, evidence log, PCSW and CID complaint drafts, and a report pack of platform help pages checked on the platforms' own sites (Instagram and TikTok marked not yet verified). Next-step rules `POST /api/case/next`, where each legal claim is backed by its library row.
- Device and account safety `GET /api/device-safety` (Android/iOS × hacked/tracked). The safety-first note comes from the NNEDV Technology Safety Plan, and every step links an official Google, Apple or Facebook help page read on 12 Dec 2026.
- Reply eval `scripts/eval_replies.py` ([docs/EVAL.md](docs/EVAL.md)), an internal check that is not clinical. It scores the 12 golden stories, 9 bystander cases and 15 parent messages 0–2 on empathy, accuracy, no-blame, safety and clarity, and writes a CSV for 2 human raters with a Cohen's kappa report.

- Demo gate: `scripts/demo_local.ps1` runs the API and frontend with Wi-Fi off (MOCK seed library by default; `-Model` uses the local classifier and Whisper). `-Check` runs the 4 demo journeys in `api/tests/test_e2e_demo.py` against the running API.

### Fixed (12 Dec 2026)
- Voice decoding stops at 180 s, so a small low-bitrate file cannot fill memory. At most `VOICE_CONCURRENCY` (default 2) transcriptions run at once; more get the "please type" refusal, so Whisper cannot hold up crisis replies.
- The Evidence Act s65B quotes and certificate guide show only while the library's Evidence Act row is active. Otherwise the app says "confirm with a lawyer (not yet verified)".
- Voice audio could be written to disk: Starlette spools multipart files over 1 MB to a temp file. Uploads now need a Content-Length within the cap and are rejected (413) before parsing, and file parts stay in memory.
- Crisis-first gaps: a too-long or invalid body on any route now gets the crisis check (crisis screen, or a refusal with the numbers that never echoes her words) instead of a bare 422. `/api/complaint/draft` checks her words first. `/api/story` checks the text and the transcript when both are sent. The "No, I'm in danger" tap goes to the crisis screen without a session or a rate limit.
- The coach no longer flags "the shame belongs to the person who did this" / "লজ্জা তার" as shaming. The shame detector now matches shaming phrases, not the bare word.

### Changed (law library v2, 12 Dec 2026)
- Library v2 migration **applied** to Supabase on 12 Dec 2026 (`db/migrations/2026_12_12_library_v2.sql`; undo with `2026_12_12_library_v2_rollback.sql`). There are 62 active law rows, each with an official quote and URL. The 8 old rows are switched off, not deleted. All 10 services are sourced (NLASO 16699, CID Cyber Police Centre, DMP cyber, PCSW), 15 steps are marked `needs_human_review`, and the 4 backup tables are locked (RLS on, no public grants).
- Review workflow: `scripts/approve_rows.py` turns the reviewer's CSV into a review migration (draft only), and [REVIEW_GUIDE.md](docs/REVIEW_GUIDE.md) is the reviewer's one-page guide. Rows the reviewer rejects are hidden by the gateway on every table.
- Event counter allowlist draft (`20261208_bump_allowlist.sql`) now matches the gateway's 12 event names exactly. It is not applied yet.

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
