<div align="center">

# 🤝 পাশে থাকবো · Pashe Thakbo

### *"I'll stand by you."*

**A Bangla-first companion that guides survivors of technology-facilitated gender-based violence (TFGBV), and the people who love them, from the first message to real help.**

[![Status](https://img.shields.io/badge/status-hackathon%20prototype-F28E76?style=for-the-badge)](PLAN.md)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-164B49?style=for-the-badge&logo=nextdotjs&logoColor=white)](frontend)
[![Bangla first](https://img.shields.io/badge/বাংলা-first-176F65?style=for-the-badge)](DESIGN.md)
[![Survivor safety](https://img.shields.io/badge/survivor-safety%20first-145C55?style=for-the-badge)](docs/SAFETY.md)

[![License: MIT](https://img.shields.io/badge/code-MIT-244B49)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-64736E)](#-license)
[![No login](https://img.shields.io/badge/login-none-DCECE5)](docs/PRIVACY.md)
[![No trackers](https://img.shields.io/badge/trackers-none-E8F1EC)](docs/PRIVACY.md)
[![Security policy](https://img.shields.io/badge/security-policy-C62828)](SECURITY.md)

[**Design**](DESIGN.md) · [**Architecture**](ARCHITECTURE.md) · [**Plan**](PLAN.md) · [**Safety**](docs/SAFETY.md) · [**Privacy**](docs/PRIVACY.md) · [**Changelog**](CHANGELOG.md)

</div>

> [!IMPORTANT]
> **In danger right now?** Call **999** (national emergency) · **109** (violence against women & children) · **1098** (Child Helpline) · Police Cyber Support for Women (PCSW): **01320-000888**.
> Pashe Thakbo is a guide, not an emergency service, a lawyer or a counsellor.

---

## 📖 Contents

| | | |
|---|---|---|
| [💡 About](#-about) | [🧭 What's inside](#-whats-inside) | [🎨 Design at a glance](#-design-at-a-glance) |
| [🛡️ Safety promises](#️-safety-promises) | [🏗️ How it works](#️-how-it-works) | [🚀 Getting started](#-getting-started) |
| [📁 Project structure](#-project-structure) | [🗺️ Roadmap](#️-roadmap) | [👥 Team](#-team) |
| [🤲 Contributing](#-contributing) | [🙏 Acknowledgements](#-acknowledgements) | [📜 License](#-license) |

---

## 💡 About

Pashe Thakbo is built by **Team Last_Call** (AUST & AIUB) for the **Hackathon on AI and TGBV** at the *11th National Knowledge Fair on SRHR 2026*, organised by Share-Net Bangladesh.

Online abuse — sextortion, leaked images, deepfakes, fake profiles, hacked accounts — usually reaches a survivor **through a phone, in Bangla or Banglish, late at night, with no one to ask.** Pashe Thakbo meets her in that first moment and walks her, and her family, step by step to evidence, removal, legal and emotional help.

> 🌱 **Every fact comes with its source and the date it was last checked.** If we haven't verified something, we don't show it.

| What we know | Why it matters |
|---|---|
| Most women who use social media in Bangladesh report facing online violence | It is common, not rare |
| Around 3 in 4 survivors do not report | Silence, shame and fear come first |
| About half do not know where to report | People can't use a service they don't know about |
| Families often react with blame, or by taking the phone away | The first reaction decides whether she seeks help |

---

## 🧭 What's inside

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

Every page works on a cheap Android phone, in Bangla (default) or English, with **no login** and **nothing saved on a server**.

| | Page | Route | What it does | Status |
|---|---|---|---|---|
| 🏠 | **Home** | `/` | Warm hero, feature cards, "what it looks like" sign cards, family section | ✅ Live |
| 🌊 | **How to get help** | `/help` · `/start` | The *River Route*: five illustrated steps, for "me" or "someone I care about", then a still safety check | ✅ Live |
| 💬 | **Talk to Bondhu** | `/assistant` | Guided chat: safety check → what happened → sign type (always confirmed) → a step-by-step plan from the verified library. Crisis words show emergency help first | ✅ Live (rule-based) |
| 🗂️ | **Evidence Kit** | `/evidence` | Checklist, on-device SHA-256 fingerprints, an evidence log, ZIP / CSV export — nothing uploaded | ✅ Live |
| 🧹 | **Remove harmful content** | `/takedown` | Three-question plan, *how removal works* explainer, platform guides, report tracker, myths & facts | ✅ Live |
| ⚖️ | **Law & rights** | `/legal` | Topics, know-your-rights, documents, legal aid, complaint draft | ✅ Live |
| 📚 | **Resources** | `/resources` | Searchable library of helplines, guides and platform steps with sources | ✅ Live |
| 👨‍👩‍👧 | **For families** | `/family` | Practise what to say with a fictional role-play coach | ✅ Live |
| 🚨 | **Emergency** | `/emergency` | Tap-to-call numbers — the call area never moves | ✅ Live |
| 👋 | **About us** | `/about` | Mission and Team Last_Call, with flip-to-contact team cards | ✅ Live |
| 📣 | Awareness · Privacy · Safety | `/awareness` `/privacy` `/safety` | Honest "in progress" pages | 🔨 In progress |

### 🧩 Things on every page

- 🚪 **Quick exit** — a button and the `Esc` key leave the site at once (`location.replace`).
- 📞 **Help bar** — 999 · 109 · 1098 always one tap away.
- 👀 **Bondhu** — a friendly floating face whose eyes follow you. Tap to chat, hold to open emergency help, drag it anywhere. It never calls anyone by itself.
- 🌐 **বাংলা / English** switch — the only thing remembered on your device.

---

## 🎨 Design at a glance

Soft, hopeful and calm — watercolour illustrations, polaroid photos with washi tape, and a small, strict colour palette.

| Swatch | Token | Hex | Use |
|---|---|---|---|
| ![](https://img.shields.io/badge/-%20%20%20%20%20-F8F7EF?style=flat-square) | `cream` | `#F8F7EF` | Page background |
| ![](https://img.shields.io/badge/-%20%20%20%20%20-176F65?style=flat-square) | `teal` | `#176F65` | Primary buttons, links, trust |
| ![](https://img.shields.io/badge/-%20%20%20%20%20-164B49?style=flat-square) | `teal-dark` | `#164B49` | Headings, dark bands |
| ![](https://img.shields.io/badge/-%20%20%20%20%20-DCECE5?style=flat-square) | `mint` | `#DCECE5` | Chips, soft panels |
| ![](https://img.shields.io/badge/-%20%20%20%20%20-FCEDE5?style=flat-square) | `peach` | `#FCEDE5` | Warm cards, under-18 notes |
| ![](https://img.shields.io/badge/-%20%20%20%20%20-F28E76?style=flat-square) | `coral` | `#F28E76` | Warm accent, hearts |
| ![](https://img.shields.io/badge/-%20%20%20%20%20-F7E5AE?style=flat-square) | `sun` | `#F7E5AE` | Highlights, "checked on" chips, washi tape |
| ![](https://img.shields.io/badge/-%20%20%20%20%20-C62828?style=flat-square) | `danger` | `#C62828` | **Emergencies only** |

**Fonts:** Hind Siliguri (Bangla) · Inter (Latin) · Galada (hand-written captions).
**Motion:** gentle, one-time entrances; nothing on crisis screens; everything stops for `prefers-reduced-motion`.
Full details in **[DESIGN.md](DESIGN.md)**.

---

## 🛡️ Safety promises

| | Promise | How |
|---|---|---|
| 🔐 | **No login, no accounts** | Nothing ties a visit to a person |
| 🫙 | **Nothing typed is stored** | Chat, plans, tracker notes and pasted links live only in the tab's memory |
| 📵 | **No image uploads** | Evidence fingerprints are computed on the device |
| 👁️ | **You never have to see it again** | No previews, no link fetching, no embedded media |
| 🧒 | **Age-safe routing** | 18+ → StopNCII · under 18 **or not sure** → Take It Down + 1098 (tested) |
| 📌 | **Sourced facts only** | Laws, numbers and steps come from the verified library with a source and a checked date |
| 🤞 | **No false promises** | We never say content *will* be removed or give timelines we haven't verified |
| 🧘 | **Crisis screens stay still** | Emergency areas never animate |

Read [docs/SAFETY.md](docs/SAFETY.md) and [docs/PRIVACY.md](docs/PRIVACY.md).

> [!WARNING]
> Legal content is **general information, not legal advice**, and must be checked by a lawyer against [bdlaws.minlaw.gov.bd](http://bdlaws.minlaw.gov.bd) before any public release.

---

## 🏗️ How it works

```mermaid
flowchart LR
    U([👩 Survivor or 👨‍👩‍👧 family]) --> W[Next.js 16 web app<br/>Bangla-first · no login]
    W --> L[(Verified library<br/>seed · or Supabase with RLS)]
    W --> P[Pure rule modules<br/>chat · evidence · takedown · family<br/>unit-tested]
    W --> D[On-device tools<br/>SHA-256 · ZIP/CSV · tracker]
    W -. scrubbed text .-> G[API gateway · FastAPI :8080]
    G --> ML[ML service · FastAPI<br/>XLM-R large, 8 types + unclear]
    G -. being built .-> AG[Agent · LLM<br/>6 tools + output guard]
    AG --> L
    W -.->|anonymous counts only| C[(daily_counts)]
```

- **Server components** read the verified library; **client components** keep everything the visitor enters in memory.
- **Safety rules are pure TypeScript modules with tests** — e.g. "under-18 never gets StopNCII", "PII is scrubbed before any classifier", "crisis words win".
- The BanglaBERT classifier and an LLM agent are **planned** (see [ARCHITECTURE.md](ARCHITECTURE.md)); today Bondhu uses an on-device keyword classifier and always asks the visitor to confirm.

---

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js (TypeScript)**, Tailwind, next-intl (bn/en), Motion, Lenis | Fast, accessible, good for low-end Android phones. See [DESIGN.md](DESIGN.md) |
| Agent | Next.js route handlers + an API LLM with tool calling | Safer than small open models for a sensitive domain |
| ML service | **Python 3.14, FastAPI**, Hugging Face Transformers | CPU inference on the text as typed (bn, Banglish, en) |
| Model | [`FacebookAI/xlm-roberta-large`](https://huggingface.co/FacebookAI/xlm-roberta-large), fine-tuned + temperature-scaled | Won the pre-registered v2 comparison against XLM-R base, a distilled base student, an ensemble and int8 variants ([selection](results/v2/SELECTION.md)); v1 XLM-R base is the fallback |
| Database | **Supabase (PostgreSQL 16)** with Row Level Security | Public read-only library, no personal data |
| Local dev | Docker Compose (Postgres, ML, Adminer) | One command to start everything |

## 🚀 Getting started

**Prerequisites:** Node.js 22.18+ and npm (frontend) · Docker and Docker Compose (ML service and API gateway) · Python 3.14 (training, or running the gateway without Docker). The fine-tuned model is not in git; see the [model card](docs/MODEL_CARD.md).

### Frontend

```bash
git clone https://github.com/ProttoyDip/pashe-thakbo.git
cd pashe-thakbo/frontend
npm install
npm run dev            # → http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build && npm start` | Production build and serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Unit tests for the safety rules (`node --test`) |

### Optional environment variables

Create `frontend/.env.local` (never commit it):

| Variable | Used for | Without it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Live verified library | Falls back to the team-checked seed |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Read-only library access (publishable key **only**) | Seed is used |
| `NEXT_PUBLIC_CLASSIFIER_URL` | Remote classifier (`POST /classify`) | On-device keyword classifier |

---

### Backend: ML service and API gateway

```bash
# v2 model: python -m ml.train.v2_final export   (writes C:/pt_models/V2B_s42, mounted by docker-compose.yml)
# v1 fallback (baked into the image): ML_MODEL_DIR=/app/ml/model docker compose up -d ml
docker compose up -d --build
curl http://localhost:8000/health
```

### Try the classifier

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

## 📁 Project structure

```text
pashe-thakbo/
├── frontend/                  # Next.js 16 app (App Router, TypeScript, Tailwind v4)
│   ├── app/                   # one folder per route: help, assistant, evidence, takedown, legal…
│   ├── components/            # UI by feature + layout/ (header, footer, quick exit) + animations/
│   ├── lib/                   # pure logic: chat/ evidence/ takedown/ family/ legal/ resources/
│   │   └── */__tests__/       # node --test unit tests for the safety rules
│   ├── locales/               # bn.json + en.json (en is typed against bn)
│   └── public/                # illustrations, polaroids, team photos
├── docs/                      # SAFETY · PRIVACY · MODEL_CARD · API · ML_DOSSIER · ml/
├── api/                       # FastAPI gateway for the frontend (:8080); MOCK=1 mode
├── ml/                        # FastAPI classification service + Dockerfile; ml/train/ = data, training, selection
├── db/                        # schema.sql (+ seed/ exported from Supabase)
├── shared/api-types.ts        # TypeScript types generated from openapi.yaml
├── scripts/                   # export_library.py, gen_contract.py
├── docker-compose.yml         # ml + api services
├── .github/                   # issue & PR templates
├── DESIGN.md · ARCHITECTURE.md · PLAN.md · CHANGELOG.md
└── SECURITY.md · CONTRIBUTING.md · CODE_OF_CONDUCT.md · SUPPORT.md · LICENSE
```

---

## 🗺️ Roadmap

- [x] Concept, mentor review and redesign
- [x] Brand system: palette, fonts, polaroid illustration style
- [x] Home, How to get help, Emergency
- [x] Bondhu chat with crisis detection, PII scrubbing and sourced plans
- [x] Evidence Kit, Takedown guide, Law & rights, Resources, Family coach, About
- [x] Unit tests for age routing, crisis detection, PII scrubbing and plan building
- [ ] Awareness, Privacy and Safety pages
- [x] Landing page, database schema and verified library seed
- [x] Fine-tuned classifier reaching macro-F1 ≥ 0.85 on the held-out test set (v2 measured: 0.985, 95% CI 0.974–0.995, n = 540, synthetic; v1 was 0.826)
- [ ] Evaluation on real, consented messages
- [ ] API gateway and LLM agent with 6 tools and an output guard, end to end
- [ ] Lawyer and safety-lead review of all content · confirm every helpline by phone
- [ ] Fictional-case pilot (8–12 Dec 2026)
- [ ] Final presentation, **14 Dec 2026**
- [ ] After the hackathon: partner review (PCSW, legal aid, counsellors) before any public launch
- [ ] After the hackathon: voice chat in Bangla and English (speech-to-text and text-to-speech). Not in the pilot or the final: audio would go to a third-party service, which needs its own consent text and privacy review first

Details in [PLAN.md](PLAN.md).

---

## 👥 Team

<div align="center">

**Team Last_Call** · Ahsanullah University of Science and Technology (AUST) & American International University-Bangladesh (AIUB)

</div>

| | Name | Role |
|---|---|---|
| 🧭 | **Prottoy Saha Dip** | Team lead · AI & backend |
| 🎨 | **S.M. Sao Mio Rashid Sakin** | Frontend developer |
| ✍️ | **Suchismita Sarkar** | UX & Bangla content |
| 💗 | **Eva Jahan** | Gender & survivor-safety lead |
| ⚖️ | **Md. Thouhidul Islam** | Law & referral lead |

Project contact: **prottoysahadip2@gmail.com**

---

## 🤲 Contributing

We welcome help with Bangla content, legal verification, accessibility and code. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

> [!CAUTION]
> **Never** put real survivor stories, screenshots or personal data in issues, pull requests or datasets.

---

## 🙏 Acknowledgements

- **Share-Net Bangladesh** and the mentors of the Hackathon on AI and TGBV
- **StopNCII.org** (SWGfL) and **Take It Down** (NCMEC)
- **CSEBUET NLP** for BanglaBERT (planned classifier)
- WHO, for the LIVES first-line support model

## 📜 License

- **Code:** [MIT License](LICENSE)
- **Written content** (library text and `docs/`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unless a source says otherwise
- Illustrations and team photos belong to their owners and are used with permission
- Third-party models and datasets keep their own licenses. See the [model card](docs/MODEL_CARD.md).
- **Model is for non-commercial use until licence review: Stage 1 includes TB-OLID (AGPL-3.0) and one CC BY-NC-SA row.**

<details>
<summary><b>📝 Citation</b></summary>

```bibtex
@software{pashe_thakbo_2026,
  title  = {Pashe Thakbo: A Bangla-first companion for survivors of technology-facilitated gender-based violence},
  author = {Saha Dip, Prottoy and Rashid Sakin, S.M. Sao Mio and Sarkar, Suchismita and Jahan, Eva and Islam, Md. Thouhidul},
  year   = {2026},
  note   = {Hackathon on AI and TGBV, 11th National Knowledge Fair on SRHR, Share-Net Bangladesh}
}
```

</details>

<div align="center">

---

### পাশে আছি। একা নও।
*We're here. You're not alone.*

</div>
