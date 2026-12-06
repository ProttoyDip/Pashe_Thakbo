# Architecture

> **Status:** hackathon prototype (December 2026). This document describes the target design and marks what already exists. Owner: Prottoy Saha Dip (AI & backend).

## 1. Goals and constraints

| Goal | Design consequence |
|---|---|
| Reach a survivor at the first moment, often on a cheap Android phone over mobile data | Server-rendered Next.js, a small JavaScript bundle, no login, works with a slow connection |
| Understand Bangla, Banglish and English | Classify the text as typed with a multilingual encoder (XLM-R); transliterating Banglish was measured and made every model worse ([REPORT](docs/ml/REPORT.md) §7) |
| Never invent laws, numbers or services | The agent may only cite rows from the **verified library**; an LLM is never the source of truth |
| Hold as little personal data as possible | No accounts, no chat storage, PII scrubbed before ML, hashing on the device, counts only |
| Safe under failure | If any part fails, show the help bar and the static emergency contacts |

## 2. System context

```mermaid
flowchart TB
    subgraph Client["Phone browser"]
        UI[Next.js pages<br/>landing · paths · plan]
        HASH[Web Crypto<br/>SHA-256 evidence hashes]
    end
    subgraph Vercel["Next.js server (route handlers)"]
        API["/api/chat · agent orchestrator"]
        TOOLS[6 tools]
        RL[Rate limiter]
    end
    subgraph ML["ML service (Docker · FastAPI)"]
        SCRUB[PII scrub]
        CLS[XLM-R · 9 labels]
    end
    LLM[(API LLM<br/>tool calling)]
    DB[(Supabase Postgres<br/>RLS · read-only library)]

    UI -->|HTTPS| API
    API --> RL
    API -->|text| SCRUB --> TR --> CLS
    CLS -->|label, confidence| API
    API <--> LLM
    API --> TOOLS --> DB
    UI -->|rpc bump / public_totals| DB
    UI --- HASH
```

## 3. Components

| Component | Path | Tech | Status |
|---|---|---|---|
| Landing and awareness page | `apps/web/app/(landing)` | Next.js, Tailwind | ✅ Prototype exists as a standalone HTML page; porting it |
| Path flow (safety check → questions → plan) | `apps/web/app/help` | Next.js | 🔨 In progress |
| Agent orchestrator | `apps/web/app/api/chat/route.ts` | TypeScript, LLM SDK | 🔨 In progress |
| Tools | `apps/web/lib/tools/*` | TypeScript | 🔨 In progress |
| ML service | `ml/app.py` | FastAPI, Transformers | ✅ Built; waiting for the trained model |
| Training notebook | `notebooks/Pashe_Thakbo_Classifier.ipynb` | Colab, PyTorch | ✅ Built |
| Database | `db/init/*.sql` · Supabase project `pashe-thakbo` | Postgres 16 | ✅ Live, with the seed loaded |

## 4. Request flow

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
    alt label unclear or confidence < 0.39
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

## 5. The agent and its tools

The LLM chooses which tools to use and writes in plain Bangla. **Facts come only from tools.**

| # | Tool | Input | Output | Data source |
|---|---|---|---|---|
| 1 | `library_lookup` | type, audience, age_band | steps, laws, each with a source | `steps`, `laws`, `sources` |
| 2 | `evidence_kit` | type | screenshot checklist; how to hash on the device | static + client Web Crypto |
| 3 | `takedown_guide` | type, age_band | StopNCII (18+) or Take It Down (under 18), plus platform report links | `steps` |
| 4 | `complaint_draft` | type, the user's own facts (kept on the device) | editable Bangla complaint text for PCSW or the police | template |
| 5 | `help_finder` | need (legal, emotional, police), time of day | services with hours and contact | `services` |
| 6 | `family_coach` | type | LIVES-based say / don't-say guidance, plus an optional role-play script | `steps` (audience = family) |

**Guardrails**
- The system prompt forbids diagnosing, promising outcomes, giving legal advice, or naming anyone as a culprit.
- An **output guard** rejects any phone number, URL or section number in the reply that isn't in the tool results, and then retries once or falls back to a template.
- If the text shows a risk of self-harm or immediate danger, the agent skips planning and shows crisis contacts first.
- Temperature is low, the token budget is fixed, and there is no web browsing.

