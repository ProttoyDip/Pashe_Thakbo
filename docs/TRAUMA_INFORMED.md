# Trauma-informed design in Pashe Thakbo

We follow Chayn's trauma-informed principles. Each one below says where it is applied: on screen (`frontend/app/...`) and in the API (`api/...`). The last section lists what we deliberately do not do.

## Safety

She can leave fast, and danger is answered before anything else.

| Where | How |
|---|---|
| Every screen | Quick exit: the button and the Esc key (`components/layout/QuickExit.tsx`) leave the site at once. An emergency strip is always visible (`components/help/EmergencyStrip.tsx`). |
| `/emergency` | Emergency numbers from the library, each with its source and check date. |
| Every API route that takes her words | The crisis check runs first (`safety.danger`). It is never rate limited and needs no session. A too-long or broken message still gets the crisis screen, and every refusal carries the emergency numbers. |
| Story first and chat (`/api/story`, `/api/chat`) | "Are you safe right now?" comes early. Tapping "No, in danger" goes straight to the crisis screen. |
| Device safety (`/api/device-safety`) | Starts with the NNEDV safety-first note: changing settings can alert the person, so think through how they may respond, and use a safer device if you can. |
| Parent coach (`/api/coach`) | The teen persona stays emotional only, behind a filter. A parent message about a child at risk goes to the crisis screen. |

## Agency

She decides. Bondhu suggests.

| Where | How |
|---|---|
| `/start`, `/assistant` | She chooses how to begin: tell her story, pick a card, or just read. Every question has buttons and a way to skip. |
| `/api/story` | The classifier suggests a type ("Is this closest to…?") and she confirms or changes it. |
| Case file and complaint (`/api/case/build`, `/api/complaint/draft`) | Drafts she edits, copies, downloads and sends herself. Nothing is sent for her. |
| Next step (`/api/case/next`) | A suggestion for where she is now. She can ignore it. |
| End of story first (A1) | "Shall I help you build your case file?" with a "Not now" button. Not now is respected, with no nagging. |

## Transparency

She can see where every fact comes from.

| Where | How |
|---|---|
| `/legal`, plan, case file | Every law, number and link shows its source and check date. A link not yet verified says so and has no URL. |
| Every legal reply | "Information, not legal advice; confirm with a lawyer." |
| Evidence log (`/api/evidence/record`) | It quotes the Evidence Act s65B words exactly, and says plainly that the log alone is not proof a court will accept. |
| Output guard (`safety.guard`) | A number, law or link the language model makes up is removed before she sees it. |
| `/about`, `/privacy` | What the app does with her data, in plain words. |

## Privacy

What she shares stays with her.

| Where | How |
|---|---|
| `/evidence` | Fingerprints (SHA-256) are made on her phone. The images never leave it, and Bondhu never asks for one. |
| `/privacy`, `components/help/PrivacyPromises.tsx` | The promises, shown before she starts. |
| Every API route | Nothing typed or spoken is stored or logged. Sessions are memory only (30 minutes, deleted on "clear"). Personal details are replaced with placeholders before a language model sees the text. |
| Voice (`/api/voice/transcribe`) | Audio stays in memory, is never written to disk, and is dropped after transcription. She reads and edits the transcript before it is used. |
| Usage counts | Event names only, never text or IDs. |

## Plurality

Different people, languages and roles.

| Where | How |
|---|---|
| Every screen and reply | Bangla, Banglish and English. Bondhu answers in the language she writes in, and the crisis check reads all three. |
| `/family`, `/api/coach` | Parents practise the conversation first, with LIVES feedback and 8 Learn lessons. |
| Bystander (`/api/bystander`) | Friends and witnesses get their own guidance: support her, do not share the content, report it. |
| Under-18 (`ageBand: under18`) | Child-specific help (1098, Take It Down) and child-specific laws, shown only to under-18s. |
| Voice | For anyone who would rather speak than type. |

## Hope

It is not her fault, and there is a next step.

| Where | How |
|---|---|
| Every first reply (`/api/story`) | Listen, then validate: "This is not your fault. You did the right thing by asking for help." |
| Plan and case file | Concrete steps in order, with who can help, so she leaves with something she can do. |
| Self-check (`/api/selfcheck`) | Non-diagnostic wording. A "yes" leads to help, not a label. |
| Parent coach summary | What went well first, then one thing to try, and "be there unconditionally". |

## What we deliberately do not do

- **No images, ever.** We never ask for, receive, store or describe intimate images. There is no sexual or graphic content, including in role-play.
- **No automatic actions.** No auto-reporting, no messages to the abuser, police or family, and no forms submitted for her.
- **No storage of her story.** No accounts, no case database, no chat history, no audio on disk, no text in logs.
- **No invented facts.** No legal fact, phone number or link that is not in the reviewed library. An unverified link is marked "not yet verified".
- **No legal verdicts.** Legal information only, with "confirm with a lawyer", and free legal aid (16699) where it applies.
- **No diagnosis.** The self-check and the coach do not label her or her child.
- **No pressure.** Every offer has "Not now", and the app does not count or nudge her.
- **No blocking in a crisis.** Rate limits, expired sessions and invalid input never stand between her and the emergency numbers.

See also [AGENT_DESIGN.md](AGENT_DESIGN.md) for how a message moves through the system.
