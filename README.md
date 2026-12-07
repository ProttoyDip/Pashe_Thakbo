<div align="center">

# পাশে থাকবো · Pashe Thakbo

**A Bangla-first AI companion that guides survivors of online abuse, and their families, from the first message to real help.**

*"I'll stand by you."*

[![Status](https://img.shields.io/badge/status-hackathon%20prototype-orange)](PLAN.md)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-lightgrey)](#license)
[![Made in Bangladesh](https://img.shields.io/badge/made%20in-Bangladesh-006a4e)](#team)
[![Security policy](https://img.shields.io/badge/security-policy-red)](SECURITY.md)
[![Safety first](https://img.shields.io/badge/survivor-safety%20first-0F5257)](docs/SAFETY.md)

[Live landing page](https://claude.ai/artifact/Qtakh99YJDs3FdAartVUXV) · [Concept note](https://claude.ai/artifact/KMQmGWQKoLZL9rwhnVvGyD) · [Architecture](ARCHITECTURE.md) · [Design](DESIGN.md) · [Plan](PLAN.md)

</div>

> [!IMPORTANT]
> **In danger right now?** Call **999** (national emergency) · **109** (violence against women & children) · **1098** (Child Helpline) · Police Cyber Support for Women (PCSW): **01320-000888**.
> Pashe Thakbo is a guide, not an emergency service, a lawyer or a counsellor.

---

## Table of contents

- [About](#about)
- [The problem](#the-problem)
- [What it does](#what-it-does)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Safety, privacy and ethics](#safety-privacy-and-ethics)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Team](#team)
- [Acknowledgements](#acknowledgements)
- [License](#license)
- [Citation](#citation)

## About

Pashe Thakbo is being built by **Team Last_Call** (AUST & AIUB) for the **Hackathon on AI and TGBV** at the *11th National Knowledge Fair on SRHR 2026*, organised by Share-Net Bangladesh.

Technology-facilitated gender-based violence (TFGBV) such as sextortion, leaked images, deepfakes, fake profiles and hacked accounts usually reaches a survivor through a phone, in Bangla or Banglish, late at night, with no one to ask. Pashe Thakbo meets her at that first moment and walks her, and the people who love her, step by step to evidence, removal, legal and emotional help. Every step comes with a verified, dated source.

## The problem

| What we know | Why it matters |
|---|---|
| Most women who use social media in Bangladesh report facing online violence | The problem is common, not rare |
| Around 3 in 4 survivors do not report | Silence, shame and fear come first |
| About half do not know where to report | People can't use a service they don't know about |
| Families often react with blame, or by taking the phone away | The first reaction decides whether she seeks help |
| No Bangla tool guides survivors *and* their families from the first message, with a source for every step | That gap is what we fill |

See the [concept note](https://claude.ai/artifact/KMQmGWQKoLZL9rwhnVvGyD) for the full figures and sources.

## What it does

- 🛡️ **No login, nothing to sign up for.** It starts with a safety check, then two optional questions (age band and gender).
- 🧭 **Two paths:** *"It's happening to me"* and *"It's happening to someone I care about."*
- 🧠 **Understands Bangla, Banglish and English.** An XLM-R classifier sorts the message into 8 abuse types: sextortion, leaked image, deepfake, fake profile, hacked account, stalking, threats and doxxing. If the message is unclear or it isn't confident, it asks instead of guessing. Test macro-F1 0.985 (95% CI 0.974–0.995, n = 540) on synthetic data from an unseen writer ([model card](docs/MODEL_CARD.md), [results](#results)).
- 🤖 **An agent with 6 tools:**
  1. **Verified library:** laws, steps and services, each with a source and the date it was last checked
  2. **Evidence kit:** a screenshot checklist with SHA-256 fingerprints, computed on the device
  3. **Takedown guide:** StopNCII.org for adults, *Take It Down* for under-18s
  4. **Complaint draft:** a ready-to-edit complaint for PCSW or the police
  5. **Help finder:** helplines, legal aid and counselling, with opening hours
  6. **Family coach:** what to say and what not to say, based on WHO LIVES, with optional role-play practice
- 👀 **Bondhu, the helper face:** tap it to chat; hold it for 1 second to open the emergency screen. It never calls anyone automatically.
- 🚪 **Quick exit** on every screen, a help bar that is always visible, and crisis screens with no motion at all.
- 📣 **Awareness landing page:** facts, warning-sign cards, a 60-second quiz, myth-or-fact cards and a pledge with a profile-picture frame.

## How it works

```mermaid
flowchart LR
    U([Survivor or family member]) --> W[Next.js web app<br/>Bangla-first, no login]
    W -->|message, PII scrubbed| ML[ML service · FastAPI<br/>XLM-R, 8 types + unclear]
    ML -->|label + confidence| AG[Agent · LLM<br/>6 tools]
    AG --> T1[(Verified library<br/>Supabase · RLS)]
    AG --> T2[Evidence kit · SHA-256 on device]
    AG --> T3[Takedown guide]
    AG --> T4[Complaint draft]
    AG --> T5[Help finder]
    AG --> T6[Family coach · LIVES]
    AG -->|step-by-step plan with sources| W
    W -.->|anonymous counts only| C[(daily_counts)]
```

Full details are in [ARCHITECTURE.md](ARCHITECTURE.md).

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js (TypeScript)**, Tailwind, next-intl (bn/en), Motion, Lenis | Fast, accessible, good for low-end Android phones. See [DESIGN.md](DESIGN.md) |
| Agent | Next.js route handlers + an API LLM with tool calling | Safer than small open models for a sensitive domain |
| ML service | **Python 3.14, FastAPI**, Hugging Face Transformers | CPU inference on the text as typed (bn, Banglish, en) |
| Model | [`FacebookAI/xlm-roberta-large`](https://huggingface.co/FacebookAI/xlm-roberta-large), fine-tuned + temperature-scaled | Won the pre-registered v2 comparison against XLM-R base, a distilled base student, an ensemble and int8 variants ([selection](results/v2/SELECTION.md)); v1 XLM-R base is the fallback |
| Database | **Supabase (PostgreSQL 16)** with Row Level Security | Public read-only library, no personal data |
| Local dev | Docker Compose (Postgres, ML, Adminer) | One command to start everything |

## Getting started

### Prerequisites

- Node.js 20 or later and pnpm (or npm)
- Docker and Docker Compose
- Python 3.14 (only to train the model outside Docker)
- The fine-tuned model in `ml/model/` (not in git, 1.1 GB): train on Kaggle and export with `python -m ml.train.select_winner --export`; see [docs/ml/REPORT.md](docs/ml/REPORT.md) §14

### 1. Clone and configure

```bash
git clone https://github.com/ProttoyDip/pashe-thakbo.git
cd pashe-thakbo
cp .env.example .env        # fill in the values; never commit .env
```

| Variable | Used by | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | web | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | web | Publishable key only. **Never** use the service-role key in the browser |
| `ML_URL` | web (server) | e.g. `http://localhost:8000` |
| `LLM_API_KEY` | web (server) | Server-side only |
| `POSTGRES_PASSWORD`, `DATABASE_URL` | local Docker DB | Local development only |

### 2. Start the backend

```bash
# v2 model: python -m ml.train.v2_final export   (writes C:/pt_models/V2B_s42, mounted by docker-compose.yml)
# v1 fallback (baked into the image): ML_MODEL_DIR=/app/ml/model docker compose up -d ml
docker compose up -d --build
curl http://localhost:8000/health
```

### 3. Start the web app

```bash
cd apps/web
pnpm install
pnpm dev                    # http://localhost:3000
```

### 4. Try the classifier

```bash
curl -X POST http://localhost:8000/classify \
  -H "Content-Type: application/json" \
  -d '{"text": "o amar chobi diye taka chaitese, na dile sobaike pathabe"}'
# → {"label": "sextortion", "confidence": 0.9, "action": "confirm_with_user", ...}
```

## Results

Classifier v2. Selected on validation by a pre-registered rule; test_v2 was evaluated once, after the winner was locked.

| | macro-F1 (95% CI) | Bangla / Banglish / English | `unclear` F1 | p95, 2 CPU threads |
|---|---|---|---|---|
| **V2B, XLM-R large + T (served)**, test_v2, n = 540 | **0.985 (0.974–0.995)** | 0.983 / 0.986 / 0.988 | 0.966 | 336.6 ms |
| V2B, val_v2, n = 1,085 | 0.982 | 0.992 / 0.966 / 0.994 | 0.955 | |
| V2A, XLM-R base (reference), test_v2 | 0.976 (0.962–0.988) | | 0.919 | 92.4 ms |
| V2D, distilled base (reference), test_v2 | 0.974 (0.960–0.987) | | 0.942 | 94.1 ms |
| v1 M4, XLM-R base (previous), test_v1, n = 254 | 0.826 (0.781–0.871) | | 0.526 | 83.3 ms |

All data is synthetic, and test ≥ val here: the test set is probably easier than real messages. See the [model card](docs/MODEL_CARD.md) before quoting these numbers.

## Project structure

```text
pashe-thakbo/
├── apps/web/                 # Next.js app: UI, agent routes, tools
├── ml/                       # FastAPI classification service + Dockerfile; ml/train/ = data, training, Kaggle, selection
├── db/init/                  # 01_schema.sql, 02_seed.sql (verified library)
├── docs/                     # SAFETY, PRIVACY, MODEL_CARD
├── .github/                  # issue and PR templates, CODEOWNERS
├── docker-compose.yml
├── ARCHITECTURE.md · DESIGN.md · PLAN.md
├── SECURITY.md · CONTRIBUTING.md · CODE_OF_CONDUCT.md · SUPPORT.md
└── CHANGELOG.md · LICENSE
```

## Safety, privacy and ethics

- **Survivor-centred:** we follow the WHO LIVES approach and the UNFPA principles for safe and ethical GBV technology.
- **Minimal data:** no accounts, no chat logs stored on the server, and no images uploaded. Evidence hashing happens on the device.
- **Human help first:** every plan points to a real service, and urgent risk always shows 999, 109 and 1098.
- **Legal caution:** some laws have been misused against victims, so the app advises talking to free legal aid (NLASO, BLAST) before filing.
- **The pilot uses fictional cases only.** No real survivor data is used for testing.

Read [docs/SAFETY.md](docs/SAFETY.md), [docs/PRIVACY.md](docs/PRIVACY.md) and [docs/MODEL_CARD.md](docs/MODEL_CARD.md).

> [!WARNING]
> Legal content reflects our reading of the Cyber Security Act 2026 and related laws. It is general information, **not legal advice**, and must be checked against [bdlaws.minlaw.gov.bd](http://bdlaws.minlaw.gov.bd) before any public release.

## Roadmap

- [x] Concept, mentor review and redesign
- [x] Landing page, database schema and verified library seed
- [x] Classifier training notebook
- [ ] 1,200 labelled training examples, reviewed by the gender lead
- [x] Fine-tuned model reaching macro-F1 ≥ 0.85 on the held-out test set (v2 measured: 0.985, 95% CI 0.974–0.995, n = 540, synthetic; v1 was 0.826)
- [ ] Evaluation on real, consented messages
- [ ] Agent with 6 tools, end to end
- [ ] Fictional-case pilot (8–12 Dec 2026)
- [ ] Final presentation, 14 Dec 2026
- [ ] After the hackathon: partner review (PCSW, legal aid, counsellors) before any public launch

See [PLAN.md](PLAN.md) for the detailed plan.

## Contributing

We welcome help with Bangla content, legal verification, accessibility and code. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) first.
**Never** put real survivor stories, screenshots or personal data in issues, pull requests or datasets.

## Team

**Team Last_Call** · Ahsanullah University of Science and Technology (AUST) & American International University-Bangladesh (AIUB)

| Name | Role | Institution |
|---|---|---|
| **Prottoy Saha Dip** | Team lead · AI & backend · frontend | CSE, AUST |
| **S.M. Sao Mio Rashid Sakin** | Frontend | CSE, AUST |
| **Suchismita Sarker** | UX & Bangla content | CSE, AIUB |
| **Eva Jahan** | Gender & survivor-safety lead | CSE, AIUB |
| **Md. Thouhidul Islam** | Law & referral lead | CSE, AUST |

## Acknowledgements

- **Share-Net Bangladesh** and the mentors of the Hackathon on AI and TGBV
- **CSEBUET NLP** for BanglaBERT and the Bangla normalizer
- The authors of the Bangla harassment and cyberbullying datasets listed in the [model card](docs/MODEL_CARD.md)
- **StopNCII.org** (SWGfL) and **Take It Down** (NCMEC)
- WHO, for the LIVES first-line support model

## License

- **Code** is under the [MIT License](LICENSE).
- **Written content** in `db/init/02_seed.sql` and `docs/` is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unless a source says otherwise.
- Third-party models and datasets keep their own licenses. See the [model card](docs/MODEL_CARD.md).
- **Model is for non-commercial use until licence review: Stage 1 includes TB-OLID (AGPL-3.0) and one CC BY-NC-SA row.**

## Citation

```bibtex
@software{pashe_thakbo_2026,
  title  = {Pashe Thakbo: A Bangla-first AI companion for survivors of technology-facilitated gender-based violence},
  author = {Saha Dip, Prottoy and Rashid Sakin, S.M. Sao Mio and Sarker, Suchismita and Jahan, Eva and Islam, Md. Thouhidul},
  year   = {2026},
  note   = {Hackathon on AI and TGBV, 11th National Knowledge Fair on SRHR, Share-Net Bangladesh}
}
```

<div align="center">

**পাশে আছি। একা নও।** *We're here. You're not alone.*

</div>
