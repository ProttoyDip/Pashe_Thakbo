<div align="center">

<img src="frontend/app/icon.png" alt="Pashe Thakbo logo" width="96" />

# পাশে থাকবো · Pashe Thakbo

### *"I'll stand by you."*

**A Bangla-first companion for survivors of technology-facilitated gender-based violence (TFGBV) in Bangladesh, and for the people who love them. It goes from the first frightened message to real, verified help.**

[![Live demo](https://img.shields.io/badge/live%20demo-pashe--thakbo.vercel.app-176F65?style=for-the-badge&logo=vercel&logoColor=white)](https://pashe-thakbo.vercel.app)
[![Hackathon](https://img.shields.io/badge/Hackathon%20on%20AI%20%26%20TGBV-SRHR%20Fair%202026-F28E76?style=for-the-badge)](#-about-the-project)
[![Bangla first](https://img.shields.io/badge/বাংলা-first-164B49?style=for-the-badge)](DESIGN.md)

[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](frontend)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.14-009688?logo=fastapi&logoColor=white)](api)
[![XLM-R large](https://img.shields.io/badge/classifier-XLM--R%20large-FFD21E?logo=huggingface&logoColor=black)](docs/MODEL_CARD.md)
[![Whisper](https://img.shields.io/badge/voice-faster--whisper%20(local)-412991)](docs/LOCAL_DEPLOY.md)
[![Supabase](https://img.shields.io/badge/library-Supabase%20%2B%20RLS-3FCF8E?logo=supabase&logoColor=white)](db)
[![Tests](https://img.shields.io/badge/tests-354%20API%20%2B%2068%20web%20passing-2E7D32)](#-quality-and-testing)
[![License: MIT](https://img.shields.io/badge/code-MIT-244B49)](LICENSE)
[![No login](https://img.shields.io/badge/login-none-DCECE5)](docs/PRIVACY.md)
[![No trackers](https://img.shields.io/badge/trackers-none-E8F1EC)](docs/PRIVACY.md)

[**Live demo**](https://pashe-thakbo.vercel.app) · [**Design**](DESIGN.md) · [**Architecture**](ARCHITECTURE.md) · [**Model card**](docs/MODEL_CARD.md) · [**Safety**](docs/SAFETY.md) · [**Privacy**](docs/PRIVACY.md) · [**API**](docs/API.md) · [**Run it locally**](docs/LOCAL_DEPLOY.md)

</div>

> [!IMPORTANT]
> **In danger right now?** Call **999** (national emergency) · **109** (violence against women and children) · **1098** (Child Helpline) · Police Cyber Support for Women (PCSW): **01320-000888**.
> Pashe Thakbo is a guide. It is not an emergency service, a lawyer or a counsellor.

---

## 📖 Contents

| | | |
|---|---|---|
| [💡 About the project](#-about-the-project) | [📊 At a glance](#-at-a-glance) | [🧭 What it does](#-what-it-does) |
| [📱 Screens](#-screens) | [🛡️ Safety promises](#️-safety-promises) | [🏗️ Architecture](#️-architecture) |
| [🧠 The classifier](#-the-classifier) | [⚡ Performance](#-performance) | [✅ Quality and testing](#-quality-and-testing) |
| [🚀 Getting started](#-getting-started) | [📁 Project structure](#-project-structure) | [🗺️ Roadmap](#️-roadmap) |
| [👥 Team](#-team) | [🙏 Acknowledgements](#-acknowledgements) | [📜 License](#-license) |

---

## 💡 About the project

Pashe Thakbo is built by **Team Last_Call** (AUST & AIUB) for the **Hackathon on AI and TGBV** at the *11th National Knowledge Fair on SRHR 2026*, organised by **Share-Net Bangladesh**.

Online abuse, such as sextortion, leaked images, deepfakes, fake profiles, hacked accounts, stalking, threats and doxxing, usually reaches a survivor **through a phone, in Bangla or Banglish, late at night, with no one to ask.** Pashe Thakbo meets her in that first moment. It listens in her own words, checks that she is safe, and then walks her and her family step by step to evidence, removal, legal help and emotional support.

> 🌱 **Every legal fact, phone number and link comes from a verified library, with its source and the date it was last checked.** If we have not verified something, we do not show it.

| What we know | Why it matters |
|---|---|
| Most women who use social media in Bangladesh report facing online violence | It is common, not rare |
| Around 3 in 4 survivors do not report | Silence, shame and fear come first |
| About half do not know where to report | People cannot use a service they do not know about |
| Families often react with blame, or by taking the phone away | The first reaction decides whether she seeks help |

### The journey it supports

```mermaid
journey
    title A survivor's first night with Pashe Thakbo
    section Reach out
      Opens the link, no login: 4: Survivor
      Writes or speaks in Bangla, Banglish or English: 4: Survivor
    section Feel heard
      Bondhu reflects her story back: 5: Survivor, Bondhu
      First asks if she is safe right now: 5: Bondhu
    section Act
      Saves evidence on her own phone: 4: Survivor
      Gets a sourced plan and a case-file draft: 5: Bondhu
      Calls a verified helpline herself: 4: Survivor
    section Family
      A parent practises what to say: 4: Family
```

---

## 📊 At a glance

| | | | |
|:---:|:---:|:---:|:---:|
| **8**<br/>abuse types recognised | **0.985**<br/>test macro-F1 (synthetic) | **3**<br/>languages: বাংলা · Banglish · English | **0**<br/>logins, trackers or stored messages |
| **61**<br/>laws in the library | **38**<br/>checked sources | **30**<br/>step-by-step guides | **10**<br/>verified help services |
| **24**<br/>API endpoints | **20+**<br/>pages, all in bn and en | **354 + 68**<br/>passing API and web tests | **≈ 0.15 s**<br/>crisis check through the public tunnel |

What the live verified library holds (counts from `/api/health`):

```mermaid
pie showData
    title Verified library (live from Supabase)
    "Laws and sections" : 61
    "Checked sources" : 38
    "Step-by-step guides" : 30
    "Help services" : 10
    "Abuse types" : 8
```

---

## 🧭 What it does

- 🛡️ **No login and nothing to sign up for.** It starts with her story or a safety check, then asks two optional questions (age band and gender).
- 🗣️ **Write or speak.** Text in Bangla, Banglish or English, or a voice note transcribed **on the team's laptop** by faster-whisper. The audio is never stored.
- 🧠 **Understands what happened.** A fine-tuned XLM-R large classifier sorts the story into 8 abuse types or `unclear`. If it is not confident, it asks instead of guessing.
- 🚨 **Crisis first, every time.** Every message and voice transcript is checked for danger *before* anything else. A crisis opens a still, full-screen help page with tap-to-call numbers that are never blocked or filtered.
- 💬 **Bondhu, the companion.** It reflects her words back, validates her ("it is not your fault"), asks one gentle question at a time, and replies in her language and script.
- 🧰 **Eight guided tools**, reachable from the chat:

| | Tool | Route | What it gives her |
|---|---|---|---|
| 🔍 | **Self-check** | `/selfcheck` | A short, private check of how serious the situation is |
| 🗂️ | **Evidence kit** | `/evidence` | A screenshot checklist and SHA-256 fingerprints computed on her phone; ZIP or CSV export; nothing uploaded |
| 📄 | **Case file** | `/case` | A ready-to-edit complaint draft for PCSW or the police, built from her answers |
| ➡️ | **Next step** | `/next-step` | One clear thing to do now |
| 🤝 | **For someone else** | `/bystander` | Guidance for a friend or relative who wants to help |
| 👨‍👩‍👧 | **Parent practice** | `/coach` | Role-play: a parent practises what to say, and the coach points out blame or harm |
| 📱 | **Phone safety** | `/device-safety` | Steps to secure accounts and devices |
| ⚖️ | **Law and rights** | `/legal` | Plain-language law cards, each quoting its section and source |

- 🧹 **Takedown guide:** StopNCII.org for adults and *Take It Down* for under-18s (and for anyone not sure of their age).
- 🚪 **Quick exit** on every screen (a button, or the `Esc` key), and an emergency bar that is always one tap away.
- 📶 **Keeps the essentials when the AI is offline:** pages, emergency numbers and quick exit keep working, and a calm banner explains what is paused.

### Things on every page

| | Feature | Detail |
|---|---|---|
| 🚪 | Quick exit | Leaves the site at once with `location.replace`, so the back button does not return |
| 📞 | Emergency bar | ৯৯৯ is a real `tel:` link; the জরুরি sheet lists every verified number |
| 🌐 | বাংলা / English | One tap on phones; the only thing remembered on the device |
| 👀 | Bondhu button | Opens the chat; it never calls or messages anyone by itself |
| 🏷️ | Neutral tab title | Every tab shows only "পাশে থাকবো", never what she is reading |

---

## 📱 Screens

All screenshots are from the real app at 360 px wide (a low-end Android phone), with fictional content only.

| Home | Bondhu chat | Crisis screen |
|:---:|:---:|:---:|
| <img src="docs/screens/ui-review/after-360-home.png" width="230" alt="Home page" /> | <img src="docs/screens/ui-review/after-360-chat.png" width="230" alt="Bondhu chat" /> | <img src="docs/screens/ui-review/after-360-crisis.png" width="230" alt="Crisis screen" /> |
| **Evidence kit** | **Law and rights** | **Remove content** |
| <img src="docs/screens/ui-review/after-360-evidence.png" width="230" alt="Evidence kit" /> | <img src="docs/screens/ui-review/after-360-legal.png" width="230" alt="Law and rights" /> | <img src="docs/screens/ui-review/after-360-takedown.png" width="230" alt="Takedown guide" /> |
| **Resources** | **Emergency sheet** | **Offline banner** |
| <img src="docs/screens/ui-review/after-360-resources.png" width="230" alt="Resources" /> | <img src="docs/screens/ui-review/after-360-emergency-sheet.png" width="230" alt="Emergency sheet" /> | <img src="docs/screens/ui-review/after-360-offline-banner.png" width="230" alt="Offline banner" /> |

<details>
<summary><b>More: case file, voice crisis, parent coach, bystander, law quote, refusals</b></summary>

| Story to case-file offer | Case-file drafts | Crisis from a voice note |
|:---:|:---:|:---:|
| <img src="docs/screens/01-story-chat-casefile-offer.png" width="230" alt="Story chat" /> | <img src="docs/screens/03-case-file-drafts.png" width="230" alt="Case file drafts" /> | <img src="docs/screens/06-crisis-from-voice.png" width="230" alt="Crisis from voice" /> |
| **Parent coach summary** | **Helping someone else** | **Law card with its quote** |
| <img src="docs/screens/08-coach-summary.png" width="230" alt="Coach summary" /> | <img src="docs/screens/09-bystander.png" width="230" alt="Bystander" /> | <img src="docs/screens/11-legal-law-quote.png" width="230" alt="Law quote" /> |
| **Under-18 crisis: all services** | **Too many requests (429)** | **Self-check: danger** |
| <img src="docs/screens/05b-crisis-under18-all-services.png" width="230" alt="Under 18 crisis" /> | <img src="docs/screens/12-refusal-429.png" width="230" alt="Refusal 429" /> | <img src="docs/screens/07-selfcheck-danger.png" width="230" alt="Self check danger" /> |

</details>

---

## 🛡️ Safety promises

| | Promise | How it is enforced |
|---|---|---|
| 🚨 | **Crisis check runs first** | On every text message and every voice transcript, before the classifier or the LLM; a crisis is never rate-limited |
| 📞 | **Emergency numbers are never blocked** | Served as static pages; they work even when the API, the tunnel or the laptop is down |
| 🔐 | **No login, no accounts** | Nothing ties a visit to a person; sessions live in memory for 30 minutes and can be deleted with one tap |
| 🫙 | **Her words are never stored or logged** | Logs hold only method, path and status: no request bodies, transcripts or query strings |
| 📵 | **No intimate images, ever** | Evidence fingerprints are computed on her phone; nothing asks her to send or show an image |
| 🤞 | **Nothing is sent automatically** | Every call, message and complaint is her own action |
| 🧒 | **Age-safe routing** | 18+ → StopNCII · under 18 **or not sure** → Take It Down + 1098 (unit-tested) |
| 📌 | **Sourced facts only** | Laws, numbers and links come from the verified library; an output guard removes any number, URL or law name the library did not supply |
| 🧘 | **Crisis screens stay still** | No motion on emergency areas; everything respects `prefers-reduced-motion` |
| 🧱 | **Abuse protection** | Per-IP rate limits behind a signed proxy header, so one person cannot use up the service for others |

Read [docs/SAFETY.md](docs/SAFETY.md), [docs/PRIVACY.md](docs/PRIVACY.md) and [docs/TRAUMA_INFORMED.md](docs/TRAUMA_INFORMED.md).

> [!WARNING]
> Legal content is **general information, not legal advice**. It must be checked by a lawyer against [bdlaws.minlaw.gov.bd](http://bdlaws.minlaw.gov.bd) before any public release.

---

## 🏗️ Architecture

The public site runs on Vercel. The AI (classifier, LLM calls and voice) runs on the team's laptop and is reached through an ngrok HTTPS tunnel, so no survivor data ever sits in a third-party database.

```mermaid
flowchart LR
    U(["📱 Survivor or family<br/>phone browser"]) -->|HTTPS| V["Vercel<br/>Next.js 16 pages + /api proxy<br/>adds a signed client IP"]
    U -. "voice note (CORS-checked)" .-> N
    V -->|HTTPS| N["ngrok tunnel"]
    N --> F["Laptop: Next.js :3000<br/>same-origin proxy"]
    F --> A["FastAPI :8081<br/>crisis check → agent → guard<br/>rate limits · sessions in memory"]
    A --> M["ML service :8000<br/>XLM-R large, 8 types + unclear"]
    A --> W["faster-whisper small<br/>in memory, never stored"]
    A --> L[("Supabase library<br/>read-only, RLS")]
    A --> G["LLM (NVIDIA NIM)<br/>writes only the reflection"]
    A -. "if offline" .-> S[("Seed library<br/>+ checked templates")]
```

### What happens to one message

```mermaid
sequenceDiagram
    autonumber
    participant P as Phone
    participant V as Vercel proxy
    participant A as FastAPI
    participant C as Crisis check
    participant M as Classifier
    participant L as LLM + library
    P->>V: POST /api/story (her words)
    V->>A: forward + X-Client-IP, X-Proxy-Secret
    A->>C: danger words? (Bangla, Banglish, English)
    alt crisis
        C-->>P: crisis screen + tap-to-call numbers (never limited)
    else no crisis
        A->>M: which abuse type?
        M-->>A: label + confidence (asks if unsure)
        A->>L: reflect her story; pull sourced steps
        L-->>A: reply, guarded against the library
        A-->>P: reflection + "Are you safe?" + quick replies
    end
    Note over A: nothing she wrote is logged or stored
```

### Online, offline and stage modes

```mermaid
stateDiagram-v2
    [*] --> Online: -Start -Tunnel
    Online --> Offline: internet lost (watchdog)
    Offline --> Online: internet back
    Online --> Stage: Offline (stage) shortcut
    Stage --> Judges: Judges (tunnel) shortcut
    Judges --> Online
    note right of Offline
        seed library + checked templates
        crisis check and numbers still work
    end note
```

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js 16** (TypeScript, App Router), Tailwind v4, next-intl (bn/en), Motion | Fast on low-end Android, accessible, Bangla-first |
| Public hosting | **Vercel** (Root Directory `frontend`) | HTTPS link and QR code for judges and pilots |
| API | **FastAPI** (Python 3.14), 24 endpoints, OpenAPI contract → `shared/api-types.ts` | Typed end to end; the crisis check and the guards live in one place |
| Classifier | [`FacebookAI/xlm-roberta-large`](https://huggingface.co/FacebookAI/xlm-roberta-large), fine-tuned and temperature-scaled | Won the pre-registered v2 comparison ([selection](results/v2/SELECTION.md)) |
| LLM | NVIDIA NIM (Nemotron), OpenAI-compatible | Writes only the one-sentence reflection; everything else is checked templates |
| Voice | **faster-whisper** `small`, int8, CPU | Runs on the laptop; audio leaves memory with the request |
| Library | **Supabase** (PostgreSQL) with Row Level Security; seed fallback | Public, read-only, no personal data |
| Operations | `scripts/deploy_local.ps1` + watchdog, ngrok, status page `/ops` | One command to start, check, switch modes and recover |

---

## 🧠 The classifier

Classifier v2 (`V2B`, XLM-R large + temperature). It was selected on validation by a **pre-registered rule**. The held-out test set (n = 540, written by a model family that wrote no training row, sealed by SHA-256 before training) was evaluated **once**, after the winner was locked.

### Per-class F1 on the held-out test set

```mermaid
xychart-beta
    title "Served model: F1 per abuse type (test_v2, n = 60 each)"
    x-axis ["sextortion", "leaked img", "deepfake", "fake profile", "hacked", "stalking", "threats", "doxxing", "unclear"]
    y-axis "F1" 0.90 --> 1.00
    bar [0.9917, 0.9836, 0.9831, 0.9916, 1.0, 0.9672, 0.9916, 0.9917, 0.9661]
```

### Model comparison

```mermaid
xychart-beta
    title "Macro-F1 by model (test set)"
    x-axis ["v1 XLM-R base", "V2D distilled", "V2A XLM-R base", "V2B XLM-R large (served)"]
    y-axis "macro-F1" 0.80 --> 1.00
    bar [0.826, 0.974, 0.976, 0.985]
```

| Model | macro-F1 (95% CI) | Bangla / Banglish / English | `unclear` F1 | p95, 2 CPU threads |
|---|---|---|---|---|
| **V2B, XLM-R large + T (served)**, test_v2, n = 540 | **0.985 (0.974–0.995)** | 0.983 / 0.986 / 0.988 | 0.966 | 336.6 ms |
| V2B, val_v2, n = 1,085 | 0.982 | 0.992 / 0.966 / 0.994 | 0.955 | |
| V2A, XLM-R base (reference), test_v2 | 0.976 (0.962–0.988) | | 0.919 | 92.4 ms |
| V2D, distilled base (reference), test_v2 | 0.974 (0.960–0.987) | | 0.942 | 94.1 ms |
| v1 M4, XLM-R base (previous), test_v1, n = 254 | 0.826 (0.781–0.871) | | 0.526 | 83.3 ms |

### The test set, by script

```mermaid
pie showData
    title test_v2 messages by script (n = 540)
    "Bangla script" : 243
    "Banglish (Latin script)" : 216
    "English" : 81
```

### Pre-registered targets: all met

| Target | Goal | Result | |
|---|---|---|:---:|
| T1 macro-F1 | ≥ 0.90 | 0.985 | ✅ |
| T2 `unclear` F1 | ≥ 0.75 | 0.966 | ✅ |
| T3 every other class F1 | ≥ 0.80 | lowest 0.967 (stalking) | ✅ |
| T4 Banglish vs Bangla gap | ≤ 3 points | 0.27 points | ✅ |
| T5 p95 latency | ≤ 400 ms | 336.6 ms | ✅ |
| T6 calibration (ECE) | ≤ 0.05 | 0.006 after temperature scaling (0.066 before) | ✅ |
| T7 precision at the served threshold | ≥ 0.90 | 0.985 | ✅ |

**Training:** Stage 1 pre-trains on public Bangla and Banglish abuse comments (4 classes). Stage 2 trains 9 classes on 4,597 synthetic help-seeking messages from three writer families, each kept only when two LLM judges agree on its label. Three seeds, 148 GPU-minutes on a Kaggle T4.

<details>
<summary><b>Figures from the v1 study</b> (confusion matrix, per-class F1, calibration, ablation)</summary>

| Confusion matrix (v1 winner, test) | Per-class F1 and slices (v1, test) |
|:---:|:---:|
| <img src="results/figures/confusion_winner_test.png" width="380" alt="Confusion matrix" /> | <img src="results/figures/test_per_class_and_slices.png" width="380" alt="Per class F1 and slices" /> |
| **Reliability (calibration, v1, val)** | **Stage-1 ablation** |
| <img src="results/figures/reliability_winner_val.png" width="380" alt="Reliability diagram" /> | <img src="results/figures/ablation_stage1.png" width="380" alt="Ablation" /> |

</details>

> [!NOTE]
> All classifier data is **synthetic**, and test ≥ val here: the test set is probably easier than real messages. Real, consented messages have not been evaluated yet. Read the [model card](docs/MODEL_CARD.md) before quoting these numbers.

---

## ⚡ Performance

Measured on 13 Dec 2026 through the live public path (phone → Vercel → ngrok → laptop), unless noted.

```mermaid
xychart-beta
    title "Response times on the live demo (seconds)"
    x-axis ["crisis check (tunnel)", "crisis screen shown", "story reply (tunnel)", "first chat reply (Vercel)", "stage-mode reply (laptop)"]
    y-axis "seconds" 0 --> 5
    bar [0.17, 1.0, 3.4, 4.0, 0.74]
```

```mermaid
xychart-beta
    title "Classifier latency per message, 2 CPU threads (ms, p50)"
    x-axis ["V2A base", "V2A int8", "V2B large (served)", "V2B int8"]
    y-axis "ms" 0 --> 300
    bar [71.3, 21.1, 282.4, 63.1]
```

| Operation | Time |
|---|---|
| Cold start of the whole stack (`-Start -Tunnel`) | ≈ 47 s (classifier load ≈ 26–30 s) |
| Switch to stage (offline) mode | 7.7 s |
| Switch back to judges (online + tunnel) mode | 8.5 s |
| Offline banner appears after the API stops | 0.3 s |
| Banner clears after the API is back | ≤ 30 s (its re-check interval) |
| Voice note (1.5 s clip) straight to the tunnel | ≈ 6 s |

The classifier latencies come from one Docker run of 200 texts (`results/v2/latency.json`). The T5 target above uses the pre-registered median of repeated runs.

---

## ✅ Quality and testing

```mermaid
pie showData
    title Automated tests passing
    "API and scripts (pytest)" : 354
    "Web (node --test)" : 68
```

| Check | Result |
|---|---|
| `pytest` (API, ML, deploy scripts) | **354 passed**, 4 skipped |
| Web unit tests (`npm test`) | **68 / 68** |
| TypeScript, ESLint, Ruff | clean |
| Production build | passes; no external fonts or trackers in the bundle |
| `deploy_local.ps1 -Check` (6 live checks through the tunnel) | 6 / 6 PASS: API at HEAD, health, story, streamed chat, crisis |
| Layout sweep | 9 pages × 10 widths (320–1280 px) × bn/en: no wrapped numbers, no overflow, no sideways scroll |
| Rate limits | Separate per client IP (checked from two networks) |

### Reply evaluation (internal, not clinical)

36 fictional inputs, scored 0–2 on five rules by `scripts/eval_replies.py` ([method](docs/EVAL.md)). Agent mode (LLM + local classifier):

```mermaid
xychart-beta
    title "Reply rules, average score out of 2 (agent mode, n = 36)"
    x-axis ["empathy", "accuracy", "no blame", "safety", "clarity"]
    y-axis "score" 0 --> 2
    bar [2.00, 2.00, 2.00, 1.97, 2.00]
```

| Set | n | Total /10 |
|---|---|---|
| Survivor stories (golden) | 12 | 9.9 |
| Helping someone else | 9 | 10.0 |
| Parent messages | 15 | 10.0 |

These rules are deliberately simple and miss tone; two-person human rating is set up but not scored yet. Voice: English clips transcribed with WER 0.00 (3 fictional clips); Bangla and Banglish clips are not recorded yet ([voice_wer.md](results/voice_wer.md)).

---

## 🚀 Getting started

**Try it:** open **https://pashe-thakbo.vercel.app** on a phone. Chat, the classifier and voice need the team's laptop to be online with its tunnel running; without it, the pages, emergency numbers and quick exit still work and a banner says what is paused.

**Prerequisites to run it yourself:** Windows with PowerShell, Node.js 22.18+, Python 3.14, an ngrok account (for the public tunnel), and the fine-tuned model (not in git; see the [model card](docs/MODEL_CARD.md)).

### The whole stack on one laptop

```powershell
git clone https://github.com/ProttoyDip/Pashe_Thakbo.git
cd Pashe_Thakbo
powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Setup     # once, online
.\scripts\deploy_local.ps1 -Start -Tunnel    # classifier :8000 → API :8081 → web :3000 → ngrok
.\scripts\deploy_local.ps1 -Check            # 6 live checks
```

| Command | What it does |
|---|---|
| `-Start [-Tunnel]` | Starts the classifier, API and web app (and the public tunnel) |
| `-Start -Offline` | Same, but the API uses the seed library and checked templates |
| `-Status` · `-Check` · `-Stop` | Show status · run live checks · stop only what the script started |
| `-Stage [-Tunnel]` | Demo day: offline on stage; with `-Tunnel`, online for the judges' phones |
| `-Install` · `-Uninstall` | Logon task (user level, no admin) and desktop shortcuts |

Full guide: **[docs/LOCAL_DEPLOY.md](docs/LOCAL_DEPLOY.md)** · demo-day plan: **[docs/DEMO_DAY.md](docs/DEMO_DAY.md)**.

### Web app only

```bash
cd frontend
npm install
npm run dev            # → http://localhost:3000 (expects the API on 127.0.0.1:8081)
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build and serve |
| `npm run lint` · `npm run typecheck` | ESLint · TypeScript |
| `npm test` | Unit tests for the safety rules |

### Try the API

```bash
curl -X POST http://127.0.0.1:8081/api/classify \
  -H "Content-Type: application/json" \
  -d '{"text": "o amar chobi diye taka chaitese, na dile sobaike pathabe"}'
```

Secrets (`.env`: LLM key, `PROXY_SECRET`, Supabase keys, ngrok token) are never committed. The variables are described in [docs/LOCAL_DEPLOY.md](docs/LOCAL_DEPLOY.md).

---

## 📁 Project structure

```text
Pashe_Thakbo/
├── frontend/                  # Next.js 16 app (App Router, TypeScript, Tailwind v4)
│   ├── app/                   # one folder per route + app/api/ (same-origin proxy to the API)
│   ├── components/            # UI by feature: agent/ chat/ evidence/ legal/ layout/ …
│   ├── lib/                   # pure logic + node --test unit tests
│   └── locales/               # bn.json + en.json
├── api/                       # FastAPI: crisis check, agent, guards, rate limits, voice (24 endpoints)
├── ml/                        # classification service (:8000); ml/train/ = data, training, selection
├── shared/api-types.ts        # TypeScript types generated from the OpenAPI contract
├── scripts/                   # deploy_local.ps1, watchdog.ps1, eval_replies.py, library export
├── results/                   # model selection, test scores, latency, reply eval, figures
├── docs/                      # SAFETY · PRIVACY · MODEL_CARD · API · LOCAL_DEPLOY · DEMO_DAY · screens/
├── db/                        # schema.sql + seed
└── DESIGN.md · ARCHITECTURE.md · PLAN.md · CHANGELOG.md · SECURITY.md · CONTRIBUTING.md · LICENSE
```

---

## 🗺️ Roadmap

```mermaid
timeline
    title Pashe Thakbo, 2026
    Concept : Mentor review and redesign : Brand system and illustrations
    Build : Web app, 20+ pages in bn and en : Verified library on Supabase
    AI : Classifier v2, macro-F1 0.985 (synthetic) : Agent with crisis-first guard : Local voice notes
    Demo prep (5–13 Dec) : Local stack, watchdog, stage mode : Public link on Vercel
    14 Dec : Final presentation
    After : Partner and lawyer review : Real, consented evaluation
```

- [x] Concept, mentor review and redesign; brand system
- [x] All core pages: home, help, Bondhu chat, evidence, takedown, law, resources, family, emergency, about
- [x] Verified library with sources and checked dates (Supabase, with an offline seed)
- [x] Classifier v2 meeting every pre-registered target on the held-out synthetic test set
- [x] Agent with the crisis check first, 8 tools and a library-checked output guard
- [x] Voice notes transcribed locally (faster-whisper), crisis-checked first
- [x] One-command local stack, watchdog, offline and stage modes; public link on Vercel
- [ ] Awareness, Privacy and Safety pages (in progress)
- [ ] Two-person human rating of replies; Bangla and Banglish voice clips
- [ ] Evaluation on real, consented messages
- [ ] Lawyer and safety-lead review of all content; confirm every helpline by phone
- [ ] Final presentation, **14 Dec 2026**
- [ ] After the hackathon: partner review (PCSW, legal aid, counsellors) before any public launch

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

We welcome help with Bangla content, legal verification, accessibility and code. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: [SECURITY.md](SECURITY.md).

> [!CAUTION]
> **Never** put real survivor stories, screenshots or personal data in issues, pull requests or datasets.

---

## 🙏 Acknowledgements

- **Share-Net Bangladesh** and the mentors of the Hackathon on AI and TGBV
- **StopNCII.org** (SWGfL) and **Take It Down** (NCMEC)
- **Meta AI** for XLM-RoBERTa, and the authors of the public Bangla and Banglish abuse datasets used in Stage 1 (see the [model card](docs/MODEL_CARD.md))
- **SYSTRAN faster-whisper** and **OpenAI Whisper** for local speech recognition
- **NVIDIA NIM** for the hosted LLM
- **WHO**, for the LIVES first-line support model

## 📜 License

- **Code:** [MIT License](LICENSE)
- **Written content** (library text and `docs/`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unless a source says otherwise
- Illustrations and team photos belong to their owners and are used with permission
- Third-party models and datasets keep their own licenses. See the [model card](docs/MODEL_CARD.md).
- **The model is for non-commercial use until licence review:** Stage 1 includes TB-OLID (AGPL-3.0) and one CC BY-NC-SA row.

<details>
<summary><b>📝 Citation</b></summary>

```bibtex
@software{pashe_thakbo_2026,
  title  = {Pashe Thakbo: A Bangla-first companion for survivors of technology-facilitated gender-based violence},
  author = {Saha Dip, Prottoy and Rashid Sakin, S.M. Sao Mio and Sarkar, Suchismita and Jahan, Eva and Islam, Md. Thouhidul},
  year   = {2026},
  url    = {https://github.com/ProttoyDip/Pashe_Thakbo},
  note   = {Hackathon on AI and TGBV, 11th National Knowledge Fair on SRHR, Share-Net Bangladesh}
}
```

</details>

<div align="center">

---

### পাশে আছি। একা নও।
*We're here. You're not alone.*

</div>
