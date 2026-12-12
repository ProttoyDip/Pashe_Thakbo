# Run Pashe Thakbo on this laptop, public over HTTPS

Everything runs on the laptop. Only the website (port 3000) goes out, through ngrok:

```text
phone ──https──> ngrok ──> Next.js 127.0.0.1:3000 ──/api/*──> API 127.0.0.1:8081 ──> classifier 127.0.0.1:8000
```

The browser only ever calls its own site (`/api/...`). Next.js passes those calls to the API on the laptop, so phones
never need port 8081 and the API is never on the network. The API runs from `.venv`, not Docker. Two reasons: Docker
would open 8081 to the network, and inside Docker the API cannot tell one phone from another. If the Docker stack
(`pashe_thakbo-*`) is running, `-Start` stops it first.

All commands are PowerShell, run from the repo root. Nothing needs admin rights.

## First time (online)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Setup
```

It checks Python (`.venv`), Node and ngrok, installs packages, builds the website (the fonts download now), loads or
downloads the Whisper weights, checks the classifier weights in `C:\pt_models\V2B_s42`, and runs `ngrok config check`.
If you have never connected ngrok to your account, run `ngrok config add-authtoken <your token>` once yourself.

## Every day

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Start -Tunnel   # about 35 s
powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Check           # 5 checks, all PASS
powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Stop            # stops only what -Start started
```

`-Start -Tunnel` prints the local address, the public `https://…ngrok-free.dev` address and a QR code, and copies the
address to the clipboard. `-Status` shows what is up, the library (`supabase` or `seed`), the reply mode (`llm` or
`template`) and whether voice works.

## Automatic: install once

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Install     # once; safe to run again
```

This needs no admin rights. It does two things.

- It registers a Task Scheduler task, **PasheThakbo**, that runs as you at your logon, 30 s after you sign in. The task
  runs `-Start -Tunnel -Auto` with no window. If it fails, Windows retries it 3 times, a minute apart.
- It puts five shortcuts on the desktop:

| Shortcut | What it does |
|---|---|
| Pashe Thakbo – Start | Starts everything plus the tunnel and the watchdog. Also the way back to normal after a stage mode. |
| Pashe Thakbo – Stop | Stops the watchdog, then everything it started. |
| Pashe Thakbo – Status | Opens http://localhost:3000/ops. |
| Pashe Thakbo – Offline (stage) | Pins offline mode for the talk (see the stage plan). |
| Pashe Thakbo – Judges (tunnel) | Back online with the tunnel, for the judges' phones. |

**At logon** the app starts by itself, in about 30 s after the 30 s delay. Then the **watchdog** keeps it up:

- **Every 15 s** it checks the classifier, the API, the website and ngrok. A part that fails 2 checks in a row is
  restarted on its own. If it keeps failing, the watchdog waits longer each time (15 s, 30 s, 60 s, up to 5 minutes).
  After 5 restarts in 10 minutes it stops trying and shows a notification.
- **Every 30 s** it tests the internet.
  - If the internet is gone 2 checks in a row, it goes **offline**: ngrok stops, and the API restarts with no keys,
    using the built-in library and template replies.
  - Once the internet is back for 3 checks, it goes **online** again, with the same ngrok address.
  - The website stays up the whole time. Measured: the API is away for 2–4 s per switch, and crisis replies were never
    missing for more than 2 s.

Logs are in `.run\logs\` (5 files of 1 MB at most for each log). They hold status lines only: never what anyone types
or says, and no addresses with query strings.

### The status page: http://localhost:3000/ops

It shows whether each part is up, the mode (online or offline), the ngrok address in large text, a QR code for it, the
uptime and last restart of each part, and the library and reply mode. It refreshes every 5 s. It works only on the
laptop: through ngrok it is a 404. It never shows anything a user typed.

### Notifications (bottom right)

| Notification | Meaning |
|---|---|
| Offline mode: use http://localhost:3000 | The internet dropped. Demo on the laptop; the switch back is automatic. |
| Online: https://…ngrok-free.dev | The internet is back and the tunnel is up again, at the same address. |
| Pashe Thakbo: api keeps failing (or ml, web, ngrok) | 5 restarts in 10 minutes did not help. Use Stop, then Start, and see `.run\logs\<part>.err.log`. |
| Update failed, kept the current version | `-Update` found a failing test or build. Nothing changed. |
| Stopped | The Stop shortcut finished. |

### Force a mode

`-Mode offline`, `-Mode online` or `-Mode auto` (the default) pins the mode while the watchdog runs. It applies within
a few seconds.

## Demo day: the stage plan

1. The evening before, online: `-Setup`, then log off and on again (or use the Start shortcut). Open `/ops`: all parts
   should be up. Run `-Check`.
2. Open the ngrok address once on every demo phone and tap "Visit Site" on ngrok's warning page. It shows once per
   device.
3. **The talk:** use the **Offline (stage)** shortcut (`-Stage`). Offline mode is pinned and the demo runs on
   http://localhost:3000 on the laptop. It switches in about 3 s and needs no internet. The tunnel is off.
4. **The judges try it on their phones:** use the **Judges (tunnel)** shortcut (`-Stage -Tunnel`). The app goes online
   and the tunnel comes back at the same address in about 7 s. Show the QR code on `/ops`.
5. **If the Wi-Fi drops:** nothing to do. The watchdog switches to offline by itself, and back when the Wi-Fi returns.
   Keep demoing on http://localhost:3000 meanwhile.
6. For a room of phones, copy `.env.demo.example` to `.env.demo` (never committed). It holds 5 times the usual
   per-phone limits and is read at every start. Crisis replies are never limited.

## Updating (manual, never on the day)

`-Update` moves to the tag `demo-14dec` (`-Update -Channel main`: to `origin/main`), and only as a fast-forward. First
it runs pytest and the website build on a temporary copy. Only if both pass does it stop, switch, rebuild and start
again. Otherwise it keeps the running version and shows "Update failed, kept the current version". The watchdog never
updates by itself.

## After the hackathon: switch everything off

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Uninstall -Stop
```

