# How Bondhu works: agent design

Bondhu is the assistant in Pashe Thakbo. It listens, explains her options and prepares things she can use. It never acts for her. This page shows the path every message takes, why nothing is autonomous, and what data never leaves her phone.

## The path of one message

```mermaid
flowchart TD
    U["Her words<br/>typed, or a voice transcript she has read and edited"] --> C{"Crisis check<br/>safety.danger: Bangla, Banglish, English"}
    C -- "danger or self-harm" --> X["Crisis screen<br/>emergency numbers from the library (999, and 1098 for under-18s)<br/>never rate limited, no session needed"]
    C -- "no crisis" --> R["Router<br/>which screen she is on"]
    R --> S["Story first<br/>listen, validate, ask, plan"]
    R --> B["Bystander<br/>helping a friend"]
    R --> P["Parent practice coach<br/>practice before the real talk"]
    R --> K["Case file + next step"]
    R --> E["Evidence log"]
    R --> Q["Self-check<br/>'Is this abuse?'"]
    R --> D["Device and account safety"]
    S & B & P & K & E & Q & D --> T["Tools"]
    T --> L[("Law library<br/>laws, services, links,<br/>each with a source and check date")]
    T --> M["Classifier<br/>which kind of abuse"]
    T --> W["Whisper<br/>speech to text, on our server, in memory"]
    T --> G{"Output guard<br/>safety.guard"}
    G -- "a number, law or link that is not in this turn's library results" --> G2["removed before she sees it"]
    G --> O["Reply, buttons, drafts, links"]
    O --> H["She decides<br/>she copies, downloads or opens the official form herself"]
```

Every arrow in the diagram is code you can read:

- **Crisis check first.** The first thing each route does is call `safety.danger` on her text. This covers chat, story, voice, evidence notes, bystander, the coach (every turn), the case file and the complaint draft. It also runs on a body that is too long or malformed. A crisis is never rate limited and never needs a session. The tests in `api/tests/test_modes.py` (`test_crisis_never_rate_limited`, `test_invalid_crisis_body_gets_crisis_screen_not_bare_422`) prove both. Voice is the one exception to "check first": there are no words to check until the audio is transcribed. So the voice route's refusals (too large, too many requests, voice unavailable) all carry the emergency numbers, and the app falls back to the text box.
- **Router.** The router is not a hidden model. It is the screen she chose, and each screen calls one API route (`/api/story`, `/api/chat`, `/api/bystander`, `/api/coach`, `/api/case/build`, `/api/evidence/record`, `/api/selfcheck`, `/api/device-safety`).
- **Tools.** Facts come only from the library (`api/library.py`). The library is Supabase, or a bundled copy when the network is off. A row without a source, or a row a reviewer rejected, is never shown. The classifier only suggests a type, and she confirms it. Whisper runs on our server, and the audio stays in memory.
- **Output guard.** `agent.guarded` → `safety.guard`: when a language model writes a reply, any phone number, law or link that is not in that turn's library results is removed. The emergency numbers are always allowed.
- **Template mode.** With no language model at all (Wi-Fi down, or `LLM_DISABLED=1`), the same flow runs from written templates. The demo works this way.

## Why nothing is autonomous

| Bondhu can | Bondhu never |
|---|---|
| Explain her options, from the library | Send a report, complaint or message for her |
| Write a draft she edits | Contact the abuser, the police or her family |
| Make a case file she downloads | Store her case on a server |
| Show the official form's link | Fill in or submit an official form |
| Suggest the next step by rule (`/api/case/next`) | Decide for her; every step is a suggestion she can skip |

Why it is built this way:

- She is the one at risk. A wrong automatic action can escalate the abuse, alert the abuser, or expose her to people she hasn't chosen to tell.
- Legal and safety facts must be right. A model may phrase the reply, but every number, law and link comes from a reviewed library row, or it is not shown.
- Trust comes from control. Every action needs her tap, and every draft and link shows where it came from.

## Data that never leaves her phone

| Data | Where it stays |
|---|---|
| The images, videos and screenshots themselves | Her phone. The evidence tool computes a SHA-256 fingerprint on the phone, and only the fingerprint, date and platform are sent. Bondhu never asks for an image. |
| Her case file and complaint drafts | Built for this request and returned to her to download. Not stored. |
| Her story and chat | Session memory on the server only (30 minutes, deleted on "clear"). Never in a database, never in logs. Links, emails and other personal details are replaced with placeholders before any language model sees the text. |
| Her voice | Read into memory, transcribed, dropped. Never written to disk: the upload size cap runs before parsing, and file parts stay in memory. |
| Usage counts | Event names only (for example `case_built`), through an allowlisted database function. No text, no IDs. |

Related: [TRAUMA_INFORMED.md](TRAUMA_INFORMED.md) maps these choices to trauma-informed principles. [EVAL.md](EVAL.md) is our internal reply check. [FRONTEND_NOTES.md](FRONTEND_NOTES.md) is the API contract in plain words.
