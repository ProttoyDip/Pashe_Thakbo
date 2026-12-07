# 🏗️ Architecture

> **Status:** hackathon prototype, December 2026. This describes what is built in `frontend/` today and marks what is planned.
> Owner: Prottoy Saha Dip (AI & backend) · Frontend: S.M. Sao Mio Rashid Sakin.

---

## 1. 🎯 Goals → design decisions

| Goal | Decision |
|---|---|
| Reach a survivor on a cheap Android phone over mobile data | Next.js 16 App Router, server-rendered pages, small client islands, no login |
| Understand Bangla, Banglish and English | XLM-R large classifier (v2, test macro-F1 0.985 on synthetic data) behind the API gateway; the on-device keyword classifier (`lib/chat/classify.ts`) is the offline fallback. Transliterating Banglish was measured and made every model worse ([REPORT](docs/ml/REPORT.md) §7) |
| **Never invent laws, numbers or services** | Facts come only from the **verified library** and render only when *publishable* (verified/general + source URL + checked date) |
| Hold as little personal data as possible | No accounts, no server-side storage of anything typed, PII scrubbed before any classifier, hashing on the device |
| Safe under failure | Static emergency numbers (`lib/emergency.ts`), help bar and quick exit never depend on any service |

---

## 2. 🗺️ System today

```mermaid
flowchart TB
    subgraph Browser["📱 Phone browser"]
        PAGES[Client islands<br/>chat · planner · tracker · evidence]
        CRYPTO[Web Crypto + Web Worker<br/>SHA-256 fingerprints]
        MEM[(Tab memory only<br/>chat, plans, tracker, links)]
    end
    subgraph Next["⚙️ Next.js 16 server components"]
        LIB[getResourceLibrary · getLegalLibrary]
        SEED[(Team-checked seed<br/>lib/resources/seed.ts · lib/legal/seed.ts)]
    end
    SUPA[(Supabase Postgres + RLS<br/>optional)]
    subgraph Backend["🐍 Backend (Docker · FastAPI)"]
        CLS[API gateway :8080<br/>/api/classify · /api/plan · /api/chat]
        ML[ML service · PII scrub<br/>XLM-R large + T · 9 labels]
    end
    LLM[(API LLM · tool calling<br/>being built)]

    LIB --> SEED
    LIB -. if configured .-> SUPA
    Next -->|props: publishable rows| PAGES
    PAGES --- MEM
    PAGES --- CRYPTO
    PAGES -. scrubbed text, if NEXT_PUBLIC_CLASSIFIER_URL .-> CLS
    CLS --> ML
    CLS -. being built .-> LLM
```

---

## 3. 🧩 Components

| Area | Route | Logic (pure, tested) | UI | Status |
|---|---|---|---|---|
| Home | `/` | — | `components/home/*` | ✅ |
| How to get help | `/help`, `/start` | `lib/helpPath.ts` | `components/help/*` (River Route) | ✅ |
| Bondhu chat | `/assistant` | `lib/chat/` — `pii`, `crisis`, `classify`, `plan`, `machine`, `reply` | `components/chat/*` | ✅ rule-based |
| Evidence Kit | `/evidence` | `lib/evidence/` — `fingerprint`, `log`, `zip` | `components/evidence/*` + hashing worker | ✅ |
| Takedown guide | `/takedown` | `lib/takedown/` — `rules`, `tracker` | `components/takedown/*` | ✅ |
| Law & rights | `/legal` | `lib/legal/` — `library`, `topics`, `seed` | `components/legal/*` | ✅ |
| Resources | `/resources` | `lib/resources/` — `library`, `search`, `seed` | `components/resources/*` | ✅ |
| Family coach | `/family` | `lib/family/coach.ts` | `components/family/*` | ✅ |
| Emergency | `/emergency` | `lib/emergency.ts` | `components/emergency/*` (still) | ✅ |
| About | `/about` | `lib/team.ts` | `components/about/*` | ✅ |
| Awareness · Privacy · Safety | `/awareness` `/privacy` `/safety` | — | `InProgressPage` | 🔨 |
| API gateway | `/api/*` on :8080 | `api/main.py` (contract + `MOCK=1`) | — | 🔨 Phase 1 |
| Classifier (ML service) | `POST /classify` (internal) | `ml/app.py`: XLM-R large + T, v1 fallback in the image | — | ✅ built (Docker) |
| Training pipeline | — | `ml/train/` (Kaggle notebooks from `kaggle_runner.py`) | — | ✅ trained, tested once |
| Database | — | `db/schema.sql` · Supabase `pashe-thakbo` (RLS, public read) | — | ✅ live |
| LLM agent + output guard | — | — | — | 📋 planned |

