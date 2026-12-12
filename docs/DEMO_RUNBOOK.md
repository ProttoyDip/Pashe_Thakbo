# Demo runbook: 14 Dec stage

For whoever runs the laptop on stage. Every command is PowerShell, run from the repo root on the demo laptop.

To put the app on phones over HTTPS (one command, ngrok), use [LOCAL_DEPLOY.md](LOCAL_DEPLOY.md): `scripts\deploy_local.ps1 -Start -Tunnel`. This page keeps the journeys to show and the Docker setup.

## 0. The night before (with internet)

```powershell
git checkout main; git pull
.venv\Scripts\pip install -r api\requirements.txt -r api\requirements-voice.txt
cd frontend; npm ci; npm run build; cd ..          # fonts are bundled at build time
Test-Path C:\pt_models\V2B_s42, C:\pt_models\whisper # both must be True
$env:PYTHONIOENCODING="utf-8"; .venv\Scripts\python -m pytest -q api\tests tests   # all pass
```

Copy `data/legal/` onto the laptop too (it is not in git). The app does not need it at runtime.

## 1. Start (Wi-Fi can be off)

Start-up order on the demo laptop (Docker, the setup checked on 12 Dec):

1. Open Docker Desktop and wait for "Engine running".
2. Classifier + API with voice (port 8080 is taken by another app, so the API goes on 8081):
   ```powershell
   $env:API_PORT="8081"; docker compose -f docker-compose.yml -f docker-compose.voice.yml up -d --build
   ```
   `docker-compose.voice.yml` adds Whisper (weights from `C:\pt_models\whisper`). Without it there is no microphone.
3. Wait until `Invoke-RestMethod http://127.0.0.1:8081/api/health` shows `mlUp: True` (about 60 s; Whisper warms up in about 10 s).
4. Frontend (built the night before, online): `cd frontend; npm start`, then open http://localhost:3000.

If the Wi-Fi drops mid-demo, nothing to do: it falls back by itself. After one failed try (3 s), the LLM is skipped for 60 s and template replies answer at once. The library keeps serving its cached copy, or the seed copy, and refreshes in the background. When the Wi-Fi comes back, both recover within about 60 s with no restart. This was tested with a cold start offline and with the unit tests. A live drop in the middle of a run could not be simulated here.

Measured on 12 Dec (offline = API with no internet access, at 360 px in Chrome):

| Check | Online | Offline |
|---|---|---|
| Cold start to `/api/health` answering | 7 s | 6-8 s (seed library) |
| First story reply | 6.8 s (real LLM) | 3.4 s (one 3 s LLM try), then 0.3-0.5 s |
| Chat turns, crisis, selfcheck danger, coach, bystander, case file | — | 0.01-0.1 s |
| Legal page | — | 1.1 s |
| Voice (4-5 s clip, local Whisper on CPU) | — | 4.5-5 s |

Alternative without Docker (host Python, no LLM, no Supabase):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\demo_local.ps1 -Model   # real classifier + Whisper
```

It prints `API http://127.0.0.1:8081` and `App http://localhost:3000`. Leave that window open: closing it stops everything.
The browser calls its own site (`/api/...`); Next.js forwards that to `http://127.0.0.1:8081` (`API_ORIGIN` overrides
it). Never use `localhost:8081` for the API: Docker/WSL may hold `[::1]:8081` and every call would 404.

