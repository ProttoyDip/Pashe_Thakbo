# 🎨 Design

> Product, visual and motion design for **Pashe Thakbo**, as built in `frontend/`.
> Owners: Suchismita Sarkar (UX & Bangla) and S.M. Sao Mio Rashid Sakin (frontend). Every screen is reviewed by Eva Jahan (survivor safety).
> **If a token here conflicts with `frontend/app/globals.css`, `globals.css` wins** — then update this file.

---

## 1. 🌱 Principles

| # | Principle | In practice |
|---|---|---|
| 1 | **Safety before style** | Quick exit everywhere · crisis areas completely still · no sound, no notifications, neutral tab title |
| 2 | **Belief first** | *"এটা আপনার দোষ নয়"* appears early on every survivor path |
| 3 | **One step at a time** | One decision per block, big touch targets (≥ 44 px), short paragraphs |
| 4 | **Bangla first, plain words** | Bangla is the default; no Banglish or English mixed into Bangla pages |
| 5 | **Show the source** | Every legal or service fact carries *Source · Last checked* chips |
| 6 | **Honest gaps** | If something isn't verified, we leave it out — we never invent a number, step or timeline |
| 7 | **Never a dead end** | Every page leads to a real person, service or next step |

---

## 2. 👥 Who we design for

| Persona | Device | Success looks like |
|---|---|---|
| **Nusrat, 19** — her ex threatens to post her photos unless she pays | Cheap Android, mobile data | Evidence saved, StopNCII started, PCSW number in hand — tonight |
| **Rafi, 16** — a fake profile uses his photos | Shared family phone | Take It Down + 1098, no blame, no screenshots of the image |
| **Ammu, 45** — just learned her daughter is being blackmailed | Basic smartphone, Bangla only | Knows what to say and not say; stays beside her daughter |
| **Helper** — counsellor, teacher, legal-aid volunteer | Laptop | Trusted, sourced guidance to share and refer from |

---

## 3. 🎨 Visual language

### Colour — the only palette

| Token | Hex | Tailwind | Use |
|---|---|---|---|
| Background | `#F8F7EF` | `bg-cream` | Page |
| Background 2 | `#F2F5EF` | `bg-cream-2` | Alternate sections |
| Primary | `#176F65` | `teal` | Buttons, links, active states |
| Primary hover | `#145C55` | `teal-600` | Hover |
| Primary dark | `#164B49` | `teal-dark` / `heading` | Headings, dark bands |
| Text | `#244B49` | `ink` | Body text |
| Muted | `#64736E` | `muted` | Secondary text |
| Sage | `#E8F1EC` | `sage` | Soft fills |
| Mint | `#DCECE5` | `mint` | Chips, eyebrows, panels |
| Peach | `#FCEDE5` | `peach` | Warm cards, under-18 notes |
| Coral | `#F28E76` | `coral` | Warm accent, hearts, step numbers |
| Sun | `#F7E5AE` | `sun` | Highlights, *checked on* chips, washi tape, amber "if not removed" card |
| Line | `#DCE6DF` | `line` | Borders |
| **Danger** | `#C62828` | `danger` | **Emergencies and urgent actions only** |

- No other colours. Gradients mix these tokens only (e.g. `from-mint via-cream to-peach`).
- Red is never decorative. Every text/background pair passes **WCAG 2.2 AA**.

### Typography

| Role | Font | Notes |
|---|---|---|
| Bangla | **Hind Siliguri** 400/500/600/700 | Line height 1.75 under `:lang(bn)` |
| Latin | **Inter** | Line height 1.7 |
| Hand-written captions | **Galada** (`font-hand`) | Polaroid captions, names, sticky notes |

Headings use fluid `clamp()` sizes and get smaller on phones (e.g. `clamp(1.5rem, 3.8vw, 2.6rem)`).

### Signature styles

| Element | Look |
|---|---|
| **Polaroids** | White frame, washi-tape strip (sun / mint / peach), slight tilt (`--tilt`), straightens and lifts on hover (`.em-polaroid`) |
| **Watercolour scenes** | Soft storybook illustrations of everyday Bangladeshi life — never the abusive content, a crying or hiding victim, an abuser, or a scary phone screen |
| **Cards** | `rounded-2xl`/`rounded-3xl`, `border-line`, `shadow-soft` → `shadow-lift` on hover |
| **Eyebrow chips** | Mint pill with a coral dot above section titles |
| **Source chips** | Mint *Source* + sun *Last checked* pills |
| **Teal bands** | `from-teal-dark via-teal to-teal-600` for plan panels and promise bands |

---

## 4. 🧭 Pages

