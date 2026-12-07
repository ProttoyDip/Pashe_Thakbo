# 🏗️ Architecture

> **Status:** hackathon prototype, December 2026. This describes what is built in `frontend/` today and marks what is planned.
> Owner: Prottoy Saha Dip (AI & backend) · Frontend: S.M. Sao Mio Rashid Sakin.

---

## 1. 🎯 Goals → design decisions

| Goal | Decision |
|---|---|
| Reach a survivor on a cheap Android phone over mobile data | Next.js 16 App Router, server-rendered pages, small client islands, no login |
| Understand Bangla, Banglish and English | On-device keyword classifier today; BanglaBERT service planned behind the same contract |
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
    CLS[Classifier service<br/>optional · POST /classify]

    LIB --> SEED
    LIB -. if configured .-> SUPA
    Next -->|props: publishable rows| PAGES
    PAGES --- MEM
    PAGES --- CRYPTO
    PAGES -. scrubbed text, if NEXT_PUBLIC_CLASSIFIER_URL .-> CLS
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
| Classifier service | — | contract in `lib/chat/classify.ts` | — | 📋 planned |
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
| **ML service** | FastAPI + fine-tuned `csebuetnlp/banglabert`, 8 labels, PII scrub → Banglish transliteration → normalise; `POST /classify → {label, confidence, action}`; confidence < 0.60 → ask with cards |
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
