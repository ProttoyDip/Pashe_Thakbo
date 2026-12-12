# Demo runbook: 14 Dec stage

For whoever runs the laptop on stage. Every command is PowerShell, run from the repo root on the demo laptop.

## 0. The night before (with internet)

```powershell
git checkout main; git pull
.venv\Scripts\pip install -r api\requirements.txt -r api\requirements-voice.txt
cd frontend; npm ci; npm run build; cd ..          # fonts are bundled at build time; API base 127.0.0.1:8081
Test-Path C:\pt_models\V2B_s42, C:\pt_models\whisper # both must be True
$env:PYTHONIOENCODING="utf-8"; .venv\Scripts\python -m pytest -q api\tests tests   # all pass
```

Copy `data/legal/` onto the laptop too (it is not in git). The app does not need it at runtime.

## 1. Start (Wi-Fi can be off)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\demo_local.ps1 -Model   # real classifier + Whisper, no LLM, no Supabase
```

It prints `API http://127.0.0.1:8081` and `App http://localhost:3000`. Leave that window open: closing it stops everything.
The app calls the API at `http://127.0.0.1:8081` (fixed at build time; `NEXT_PUBLIC_API_URL` overrides it). Never use
`localhost:8081`: Docker/WSL may hold `[::1]:8081` and every call would 404.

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
| Wi-Fi down | Nothing to change: `-Model` and safe mode both run fully offline (seed library, templates, no LLM). |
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
