# 📝 Changelog

All notable changes to this project are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Planned
- Awareness, Privacy and Safety pages
- BanglaBERT classifier service and LLM agent with an output guard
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
- Supabase project design with Row Level Security and anonymous counts
- FastAPI ML service design with PII scrubbing and Banglish transliteration
- Repository documentation: README, ARCHITECTURE, DESIGN, PLAN, SECURITY, CONTRIBUTING, CODE_OF_CONDUCT, SUPPORT, SAFETY, PRIVACY and MODEL_CARD

### Changed
- Redesigned after mentor feedback: no login, a family path, minimal optional data, routing to StopNCII and Take It Down instead of storing hashes on a server
- Legal content updated from the old ICT law to the Cyber Security Act 2026

## [0.1.0] - 2026-11-30

### Added
- Concept note, pitch deck and awareness landing page prototype
- Hackathon application submitted
