# 💻 Pashe Thakbo — web frontend

**Next.js 16** (App Router, TypeScript) · **React 19** · **Tailwind CSS v4** · **Motion** · **next-intl** · **Lucide**

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # unit tests for the safety rules (Node 22.18+)
npm run build && npm start
```

**API base:** `http://127.0.0.1:8081` by default (`lib/api/client.ts`). Override with `NEXT_PUBLIC_API_URL`, which is
read at **build** time. Use `127.0.0.1`, not `localhost`: on Windows, Docker/WSL can listen on `[::1]:8081`, and
`localhost` then reaches that server instead of ours (every call 404s). If `.env.local` says `localhost:8081`, change it.

---

## 🗺️ Routes

| Route | Page | Main components |
|---|---|---|
| `/` | Home | `components/home/*` |
| `/help` · `/start` | How to get help (River Route) · safety check | `components/help/*` |
| `/assistant` | Bondhu chat | `components/chat/*` |
| `/evidence` | Evidence Kit | `components/evidence/*` |
| `/takedown` | Remove harmful content | `components/takedown/*` |
| `/legal` | Law & rights | `components/legal/*` |
| `/resources` | Resources library | `components/resources/*` |
| `/family` | Family practice coach | `components/family/*` |
| `/emergency` | Emergency numbers (still) | `components/emergency/*` |
| `/about` | About & team | `components/about/*` |
| `/awareness` · `/privacy` · `/safety` | In progress | `components/shared/InProgressPage` |

## 📁 Folders

| Path | What |
|---|---|
| `app/` | One folder per route; `globals.css` holds the **only** colour tokens |
| `components/layout/` | Header, footer, help bar, quick exit, language switch |
| `components/assistant/` | Bondhu floating button (draggable, eyes follow the pointer) |
| `components/animations/` | Reveal, tilt and decorative helpers |
| `lib/` | Pure logic — `chat/`, `evidence/`, `takedown/`, `family/`, `legal/`, `resources/` — each with `__tests__/` |
| `lib/emergency.ts` | The only place emergency numbers live |
| `lib/team.ts` | Team names, roles and contact details for `/about` |
| `locales/bn.json`, `locales/en.json` | UI text; `en` is typed against `bn`, so a missing key fails the build |
| `public/illustrations/`, `public/team/` | Watercolour scenes, polaroids, team photos |

## 🛡️ Safety behaviours

- **Quick exit** (button and `Esc`) uses `location.replace()` and clears session storage; dialogs call `preventDefault` on `Esc` so it only closes them.
- **Bondhu**: tap opens chat, a 1-second hold opens emergency help; it never calls or messages anyone.
- **Crisis areas** carry `data-still` and never animate; everything respects `prefers-reduced-motion`.
- **Stored on the device:** only the language (`localStorage`) and the help path for this tab (`sessionStorage`).
- **Never fetched:** link previews or favicons for anything a visitor pastes.

## ✅ Before you push

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Check at 360 px and 1280 px: no horizontal scroll, help bar and quick exit visible, only brand colours (see [../DESIGN.md](../DESIGN.md)).
