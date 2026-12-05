# Design

> Product, visual and motion design for Pashe Thakbo. Based on Team Last_Call's ZTL 2026 design system (the *Rootline* master prompt, sections 5 and 9) and adapted for survivors of technology-facilitated gender-based violence.
> Owners: Suchismita Sarker (UX & Bangla) and S.M. Sao Mio Rashid Sakin (frontend). Every screen is reviewed by Eva Jahan (survivor safety).
> **If a token here conflicts with `apps/web/app/globals.css`, `globals.css` wins.** Update this file to match.

## 1. Design principles

1. **Safety before style.** Quick exit everywhere. Crisis screens are completely still. No sound, no notifications, nothing alarming to someone looking over her shoulder.
2. **Belief first.** The first words she reads are *"এটা তোমার দোষ না"* (*"This is not your fault"*).
3. **One step at a time.** One decision per screen, big targets, no walls of text.
4. **Bangla first, plain words.** Warm and simple; English only where it helps.
5. **Show the source.** Every legal or service fact carries a "Source · checked on" chip.
6. **Never a dead end.** Every screen leads to a real person or service. A failed service shows a manual path, never a fake result.
7. **Honest labels.** Every feature in the UI and docs is marked **Live**, **Thin** (the smallest version that works) or **Simulated**. We claim only what we have run.

## 2. Users

| Persona | Device | What success looks like |
|---|---|---|
| **Nusrat, 19, student**: her ex is threatening to post her photos unless she pays | Cheap Android, mobile data, reads Bangla | A clear plan tonight: evidence saved, StopNCII started, PCSW number in hand |
| **Rafi, 16**: a fake profile uses his photos | Shared family phone | Take It Down, 1098, no blame |
| **Ammu, 45, mother**: just found out her daughter is being blackmailed | Basic smartphone, Bangla only | Knows what to say and what not to say; stays beside her daughter |
| **Helper** (counsellor, teacher, legal-aid volunteer) | Laptop | Can share trusted guidance; knows where to refer |

## 3. Screens

### Landing `/`

| Section | Specification |
|---|---|
| **Hero** | Dark, full-bleed video: a young woman alone at night, lit only by her phone. Muted and looping; **loads only when visible**, never with `prefers-reduced-motion` or Save-Data; poster image fallback |
| **Title** | Huge **পাশে থাকবো** with letters rising in one by one over a **dashed hand-drawn line**; the English *Pashe Thakbo · I'll stand by you* below |
| **Two calls to action** | **"It's happening to me"** (primary) · **"Someone I care about"** (secondary) |
| **Crowd band** | A CC0 photo strip of ordinary Bangladeshi people (no identifiable survivors) with the line *"You are not the only one"* |
| **Scroll-to-expand media** | A phone frame grows to full width as you scroll, showing the plan. It **never hijacks scrolling** |
| **Live demo** | *Message → plan*: a fictional Banglish message is typed out, then step cards appear with source chips |
| **Count-up evidence** | Key figures that count up on view, each linked to its source |
| **Warning-sign marquee** | A slow strip of warning signs ("Asks for a photo 'just once'", "Threatens to send it to your family"…). It pauses on hover or focus and stops with reduced motion |
| **Three doors** | **Survivors** · **Families** · **Helpers & partners** |
| **Awareness** | Sign cards, the 60-second quiz, myth or fact, pledge + profile frame |
| **Footer (everywhere)** | *"Pashe Thakbo is not an emergency service or a law firm and does not give legal advice. In danger, call 999."* plus links to Credits, Privacy and Security |

### Survivor and family screens (phone first)

| Screen | Content | Primary action |
|---|---|---|
| Safety check | "Are you safe right now?" | Yes / No / Not sure |
| About you (optional) | Age band, gender; "Skip" always shown | Continue |
| Tell us | Text box with a Banglish example, or 8 sign cards | Continue |
| Confirm type | "It sounds like **sextortion**." Low confidence shows **"needs check"** and the cards; it never guesses | Yes / Something else |
| **Home / Plan** | A **next-up card** at the top, the step timeline, and the evidence list | Open the next step |
| Step detail | What, why and how, with a copy button and a source chip | Done → next |
| Help | Services with hours, tap-to-call | Call |
| Family coach | Say / don't say (LIVES), optional practice role-play | Start practice |
| **Emergency** *(crisis screen)* | 999 · 109 · 1098 · PCSW · Kaan Pete Roi; big tap-to-call | Call |

- **Floating toolbar** (on survivor and family screens): **Help now** · **Pause motion** · **Quick exit** · **Clear this visit** · **Menu**
- Every screen has a back button. Every data area has **loading, empty, error and offline** states, written in Bangla.

## 4. The helper face: *Bondhu* (বন্ধু)

A **navy circle with two eyes that follow the pointer** floats on survivor and family screens.

