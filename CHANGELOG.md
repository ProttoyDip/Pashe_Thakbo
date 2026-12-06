# Changelog

All notable changes to this project are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Next.js web app with the two paths, the safety check and the plan view
- Agent with 6 tools and an output guard
- Fine-tuned XLM-R classifier (8 types + `unclear`), chosen on validation by a pre-registered rule; test macro-F1 0.826 on synthetic data

## [0.2.0] - 2026-12-05

### Added
- Supabase project `pashe-thakbo` with Row Level Security; seed of 8 abuse types, 8 laws, 30 steps, 7 services and 5 sources
- `bump()` and `public_totals()` functions for anonymous counts
- FastAPI ML service with PII scrubbing; classifies the text as typed
- Docker Compose for local development
- Kaggle training notebooks (crash-safe per-run saving, resume, watchdog) for BanglaBERT, BanglishBERT and XLM-R
- Repository documentation: README, ARCHITECTURE, DESIGN, PLAN, SECURITY, CONTRIBUTING, CODE_OF_CONDUCT, SUPPORT, SAFETY, PRIVACY and MODEL_CARD

### Changed
- Redesigned after mentor feedback: no login, a family path, minimal optional data, routing to StopNCII and Take It Down instead of storing hashes on the server
- Legal content updated from the old ICT law to the Cyber Security Act 2026

## [0.1.0] - 2026-11-30

### Added
- Concept note, pitch deck and awareness landing page prototype
- Hackathon application submitted