Shared layout (`components/layout/*`): header, footer with disclaimer, **help bar**, **quick exit** (`lib/quickExit.ts`), language switch, Bondhu FAB.

---

## 4. 💬 Bondhu chat flow (today)

```mermaid
sequenceDiagram
    autonumber
    actor S as Survivor / family member
    participant C as Chat (client)
    participant P as lib/chat (pure)
    participant L as Verified library (props)

    S->>C: Answers the safety check
    alt not safe / crisis words
        C-->>S: Crisis screen — 999 · 109 · 1098 (still, tap to call)
    end
    S->>C: Describes what happened (bn / Banglish / en)
    C->>P: scrubPII(text) → crisis check → classifyLocal()
    P-->>C: Suggested sign types (never final)
    C-->>S: "It sounds like … — is that right?"
    S->>C: Confirms (or picks another type)
    C->>P: buildPlan(types, age, who)
    P->>L: Only publishable resources
    P-->>C: Steps, each with source + checked date
    C-->>S: Plan with tools (evidence, takedown, legal, family)
```

Nothing in this flow is sent to a server unless `NEXT_PUBLIC_CLASSIFIER_URL` is set, and then only the **scrubbed** text.

---

### Target flow with the API gateway and agent (being built)

```mermaid
sequenceDiagram
    autonumber
    actor S as Survivor / family member
    participant W as Web app
    participant A as Agent (/api/chat)
    participant M as ML service
    participant L as LLM
    participant D as Supabase

    S->>W: Choose a path, pass the safety check, answer optional questions
    W->>W: If in immediate danger, show 999 / 109 / 1098 at once
    S->>W: Describe what happened (Bangla, Banglish or English)
    W->>A: POST {text, path, age_band?, gender?}
    A->>M: POST /classify {text}
    M->>M: Scrub phones, emails, URLs and handles
    M-->>A: {label, confidence, action}
    alt label unclear (v2 threshold is 0.0)
        A-->>W: "Is it one of these?" (show the 8 sign cards)
    else confident
        A-->>W: "It sounds like sextortion. Is that right?"
    end
    S->>W: Confirm the type
    W->>A: Confirmed type
    A->>L: System prompt + type + path + tool schemas
    L->>A: Tool calls (library, evidence, takedown, help, ...)
    A->>D: select steps, laws, services (anon, RLS read)
    D-->>A: Rows with source_id and checked_on
    A->>L: Tool results
    L-->>A: Plan text, which may only cite tool results
    A->>A: Output guard: every law, number and URL must come from tool results
    A-->>W: Plan with step cards and sources
    W->>D: rpc bump('plan_shown')
```

---

## 5. 🔒 Safety rules in code