| Route | Highlights |
|---|---|
| `/` Home | Hero with watercolour art, feature cards, sign cards that flip, family & privacy sections |
| `/help` | *River Route*: five illustrated steps on a hand-drawn river, path switch (me / someone I care about), privacy promises, still emergency strip |
| `/start` | Calm, still safety check: Yes / No (→ emergency) / Not sure |
| `/assistant` | Bondhu chat: safety check → story → sign type (confirmed) → plan with sources; crisis screen on danger words |
| `/evidence` | Quick-jump cards, checklist, on-device SHA-256 fingerprints, log, export (ZIP / CSV) |
| `/takedown` | Hero polaroids → reassurance → evidence nudge → 3-question planner → auto-playing *how removal works* → platform guides → harm-type tabs → report tracker → myth/fact flip cards → "if not removed" (still) → help & care → FAQ → *where to go next* |
| `/legal` | Topics, rights, document shelf, legal aid, complaint draft |
| `/resources` | Searchable library, categories, collections, pocket cards |
| `/family` | Family sofa illustration, practice chat with a fictional loved one |
| `/emergency` | Tap-to-call list (still), illustrations only below the call area |
| `/about` | Polaroid hero + Bondhu bubble, team polaroids that flip to contact details, promise band |

---

## 5. 👀 Bondhu (বন্ধু)

A dark-teal circle with two eyes, floating on every page except `/assistant`.

| Gesture | Result |
|---|---|
| **Tap** | Opens the chat |
| **Hold 1 s** | Opens the emergency screen (never calls or messages anyone) |
| **Drag / arrow keys** | Moves it; position kept while browsing; clamped to the screen |
| Cursor nearby | Eyes follow the pointer |
| Cursor away / idle 4 s | Eyes close into soft curves |

The face is still on crisis routes and for reduced motion.

---

## 6. 🎬 Motion

| Rule | Detail |
|---|---|
| **Entrances** | Fade-and-rise once when a section scrolls into view (`whileInView`, `once: true`) |
| **Headings** | Word-by-word reveal (`RevealWords`) on page heroes |
| **Polaroids** | Spring "drop-in" on load; gentle float (`em-float`) on decorative art only |
| **Flip cards** | Hover (mouse) or tap (touch) flips — sign cards, myth/fact cards, team cards |
| **Explainers** | The takedown explainer auto-plays while visible, pauses on hover/focus |
| **Scrolling** | Native browser scrolling with a 110 px header offset for in-page jumps (no scroll library) |
| **Never animated** | Emergency numbers, the help bar, quick exit, under-18 notes, the "if not removed" card (`data-still`) |
| **Reduced motion** | `prefers-reduced-motion` stops every animation and transition; content still appears instantly |

Animate only `transform` and `opacity`.

---

## 7. 📱 Responsive rules

- Phone first; tested at 320, 360, 375, 414, 768, 1280 and 1440 px — **no horizontal scrolling anywhere**.
- On phones: smaller images and polaroids, tighter padding (`p-3` → `sm:p-4`), two-column chip grids, no forced equal-height cards.
- Sideways strips (tabs, shelves) scroll by swipe; their scrollbars are hidden.

---

## 8. ✍️ Language and voice

| Do | Don't |
|---|---|
| "এটা আপনার দোষ নয়।" | "Why did you send the photo?" |
| "ধাপে ধাপে, নিজের গতিতে।" | Legal jargon without explanation |
| "চাইলে …" | "You must …" |
| Name the abuse plainly | Graphic or sensational words |
| Say what we can't do | Promise removal, justice or timelines |

- Most pages use the respectful **আপনি**; short warm reassurances may use **তুমি** (e.g. *"তুমি একা নও"*). Keep one form per block.
- All UI text exists in **bn** and **en**; `en` is typed against `bn`, so a missing key fails the build.
- Reading level ≈ Class 8. Every Bangla string is reviewed by two people.

---

## 9. ♿ Accessibility

- WCAG 2.2 AA; works at 200 % zoom and 320 px width.
- One `h1` per page; ARIA radiogroups, tabs and dialogs; focus traps in sheets; visible focus rings.
- `Esc` = quick exit (dialogs call `preventDefault` so `Esc` only closes them).
- Everything works by keyboard; the tracker uses buttons, never drag-only.
- `aria-live` for chat replies and plan updates; Bangla `alt` text for meaningful images.

---

## 10. 🔒 Safety by design

- Neutral tab title (*Pashe Thakbo*) and neutral URLs; neutral export file names (`notes.csv`, `list.txt`).
- Quick exit uses `location.replace()` and clears session storage.
- Stored on the device: **only** the language choice (`localStorage`) and the help path for the tab (`sessionStorage`).
- No trackers, pixels, social logins, link previews or favicon fetches.

---

## ✅ Design QA checklist

- [ ] Help bar, quick exit and footer disclaimer on every page
- [ ] Crisis areas still with motion on **and** off
- [ ] Only brand tokens; red only for emergencies
- [ ] Every fact has source chips; nothing unverified is shown
- [ ] No horizontal scroll at 320–1440 px; no huge empty gaps on phones
- [ ] AA contrast; keyboard and screen-reader pass
- [ ] No missing bn/en keys; Bangla reviewed by two people