| Gesture | Result |
|---|---|
| **Tap** | Opens the chat |
| **Hold for 1 second** | The circle reddens while a progress ring fills, then the **emergency screen** opens. A shorter hold does nothing, and a wobble during the hold still counts. **It never calls or messages anyone automatically**; she chooses whom to call |
| Drag | Moves it; the position is remembered; it can also be moved with the arrow keys |

- The eyes stay still on crisis screens and when motion is paused.
- Replies show an **unread dot**; the chat window fits a 390×640 screen.
- **Chat routing, first match wins:**
  1. Danger or self-harm phrases → show the emergency screen (never auto-dial)
  2. Phone numbers, emails, names and links in her text → scrubbed before any AI sees them
  3. Unsafe output → blocked by the guard
  4. Classify the message → app help, abuse type (→ plan), general question (answered only from the verified library, with numbered citations), or off-topic (politely declined)
  5. Model down, or no valid citation → *"Let's call someone who can help"* + the help screen

## 5. Visual language

### Colour (light / dark)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#F3F6F5` | `#0A141B` | Page background |
| `--ink` | `#101820` | `#E6EEF0` | Text |
| `--harbour` | `#1D4E6B` | `#6FA8C8` | Primary: buttons, links, Bondhu, trust |
| `--marigold` | `#A86E0A` | `#E0A526` | Accent: highlights, the growing line, pledge |
| `--danger` | red | red | **Severity only:** emergency, high risk |
| `--warn` | amber | amber | **Severity only:** needs check |
| `--ok` | green | green | **Severity only:** step done |

- Red, amber and green are used **only for severity**, never for decoration.
- Every text and background pair passes **WCAG 2.2 AA** in light and dark mode.

### Typography

| Role | Font | Notes |
|---|---|---|
| Latin body | **Instrument Sans**, 18px | Line height 1.6 |
| Latin display | **Schibsted Grotesk** | Headlines and numbers |
| Bangla (body and display) | **Hind Siliguri** 400/600/700 | Line height 1.7 for vowel signs and conjuncts; `lang="bn"` |

### Signature: the *pashe* line

A **hand-drawn line** runs through the plan timeline and **grows** as each step is done, so she can see she isn't standing still. The same dashed line sits under the hero title and leads into the pledge frame.

### Shape

Cards with a 16px radius and soft shadows; pill buttons; outline icons. Touch targets are at least 48×48 px.

## 6. Motion

| Element | Specification |
|---|---|
| Background | **WebGL living-light gradient** (harbour → marigold glow), with a CSS gradient fallback |
| Sections | Rise in on scroll |
| Cards | Spotlight that follows the pointer |
| Scrolling | Lenis smooth scrolling, which never blocks native scroll or keyboard use |
| Rules | Animate **only transform and opacity**; honour `prefers-reduced-motion` and the **Pause motion** toggle (remembered) |
| **Crisis screens** | **Completely still**: emergency, safety check "No", help, quick exit. No video, WebGL, marquee or moving eyes |

## 7. Content and voice

| Do | Don't |
|---|---|
| "এটা তোমার দোষ না।" | "Why did you send the photo?" |
| "চলো ধাপে ধাপে দেখি।" | Legal jargon without an explanation |
| "তুমি চাইলে …" | "You must …" |
| Name the abuse plainly | Graphic or sensational words |
| Say what we can't do | Promise removal or justice |

The informal *tumi* form is used on the survivor path and the respectful *apni* form on the family path. The reading level aims at Class 8. Every Bangla string is reviewed by two people.

## 8. Languages

- **Bangla (bn)** and **English (en)** for all UI text, through `next-intl`. **The build fails if a key is missing.** Banglish input is accepted everywhere.
- Statistics appear only with a link to their source.

## 9. Accessibility

- WCAG 2.2 AA; works at 200% zoom and at 360×640.
- Full keyboard use (including Bondhu), visible focus, `Esc` = quick exit.
- Screen readers: Bangla `alt` text, `aria-live` for chat replies, and the hold-to-alert also has a button alternative.
- Tested with TalkBack on Android Chrome over a slow 3G profile.

## 10. Safety by design (UI)

- The tab title is neutral (*Pashe Thakbo*); URLs contain no sensitive words.
- Quick exit uses `location.replace()` so the page leaves history.
- Only the pledge flag and the motion and Bondhu preferences are stored on the device; **Clear this visit** wipes them.
- No trackers, pixels or social logins. All media is our own or CC0, and credited on `/credits`.

## 11. Design QA checklist

- [ ] Help bar, quick exit and footer disclaimer on every page
- [ ] Crisis screens are still with motion on *and* off
- [ ] Hero video doesn't load with reduced motion or Save-Data
- [ ] Bondhu: tap opens chat; a 1-second hold opens emergency; a short hold does nothing
- [ ] Every fact has a source chip; every feature has a Live / Thin / Simulated label
- [ ] AA contrast in light and dark; tested with TalkBack; works at 360 px width
- [ ] No missing bn or en keys; Bangla reviewed by two people
- [ ] Tested by five people outside the team, using fictional cases only