## 6. ML service

| Step | Detail |
|---|---|
| PII scrub | Regexes remove Bangladeshi phone numbers and emails before any processing or logging |
| Classifier | `FacebookAI/xlm-roberta-base`, Stage-1 abuse pre-training + 9-label fine-tune (8 types + `unclear`), softmax; chosen by a pre-registered rule ([MODEL_CARD](docs/MODEL_CARD.md)) |
| Decision | label `unclear` or confidence < 0.39 (val threshold for precision ≥ 0.90, `ml/model/threshold.json`) → `ask_or_show_cards`; otherwise → `confirm_with_user` |
| API | `GET /health`; `POST /classify` → `{label, confidence, action, model, scores}` |
| Runtime | `python:3.14-slim`, CPU-only torch, 2 threads; measured p95 83.3 ms in the container (limit 400 ms) |

The training recipe and evaluation are in [docs/MODEL_CARD.md](docs/MODEL_CARD.md).

## 7. Data model

```mermaid
erDiagram
    sources ||--o{ laws : cites
    sources ||--o{ steps : cites
    sources ||--o{ services : cites
    abuse_types ||--o{ laws : "applies to"
    abuse_types ||--o{ steps : "has"
    sources { int id PK  text title  text url  date checked_on }
    abuse_types { text code PK  text name_bn  text name_en }
    laws { int id PK  text type_code FK  text act  text section  text summary_bn  int source_id FK }
    steps { int id PK  text type_code FK  text audience  text age_band  int ord  text body_bn  int source_id FK }
    services { int id PK  text name  text contact  text hours  text kind  int source_id FK }
    daily_counts { date day PK  text event PK  int count }
```

- `audience` ∈ {survivor, family, both}; `age_band` ∈ {any, under18, adult}
- `daily_counts.event` ∈ {visit, path_me, path_family, quiz_done, quiz_share, pledge, plan_shown}
- **No table stores messages, names, phone numbers or IP addresses.**

## 8. Security model (summary)

| Layer | Control |
|---|---|
| Database | RLS on every table; the `anon` role can only `select` library tables; `daily_counts` has no policies and is reachable only through the `security definer` functions `bump()` and `public_totals()` |
| Keys | Only the publishable key goes in the browser; the LLM key and service-role key stay on the server |
| Abuse | Rate limits on `/api/chat` and `bump()` per IP hash per minute; the IP hash isn't stored |
| Transport | HTTPS only, HSTS, strict CSP, `Referrer-Policy: no-referrer` |
| Logging | No request bodies in logs; error logs are scrubbed |

See [SECURITY.md](SECURITY.md) for the full policy.

## 9. Deployment

| Environment | Web | ML | DB |
|---|---|---|---|
| Local | `pnpm dev` | `docker compose up` | Docker Postgres or Supabase |
| Demo (14 Dec) | Vercel | Render or Railway (Docker) | Supabase `pashe-thakbo` (ap-south-1) |

**Fallback for the demo:** if the ML service or LLM is down, the web app still runs the card-based flow straight from the library, so the live demo can't fail completely.

## 10. Architecture decisions

| ID | Decision | Why | Trade-off |
|---|---|---|---|
| ADR-1 | Classifier + agent, not just an LLM | Measurable accuracy and fewer hallucinated categories | Two services to run |
| ADR-2 | API LLM rather than a small open model | Small open models show high jailbreak rates; this is a sensitive domain | Cost per request and a dependency on a vendor |
| ADR-3 | Supabase with RLS | Managed Postgres, free tier, the anonymous key is safe by design | Free-tier limits |
| ADR-4 | No accounts and no stored chats | The survivor's safety comes before analytics | No personalised history |
| ADR-5 | Hashing on the device, never uploading images | Intimate images must never leave the phone | Can't check evidence on the server |
| ADR-6 | Every fact from a dated source row | Builds trust and lets reviewers audit it | Content upkeep is needed |