This removes the PasheThakbo task and the desktop shortcuts, then stops the watchdog, the API, the classifier, the
website and ngrok. Check with `Get-ScheduledTask PasheThakbo` (not found) and `Get-Process ngrok` (none). To cut
ngrok off completely, also remove the token with `ngrok config edit`, or revoke it in the ngrok dashboard.

## ngrok notes

- The free plan gives your account one fixed address (`https://<words>.ngrok-free.dev`). Choosing your own name, such as
  `pashe-thakbo-prototype`, needs a paid ngrok plan (ngrok refuses with ERR_NGROK_313). With one, run
  `-Start -Tunnel -Url https://pashe-thakbo-prototype.ngrok.app`.
- The free plan has a monthly data limit. Check the usage page in the ngrok dashboard before the demo.
- Every new device sees ngrok's warning page once. ngrok then keeps a cookie that only records the click.
- ngrok can see the traffic. Use made-up stories only, and stop the tunnel after the demo.
- All phones on one Wi-Fi share one internet address, so they share the per-address limits (per minute: 10 new
  sessions, 20 story and 20 chat turns). Crisis replies are never limited. For a room full of phones, use `.env.demo`
  (see the stage plan), then `-Stop` and `-Start` again.

## Public link (Vercel)

The website also runs on Vercel (free Hobby plan). Phones open the Vercel link and never see ngrok's warning page.
The pages, the emergency numbers and quick exit come from Vercel. Every `/api` call goes from Vercel to this laptop
through the ngrok tunnel, so Bondhu works only while the laptop runs `-Start -Tunnel`.

- Vercel settings (Project, Environment Variables): `API_ORIGIN` = the ngrok address, `PROXY_SECRET` = the same long
  random value as in the laptop's `.env`, `NEXT_PUBLIC_VOICE_ORIGIN` = the ngrok address.
- The laptop's `.env` has `PROXY_SECRET` and `PUBLIC_URL` = the Vercel link. `-Start` adds `PUBLIC_URL` to the
  allowed origins; `-Status` prints it with up or down.
- Vercel adds `X-Proxy-Secret` and the phone's address (`X-Client-IP`). The API trusts that address only when the
  secret matches, so each phone gets its own limits even though all calls come from Vercel.
- Voice notes skip Vercel: Vercel takes at most 4.5 MB per request and a voice note may be up to 10 MB, so the page
  sends them straight to the ngrok address with the skip-warning header.
- When the laptop or ngrok is off, the page shows a banner: Bondhu and the online tools are paused; the emergency
  numbers, quick exit and the information pages still work.
- Redeploy after a change: in `frontend/`, run `vercel --prod`.

## If something goes wrong

| What you see | What to do |
|---|---|
| `Port 8081 is in use` | Something other than the Docker stack holds it. Find it with `Get-NetTCPConnection -LocalPort 8081`. |
| The mic is refused | The mic only works on the `https://` address or on localhost. Allow it under the lock icon, or upload a voice note or type. |
| Blank page or "We can't reach the service" on a phone | Open the address again and tap "Visit Site" on the warning page. Then run `-Check`. |
| The classifier is slow (`mlUp` false) | Choose the type yourself with "ধরন বেছে নিন" (the cards fallback). `-Stop`, then `-Start` again. |
| `library: seed` while online | Supabase did not answer. The built-in library answers; it retries by itself every minute. |
| A step fails in `-Start` | Read the matching `.run\logs\*.err.log`. `.run\` holds logs, process ids and status only and is never committed. |
| `/ops` says the watchdog is not running | Use the Start shortcut. `.run\logs\watchdog.log` says why it stopped. |
| A part shows "gave up" on `/ops` | Stop, then Start. If it gives up again, read its `.err.log`. |
