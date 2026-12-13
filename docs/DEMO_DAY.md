# Demo day (14 Dec)

Everything runs on the laptop. The phones reach it through the public links. The laptop works with no internet at all.

## Morning checklist

1. Laptop on power, lid open, sleep off. Log in: the app starts by itself 30 s later (task `PasheThakbo`).
2. In PowerShell, in the repo folder: `.\scripts\deploy_local.ps1 -Status`. ML, API, Frontend and ngrok must say `up`; vercel must say `(up)`.
3. `.\scripts\deploy_local.ps1 -Check`: every row PASS, the first row is `API is ours at HEAD`.
4. On each demo phone, open both links once:
   - the Vercel link https://pashe-thakbo.vercel.app (QR below, also in `docs/qr_vercel.png`)
   - the ngrok link `https://untempered-margarita-voluntarily.ngrok-free.dev` (tap "Visit Site" once per phone).
5. On one phone, type "hi" (you get the invitation), then use quick exit.

## Which shortcut (desktop)

| Moment | Shortcut | What it does |
|---|---|---|
| The talk (on the projector) | **Pashe Thakbo – Offline (stage)** | laptop only, `http://localhost:3000`, built-in library and template replies; switch about 8 s, first reply under 1 s |
| Judges' phones | **Pashe Thakbo – Judges (tunnel)** | back online, same ngrok link, Vercel works again; switch about 8 s, first reply about 3 s |
| Something is stuck | **Pashe Thakbo – Start** | starts whatever is missing (safe to click twice) |
| Status page | **Pashe Thakbo – Status** | opens `http://localhost:3000/ops` |

## If the Wi-Fi drops

Do nothing. The laptop switches to offline by itself. Keep going on `http://localhost:3000` on the laptop. Phones see the offline banner, and the emergency numbers and quick exit still work.

## 30-second recovery

| What you see | Do this |
|---|---|
| API down (`/ops` red, replies fail) | wait up to a minute (the watchdog restarts it), else click **Start** |
| Frontend down (localhost does not load) | click **Start** |
| Mic denied on a phone | tap the lock icon in the address bar, allow the microphone; or just type, voice is optional |
| ngrok down (ngrok link fails) | click **Judges (tunnel)** again (same link); if still down, present on the laptop with **Offline (stage)** |
| Vercel page shows the offline banner | the laptop or the tunnel is unreachable: click **Judges (tunnel)**; pages, numbers and quick exit keep working meanwhile |

## After the hackathon

1. `.\scripts\deploy_local.ps1 -Uninstall` (removes the logon task and the shortcuts).
2. `.\scripts\deploy_local.ps1 -Stop` (stops the app and ngrok).
3. Delete the Vercel project: `vercel project rm pashe-thakbo`.
4. Rotate every key: Supabase, the LLM keys, the ngrok authtoken and PROXY_SECRET.

## The public link

Vercel: https://pashe-thakbo.vercel.app

![QR code for the Vercel link](qr_vercel.png)

The QR code is made locally from the Vercel link (no online QR service):
`.venv\Scripts\python.exe -c "import qrcode,sys; qrcode.make(sys.argv[1]).save('docs/qr_vercel.png')" https://pashe-thakbo.vercel.app`
