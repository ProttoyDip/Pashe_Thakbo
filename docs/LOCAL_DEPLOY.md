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

## Demo day checklist

1. The evening before, online: `-Setup`.
2. On the day: `-Start -Tunnel`, then `-Check`.
3. Open the ngrok address once on every demo phone and on the laptop, and tap "Visit Site" on ngrok's warning page.
   It shows once per device.
4. Keep a tab open on http://localhost:3000 on the laptop as the backup.
5. After the demo: `-Stop`.

If the venue Wi-Fi fails: `-Stop`, then `-Start -Offline`, and demo on http://localhost:3000 on the laptop. Offline
uses the built-in library and template replies. It starts in about 30 s and needs no internet at all.

## ngrok notes

- The free plan gives your account one fixed address (`https://<words>.ngrok-free.dev`). Choosing your own name, such as
  `pashe-thakbo-prototype`, needs a paid ngrok plan (ngrok refuses with ERR_NGROK_313). With one, run
  `-Start -Tunnel -Url https://pashe-thakbo-prototype.ngrok.app`.
- The free plan has a monthly data limit. Check the usage page in the ngrok dashboard before the demo.
- Every new device sees ngrok's warning page once. ngrok then keeps a cookie that only records the click.
- ngrok can see the traffic. Use made-up stories only, and stop the tunnel after the demo.
- All phones on one Wi-Fi share one internet address, so they share the per-address limits (per minute: 10 new
  sessions, 20 story and 20 chat turns). Crisis replies are never limited. For a room full of phones, raise them in
  `.env`, for example `RL_SESSION=100`, `RL_STORY=100` and `RL_CHAT=200`, then `-Stop` and `-Start` again.

## If something goes wrong

| What you see | What to do |
|---|---|
| `Port 8081 is in use` | Something other than the Docker stack holds it. Find it with `Get-NetTCPConnection -LocalPort 8081`. |
| The mic is refused | The mic only works on the `https://` address or on localhost. Allow it under the lock icon, or upload a voice note or type. |
| Blank page or "We can't reach the service" on a phone | Open the address again and tap "Visit Site" on the warning page. Then run `-Check`. |
| The classifier is slow (`mlUp` false) | Choose the type yourself with "ধরন বেছে নিন" (the cards fallback). `-Stop`, then `-Start` again. |
| `library: seed` while online | Supabase did not answer. The built-in library answers; it retries by itself every minute. |
| A step fails in `-Start` | Read the matching `.run\*.err.log`. These files hold logs and process ids only and are never committed. |