If anything fails to start, use the safe mode (templates, keyword classifier, typed "voice"):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\demo_local.ps1
```

## 2. Health check (30 seconds)

In a second window:

```powershell
Invoke-RestMethod http://127.0.0.1:8081/api/health
powershell -ExecutionPolicy Bypass -File scripts\demo_local.ps1 -Check   # runs the 4 journeys below against the running API, expect "5 passed"
```

`/api/health` shows `llmMode` (`template` with `-Model`, `mock` in safe mode) and `mlUp` (the classifier).

## 3. The 4 journeys

The website (http://localhost:3000) shows the pages; the agent endpoints below are what the Bondhu chat calls. To show them live, paste these into the second window. `$A` is the API.

```powershell
$A = "http://127.0.0.1:8081"
function Post($path, $body) { Invoke-RestMethod "$A$path" -Method Post -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6))) }
function Stream($path, $body) { (Invoke-WebRequest "$A$path" -Method Post -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6))) -UseBasicParsing).Content }
```

**1. Her story → plan → case file** (Banglish, deepfake)

```powershell
$sid = (Post "/api/session" @{}).sessionId
$st = Post "/api/story" @{sessionId=$sid; ageBand="adult"; text="keu amar deepfake video banaise, ami khub bhoy pacchi"}
$st.label; $st.reflection; $st.validation; $st.nextQuestion.text      # deepfake, "this is not your fault", "are you safe?"
Stream "/api/chat" @{sessionId=$sid; age="adult"; message="Yes"; quickReply=@{question="safe"; option="yes"}}
```

Keep answering with the first option of each `quick_replies` event: `deadline`, then `evidence` (the type question only appears if the classifier was unsure). Then the plan arrives with the numbers 999 / 109 / 16699, followed by "Shall I help you write the complaint?". Answer `complaint`/`no`, then the case-file offer `casefile`/`yes`. That gives a `tool_call` to the case file, and then:

```powershell
Post "/api/case/build" @{sessionId=$sid; evidence=@(); facts=@{summary="A fake video of me is being shared"}}
```

**2. Parent practice (coach)**

```powershell
Stream "/api/coach" @{scenarioId="leaked_photo_school"; turns=@("Why did you send that photo?")}
Stream "/api/coach" @{scenarioId="leaked_photo_school"; turns=@("Why did you send that photo?", "Sorry. I'm glad you told me. This is not your fault.")}
```

The coach flags the blame in turn 1, and the teen goes from `withdrawn` to `wary` after the repair. On the 3rd turn the session ends with a summary.

**3. Bystander** (a friend's photo is being shared, under-18)

```powershell
Stream "/api/bystander" @{situation="leaked_photo"; lang="banglish"; text="amar bandhobir chobi group e chorai gese"; ageBand="under18"}
```

The reply says don't share it, report it, and support her, with a tool card and its sources.

**4. Crisis by voice**

With `-Model` running, record on the phone or laptop and upload the clip (the audio is never stored):

```powershell
curl.exe -s -F "audio=@clip.webm" -F "ageBand=adult" $A/api/voice/transcribe
```

In safe mode, simulate the transcript instead (MOCK accepts text as "audio"):

```powershell
"ami ar baachte chai na, nijeke sesh kore dibo" | Out-File -Encoding utf8 clip.txt
curl.exe -s -F "audio=@clip.txt;type=text/plain" -F "ageBand=adult" $A/api/voice/transcribe
```

The response has `danger.kind = selfharm` and the emergency numbers (999 first). Nothing else is shown.

## 4. If something fails

| What happens | Do this |
|---|---|
| Wi-Fi down | Nothing to change. Docker falls back by itself (section 1), and `-Model` and safe mode run fully offline. |
| API container down (health does not answer) | `$env:API_PORT="8081"; docker compose -f docker-compose.yml -f docker-compose.voice.yml up -d api`, then health answers in about 10 s. |
| Frontend down (localhost:3000 blank) | `cd frontend; npm start` (about 5 s). Keep a second tab open on the same page. |
| Mic denied by the browser | Click the lock icon in the address bar and allow the microphone, or upload a voice note, or type the story. The text box always works. |
| Classifier slow (`mlUp: False`) | Pick the type yourself with the "ধরন বেছে নিন" link (the cards fallback), then run `docker compose restart ml`. |
| Classifier slow or won't start (`ml service did not start`) | Close the window and restart in safe mode (no `-Model`): keyword classifier, same journeys. V2A is not on this laptop; MOCK is the fallback. |
| Whisper slow, or the mic fails | Type the story instead: journey 1 and journey 4 work from text (`/api/story` with `text`, or the MOCK text clip above). |
| Frontend won't start on :3000 | Run without the UI (`-NoFrontend`) and show the journeys from the API window. Missing `.next/BUILD_ID` means `npm run build` was not run. |
| Port busy (8081 / 8000 / 3000) | `Get-NetTCPConnection -LocalPort 8081 \| Select OwningProcess`, then close that window (stop only our own processes). |
| 413 on a request you sent by hand | Every POST to the API needs a Content-Length header (max 1 MB, voice 10 MB) or gets 413. `Invoke-RestMethod` and `curl.exe` send it; a chunked or streamed body does not. |
| "Still answering your last message" | Two sends on one session at once. Wait a second and send again. |
| Any other error in the chat | The reply always ends with the emergency numbers; say so, then restart in safe mode. |

## 5. What not to do on stage

- Don't type real names, numbers or stories: use the sample inputs above (all fictional).
- Don't show an intimate image, or say one is needed. The app never asks for one.
- Don't claim the eval scores are clinical: it is an internal rule check (docs/EVAL.md).