These are pure modules with unit tests (`npm test`, Node's built-in runner):

| Rule | Module | Test |
|---|---|---|
| Phone numbers, emails, links and names are scrubbed before classification | `lib/chat/pii.ts` | `pii.test.ts` |
| Danger / self-harm phrases always win over planning | `lib/chat/crisis.ts` | `crisis.test.ts` |
| Classifier only *suggests*; the user confirms | `lib/chat/classify.ts`, `machine.ts` | `classify.test.ts`, `machine.test.ts` |
| Under 18 never routed to StopNCII | `lib/chat/plan.ts`, `lib/takedown/rules.ts` | `plan.test.ts`, `rules.test.ts` |
| Under 18 **or unknown age** → Take It Down + 1098 + PCSW | `lib/takedown/rules.ts` | `rules.test.ts` |
| Google step only when Google selected; deepfake adds manipulated-content step | `lib/takedown/rules.ts` | `rules.test.ts` |
| Tracker: 7-day "no reply" flag, CSV formula neutralising, neutral file names | `lib/takedown/tracker.ts` | `rules.test.ts` |
| Evidence fingerprints and log are deterministic | `lib/evidence/*` | `evidence.test.ts` |
| Family coach spots blame and reassurance | `lib/family/coach.ts` | `coach.test.ts` |

---

## 6. 📚 Verified library

| Field | Meaning |
|---|---|
| `status` | `verified` · `general` (team-checked practical guidance) · `under_review` · `outdated` · `missing_source` |
| `source` | Authority + URL |
| `checkedOn` | ISO date last checked |
| `reviewedBy` | Reviewer role (e.g. *team · lawyer review pending*) |

`isPublishable()` / `publishable()` gate every fact: only `verified` or `general` rows **with** a source URL **and** a checked date are rendered. Everything else is left out of the UI.

Sources: `getLegalLibrary()` (Supabase when configured, otherwise `lib/legal/seed.ts`) and `getResourceLibrary()` (legal services + `lib/resources/seed.ts`). Emergency numbers come only from `lib/emergency.ts`.

---

## 7. 💾 What is stored where

| Data | Where | Lifetime |
|---|---|---|
| Language choice (`pt-locale`) | `localStorage` | Until cleared |
| Selected help path | `sessionStorage` | This tab; cleared by quick exit |
| Chat, plans, tracker tickets, pasted links, templates | React state (memory) | Until the tab closes |
| Evidence files and fingerprints | Memory + a Web Worker | Until the tab closes; exported only to the visitor's own device |
| Bondhu position | Module memory | Until reload |
| **Anything on a server** | — | **Nothing** |

---

## 8. 📋 Planned (not yet built)

| Piece | Plan |
|---|---|
| **ML service** | ✅ Built: see §10 |
| **LLM agent** | Tool-calling agent over the verified library (library lookup, evidence, takedown, complaint draft, help finder, family coach) with an **output guard** that rejects any number, URL or section not present in tool results |
| **Database** | Supabase project with RLS: `anon` may only read library tables; anonymous daily counts via `security definer` functions |
| **Deploy** | Vercel (web) · Render/Railway (ML) · Supabase (DB) — with a card-only fallback if ML or LLM is down |

---

## 9. 🧭 Architecture decisions

| ID | Decision | Why | Trade-off |
|---|---|---|---|
| ADR-1 | Rule modules first, ML/LLM later behind the same contract | Works offline and is testable today; safe default | Less flexible understanding of free text |
| ADR-2 | Library rows with sources, gated by `isPublishable` | Trust and auditability; no invented facts | Content upkeep needed |
| ADR-3 | No accounts, no server storage | Survivor safety before analytics | No history across visits |
| ADR-4 | Hashing on the device, never uploading images | Intimate images must never leave the phone | No server-side verification |
| ADR-5 | Native scrolling (Lenis removed) | Smooth-scroll libraries caused jumps and fought keyboard use | Less "glide" on some trackpads |
| ADR-6 | Crisis areas marked `data-still` | Calm, predictable emergency UI | Less visual flair there |

---

## 10. 🤖 ML service (built)

| Step | Detail |
|---|---|
| PII scrub | Regexes remove Bangladeshi phone numbers and emails before any processing or logging |
| Classifier | v2 `V2B_text_raw_s42`: `FacebookAI/xlm-roberta-large`, Stage-1 abuse pre-training + 9-label fine-tune (8 types + `unclear`), softmax with temperature T = 0.7329; chosen by the pre-registered rule, test_v2 macro-F1 0.985 ([MODEL_CARD](docs/MODEL_CARD.md)). Fallback: v1 XLM-R base in the image |
| Decision | label `unclear` or confidence < 0.0 (the §4.5 val threshold for precision ≥ 0.90 came out 0.0, so only `unclear` → cards; `threshold.json` in the export) → `ask_or_show_cards`; otherwise → `confirm_with_user` |
| API | `GET /health`; `POST /classify` → `{label, confidence, action, model, scores}` |
| Runtime | `python:3.14-slim`, CPU-only torch, 2 threads; measured p95 336.6 ms (A8 median of 10 runs) in the container (limit 400 ms) |

The training recipe and evaluation are in [docs/MODEL_CARD.md](docs/MODEL_CARD.md).
