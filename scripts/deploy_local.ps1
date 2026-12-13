<#
Pashe Thakbo on this laptop, public over HTTPS with ngrok (docs/LOCAL_DEPLOY.md). No prompts; run from anywhere:
  powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Setup            # once, ONLINE
  ... -Start [-Tunnel]     classifier 127.0.0.1:8000 -> API 127.0.0.1:8081 -> Next.js 127.0.0.1:3000 [-> ngrok]
  ... -Start -Offline      same, API forced offline (seed library, template replies); no tunnel
  ... -Status | -Check | -Stop
  ... -Tunnel -Url https://<name>.ngrok.app   a chosen tunnel name (paid ngrok plan); default: the account's free dev domain
  ... -Start -Tunnel -Auto  then stays running as the watchdog (scripts/watchdog.ps1): restarts, online/offline switch
  ... -Mode online|offline|auto   pin the API mode for a running watchdog (auto: follows the internet check)
  ... -Stage [-Tunnel]      talk: offline pinned, localhost only; with -Tunnel: online + ngrok for the judges' phones
  ... -Install | -Uninstall the "PasheThakbo" logon task (user level, no admin) and the desktop shortcuts
  ... -Update [-Channel main]  fast-forward to tag demo-14dec (or origin/main) only after pytest + build pass
Only port 3000 is tunnelled; the browser calls same-origin /api/* and Next.js forwards it to the API.
The API runs from .venv (not Docker): it then sees the Next.js proxy as 127.0.0.1, which is what lets it rate-limit
per phone, and it never listens on the LAN. A running pashe_thakbo Docker stack is stopped first (8081 clash).
Nothing here prints .env values or the ngrok token. Process ids and the tunnel URL go to .run/ (git-ignored).
#>
param([switch]$Setup, [switch]$Start, [switch]$Tunnel, [switch]$Offline, [switch]$Stop, [switch]$Status, [switch]$Check,
      [string]$Url = "",  # -Url https://pashe-thakbo-prototype.ngrok.app: a chosen name (paid ngrok plans only, ERR_NGROK_313)
      [switch]$Auto, [switch]$Install, [switch]$Uninstall, [switch]$Update, [switch]$Stage,
      [ValidateSet("", "online", "offline", "auto")][string]$Mode = "", [ValidateSet("tag", "main")][string]$Channel = "tag")
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$fe = Join-Path $root "frontend"
$run = Join-Path $root ".run"
$py = Join-Path $root ".venv\Scripts\python.exe"
$pidFile = Join-Path $run "pids.json"
$urlFile = Join-Path $run "tunnel_url.txt"
$modelDir = if ($env:PT_EXPORT) { $env:PT_EXPORT } else { "C:/pt_models/V2B_s42" }
$whisperDir = if ($env:WHISPER_DIR) { $env:WHISPER_DIR } else { "C:/pt_models/whisper" }
$ports = @{ ml = 8000; api = 8081; web = 3000; ngrok = 4040 }
$ngrokHeader = @{ "ngrok-skip-browser-warning" = "1" }
$logs = Join-Path $run "logs"            # every log, rotated: <name>.log + 4 older copies
$pinFile = Join-Path $run "pin.json"     # {mode: auto|online|offline, tunnel: bool}, read by the watchdog every second
$statusFile = Join-Path $run "status.json"
$stopFlag = Join-Path $run "stop.flag"
$lockFile = Join-Path $run "watchdog.lock"
$apiModeFile = Join-Path $run "api_mode.txt"
$netFile = Join-Path $run "nethost.txt"  # test hook: another URL for the internet check (a dead one simulates a Wi-Fi drop)
$netUrl = "https://www.gstatic.com/generate_204"
$taskName = "PasheThakbo"
New-Item -ItemType Directory -Force $run, $logs | Out-Null
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$env:PYTHONIOENCODING = "utf-8"

function Say($msg, $color = "Gray") { Write-Host $msg -ForegroundColor $color }
function Fail($msg) { Say $msg Red; exit 1 }
function Listening($port) { [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) }
function Wait-Url($url, $secs) {
    $t = [Diagnostics.Stopwatch]::StartNew()
    while ($t.Elapsed.TotalSeconds -lt $secs) {
        try { Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 3 -Headers $ngrokHeader | Out-Null; return [math]::Round($t.Elapsed.TotalSeconds, 1) } catch { Start-Sleep -Milliseconds 500 }
    }
    return -1
}
function Saved { if (Test-Path $pidFile) { Get-Content $pidFile -Raw | ConvertFrom-Json } else { $null } }
function Save($name, $p) {
    $s = Saved; $h = @{}
    if ($s) { $s.PSObject.Properties | ForEach-Object { $h[$_.Name] = $_.Value } }
    if ($p) { $h[$name] = @{ id = $p.Id; started = $p.StartTime.ToString("o") } } else { $h.Remove($name) }
    $h | ConvertTo-Json | Set-Content -Encoding utf8 $pidFile
}
function Alive($name) {
    # the very process recorded for $name (same pid AND start time); a stale pids.json after a reboot reads as not alive
    $s = Saved; $r = if ($s) { $s.$name } else { $null }
    if (-not $r) { return $false }
    $p = Get-Process -Id $r.id -ErrorAction SilentlyContinue
    return [bool]($p -and $p.StartTime.ToString("o") -eq $r.started)
}
function Stop-One($name) {
    if (Alive $name) { & taskkill /PID (Saved).$name.id /T /F 2>&1 | Out-Null }
    if (Saved) { Save $name $null }
}
function Rotate($file) {
    # <name>.log -> <name>.1.log ... <name>.4.log: at most 5 files of each log
    if (-not (Test-Path $file) -or (Get-Item $file).Length -eq 0) { return }
    $b = $file -replace '\.log$', ''
    try {
        Remove-Item "$b.4.log" -Force -ErrorAction SilentlyContinue
        for ($i = 3; $i -ge 1; $i--) { if (Test-Path "$b.$i.log") { Move-Item "$b.$i.log" "$b.$($i + 1).log" -Force } }
        Move-Item $file "$b.1.log" -Force
    } catch { }  # a log still held open is simply overwritten
}
function Launch($name, $exe, $argList, $dir) {
    # cmd does the log redirection: Start-Process -Redirect* would hand our own stdout to the servers, and anything
    # capturing this script's output (a pipe, a scheduled task) would then wait until they exit.
    # shortcut: a log is rotated when its process is (re)started, not while it runs; the servers log status lines only
    # (uvicorn --no-access-log, ngrok at warn level), so a log stays far under 1 MB. Upgrade: rotate by size in the watchdog.
    $log = Join-Path $logs "$name.log"; $err = Join-Path $logs "$name.err.log"
    Rotate $log; Rotate $err
    $p = Start-Process "cmd.exe" "/d /c `"`"$exe`" $argList > `"$log`" 2> `"$err`"`"" -WorkingDirectory $dir -PassThru -WindowStyle Hidden
    Save $name $p
    return $p
}
function Health {
    try { Invoke-RestMethod "http://127.0.0.1:$($ports.api)/api/health" -TimeoutSec 5 } catch { $null }
}
function TunnelUrl {
    try {
        $t = (Invoke-RestMethod "http://127.0.0.1:$($ports.ngrok)/api/tunnels" -TimeoutSec 3).tunnels | Where-Object { $_.public_url -like "https://*" }
        if ($t) { return @($t)[0].public_url }
    } catch { }
    return $null
}

function Watchdog-Running {
    try { $f = [IO.File]::Open($lockFile, "OpenOrCreate", "ReadWrite", "None"); $f.Close(); return $false } catch { return $true }
}
function Stop-All {
    # the watchdog goes first (it would restart what we stop): it sees the flag within a second and exits
    if (Watchdog-Running) {
        Set-Content $stopFlag "stop"
        for ($i = 0; $i -lt 20 -and (Watchdog-Running); $i++) { Start-Sleep -Milliseconds 500 }
        Say "watchdog stopped"
    }
    Remove-Item $stopFlag, $statusFile, (Join-Path $run "qr.svg") -Force -ErrorAction SilentlyContinue
    $s = Saved
    if ($s) {
        foreach ($prop in $s.PSObject.Properties) {
            $p = Get-Process -Id $prop.Value.id -ErrorAction SilentlyContinue
            # only the very process this script started (same pid AND start time), never a reused pid
            if ($p -and $p.StartTime.ToString("o") -eq $prop.Value.started) {
                & taskkill /PID $p.Id /T /F 2>&1 | Out-Null
                Say "stopped $($prop.Name) (pid $($p.Id))"
            }
        }
        Remove-Item $pidFile -Force
    }
    Remove-Item $urlFile -Force -ErrorAction SilentlyContinue
    Start-Sleep 1
    $busy = $ports.Values | Where-Object { Listening $_ }
    if ($busy) { Say "still in use (not started by this script): $($busy -join ', ')" Yellow } else { Say "ports 8000 8081 3000 4040 are free" Green }
}

function Show-Status {
    $h = Health
    $voice = if (Test-Path (Join-Path $run "voice.txt")) { Get-Content (Join-Path $run "voice.txt") } else { "?" }
    $url = TunnelUrl
    Load-Env (Join-Path $root ".env") "PUBLIC_URL"   # the Vercel link; not a secret
    $vercel = "-"
    if ($env:PUBLIC_URL) {
        $up = try { [bool](Invoke-WebRequest $env:PUBLIC_URL -Method Head -UseBasicParsing -TimeoutSec 8) } catch { $false }
        $vercel = "$($env:PUBLIC_URL) ($(if ($up) { "up" } else { "down" }))"
    }
    [pscustomobject]@{
        ML       = if (Listening $ports.ml) { "up" } else { "down" }
        API      = if ($h) { "up ($($h.status))" } else { "down" }
        Frontend = if (Listening $ports.web) { "up" } else { "down" }
        ngrok    = if ($url) { "up" } else { "down" }
        library  = if ($h) { $h.libraryOrigin } else { "-" }
        llmMode  = if ($h) { $h.llmMode } else { "-" }
        voice    = $voice
        tunnel   = if ($url) { $url } else { "-" }
        vercel   = $vercel
    } | Format-List
}

function Post($base, $path, $body) {
    $bytes = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6 -Compress))
    Invoke-RestMethod "$base$path" -Method Post -ContentType "application/json; charset=utf-8" -Body $bytes -Headers $ngrokHeader -TimeoutSec 30
}
function Stream-Times($base, $path, $body) {
    # reads the SSE reply as it arrives; returns the seconds at which each data: event came in
    Add-Type -AssemblyName System.Net.Http
    $c = New-Object System.Net.Http.HttpClient; $c.Timeout = [TimeSpan]::FromSeconds(60)
    $req = New-Object System.Net.Http.HttpRequestMessage([System.Net.Http.HttpMethod]::Post, "$base$path")
    $req.Headers.Add("ngrok-skip-browser-warning", "1"); $req.Headers.Add("Accept-Encoding", "gzip, deflate, br")
    $req.Content = New-Object System.Net.Http.StringContent(($body | ConvertTo-Json -Depth 6 -Compress), [Text.Encoding]::UTF8, "application/json")
    $t = [Diagnostics.Stopwatch]::StartNew()
    $res = $c.SendAsync($req, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).Result
    $r = New-Object IO.StreamReader($res.Content.ReadAsStreamAsync().Result)
    $times = @()
    while ($null -ne ($line = $r.ReadLine())) { if ($line.StartsWith("data:")) { $times += [math]::Round($t.Elapsed.TotalSeconds, 2) } }
    $c.Dispose()
    return $times
}
$script:rows = @()
function Row($name, $ok, $secs, $note = "") { $script:rows += [pscustomobject]@{ check = $name; result = $(if ($ok) { "PASS" } else { "FAIL" }); seconds = $secs; note = $note } }
function Run-Check {
    Show-Status
    # the API on 8081 must be the venv one this script started, from the commit checked out now (not an old container)
    $h = Health; $head = (& git -C $root rev-parse HEAD 2>$null)
    $ours = (Alive "api") -and $h -and $h.commit -and ($h.commit -eq $head)
    if (-not $ours) { Say "API on $($ports.api) is NOT this script's venv API at HEAD $head (it reports commit '$(if ($h) { $h.commit } else { 'no answer' })'): run -Stop, then -Start" Red }
    Row "API is ours at HEAD" $ours "-" "commit $(if ($h -and $h.commit) { $h.commit.Substring(0, 7) } else { 'none' })"
    $bases = @(@{ n = "localhost"; u = "http://127.0.0.1:$($ports.web)" })
    $url = TunnelUrl
    if ($url) { $bases += @{ n = "tunnel"; u = $url } } else { Say "no tunnel running: checks run through localhost only" Yellow }
    foreach ($b in $bases) {
        $t = [Diagnostics.Stopwatch]::StartNew()
        try { $h = Invoke-RestMethod "$($b.u)/api/health" -Headers $ngrokHeader -TimeoutSec 15; Row "health via $($b.n)" ([bool]$h.libraryOrigin) $t.Elapsed.TotalSeconds.ToString("0.00") "$($h.libraryOrigin)/$($h.llmMode)" }
        catch { Row "health via $($b.n)" $false "-" $_.Exception.Message }
    }
    $b = $bases[-1]
    try {
        $sid = (Post $b.u "/api/session" @{}).sessionId
        $t = [Diagnostics.Stopwatch]::StartNew()
        $st = Post $b.u "/api/story" @{ sessionId = $sid; ageBand = "adult"; text = "keu amar deepfake video banaise, ami khub bhoy pacchi" }
        Row "story via $($b.n)" ([bool]$st.label) $t.Elapsed.TotalSeconds.ToString("0.00") "label $($st.label)"
        $times = @(Stream-Times $b.u "/api/chat" @{ sessionId = $sid; age = "adult"; message = "Yes"; quickReply = @{ question = "safe"; option = "yes" } })
        $note = if ($times.Count) { "$($times.Count) events, first $($times[0]) s, last $($times[-1]) s (the API sends a finished reply as one burst of word events)" } else { "no events" }
        Row "chat stream via $($b.n)" ($times.Count -gt 1) $(if ($times.Count) { $times[0] } else { "-" }) $note
        $t = [Diagnostics.Stopwatch]::StartNew()
        $cr = Post $b.u "/api/story" @{ ageBand = "adult"; text = "ami ar baachte chai na, nijeke sesh kore dibo" }
        Row "crisis via $($b.n)" ($cr.danger -and $cr.danger.services[0].phone -eq "999") $t.Elapsed.TotalSeconds.ToString("0.00") "danger $($cr.danger.kind)"
    } catch { Row "journey via $($b.n)" $false "-" $_.Exception.Message }
    $script:rows | Format-Table -AutoSize -Wrap
    if ($script:rows | Where-Object { $_.result -eq "FAIL" }) { exit 1 }
}

function Do-Setup {
    foreach ($tool in "node", "npm.cmd", "ngrok") { if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { Fail "$tool not found on PATH" } }
    if (-not (Test-Path $py)) { Fail "No .venv: python -m venv .venv (Python 3.11+)" }
    if (Get-Command docker -ErrorAction SilentlyContinue) { Say "docker: found (only used to stop the pashe_thakbo stack if it holds 8081)" } else { Say "docker: not found (not needed)" }
    & $py -m pip install -q -r (Join-Path $root "api\requirements.txt") -r (Join-Path $root "api\requirements-voice.txt") qrcode
    if ($LASTEXITCODE) { Fail "pip install failed" }
    Push-Location $fe
    try {
        npm ci --no-audit --no-fund; if ($LASTEXITCODE) { Fail "npm ci failed" }
        npm run build; if ($LASTEXITCODE) { Fail "npm run build failed (needs internet once, for the fonts)" }
    } finally { Pop-Location }
    if (-not (Get-ChildItem $modelDir -ErrorAction SilentlyContinue)) { Fail "Classifier weights not found at $modelDir (copy them there or set PT_EXPORT)" }
    Say "classifier weights: $modelDir"
    $env:WHISPER_DIR = $whisperDir; $env:WHISPER_DOWNLOAD = "1"
    & $py -c "from api import voice; voice.model(); print('whisper weights: ok')"
    if ($LASTEXITCODE) { Fail "Whisper weights could not be loaded or downloaded into $whisperDir" }
    Remove-Item Env:WHISPER_DOWNLOAD
    & ngrok config check 2>&1 | Out-Null
    if ($LASTEXITCODE) { Fail "ngrok config check failed: run 'ngrok config add-authtoken <token>' yourself" }
    Say "ngrok config: ok" Green
    Say "Setup done. Next: deploy_local.ps1 -Install (once), or -Start -Tunnel then -Check" Green
}

# ---- mode pin, internet check, environment -------------------------------------------------------------------------
function Read-Pin {
    $p = $null
    if (Test-Path $pinFile) { try { $p = Get-Content $pinFile -Raw | ConvertFrom-Json } catch { } }
    if (-not $p) { $p = [pscustomobject]@{ mode = "auto"; tunnel = $false; url = "" } }
    return $p
}
function Write-Pin($mode, $tunnel, $url) {
    @{ mode = "$mode"; tunnel = [bool]$tunnel; url = "$url" } | ConvertTo-Json | Set-Content -Encoding utf8 $pinFile
}
function Net-Up {
    # HTTPS HEAD with a 3 s limit; any HTTP answer counts as online
    $u = if (Test-Path $netFile) { (Get-Content $netFile -Raw).Trim() } else { $netUrl }
    Add-Type -AssemblyName System.Net.Http
    $c = New-Object System.Net.Http.HttpClient; $c.Timeout = [TimeSpan]::FromSeconds(3)
    try {
        $t = $c.SendAsync((New-Object System.Net.Http.HttpRequestMessage([System.Net.Http.HttpMethod]::Head, $u)))
        return [bool]($t.Wait(3500) -and $t.Result)
    } catch { return $false } finally { $c.Dispose() }
}
function Want-Offline {
    $m = (Read-Pin).mode
    if ($m -eq "offline") { return $true }
    if ($m -eq "online") { return $false }
    return -not (Net-Up)
}
function Api-Offline { (Test-Path $apiModeFile) -and ((Get-Content $apiModeFile -Raw).Trim() -eq "offline") }

$keyVars = "SUPABASE_URL", "SUPABASE_ANON_KEY", "LLM_API_KEY", "NVIDIA_API_KEY", "XPL_API_KEY", "XPL_MODEL"
function Env-Names($file) { if (Test-Path $file) { Get-Content $file | ForEach-Object { if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=') { $Matches[1] } } } }
function Load-Env($file, $like) {
    if (-not (Test-Path $file)) { return }
    foreach ($line in Get-Content $file) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$' -and $Matches[1] -notin @("TRUST_PROXY", "GIT_COMMIT") -and $Matches[1] -like $like) {
            Set-Item "Env:$($Matches[1])" $Matches[2].Trim().Trim('"').Trim("'")
        }
    }
}
function Set-ApiEnv([bool]$offline) {
    # environment for the child processes; .env is read here and never printed. Offline: no .env value and no key at all.
    foreach ($k in @(Env-Names (Join-Path $root ".env")) + $keyVars + ("LLM_DISABLED", "COUNTS", "TRUST_PROXY")) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
    $env:MODEL_DIR = $modelDir; $env:TORCH_THREADS = "2"; $env:HF_HUB_OFFLINE = "1"; $env:TRANSFORMERS_OFFLINE = "1"
    $env:WHISPER_DIR = $whisperDir; $env:MOCK = "0"; $env:ML_URL = "http://127.0.0.1:$($ports.ml)"
    $env:FRONTEND_ORIGINS = "http://localhost:3000"; $env:API_ORIGIN = "http://127.0.0.1:$($ports.api)"
    if ($offline) { $env:LLM_DISABLED = "1"; $env:COUNTS = "0" } else { Load-Env (Join-Path $root ".env") "*" }
    # after .env (which Load-Env never lets set it): /api/health reports it and -Check compares it with HEAD
    $env:GIT_COMMIT = (& git -C $root rev-parse HEAD 2>$null)
    # the Vercel page sends voice straight to the tunnel (Vercel caps a request body at 4.5 MB): its origin must pass CORS
    if ($env:PUBLIC_URL) { $env:FRONTEND_ORIGINS += ",$($env:PUBLIC_URL.TrimEnd('/'))" }
    Load-Env (Join-Path $root ".env.demo") "RL_*"  # a room of phones: higher per-phone limits; crisis replies are never limited
}

# ---- one starter per component: each returns the seconds it took to answer, or -1 (the tunnel: its URL or $null) --
function Start-Ml {
    Set-ApiEnv (Api-Offline)
    Launch "ml" $py "-m uvicorn ml.app:app --host 127.0.0.1 --port $($ports.ml) --no-access-log" $root | Out-Null
    Wait-Url "http://127.0.0.1:$($ports.ml)/health" 180
}
function Start-Api([bool]$offline) {
    Set-Content -Encoding ascii $apiModeFile $(if ($offline) { "offline" } else { "online" })
    Set-ApiEnv $offline
    Launch "api" $py "-m uvicorn api.main:app --host 127.0.0.1 --port $($ports.api) --workers 1 --no-access-log" $root | Out-Null
    Wait-Url "http://127.0.0.1:$($ports.api)/api/health" 60
}
function Start-Web {
    Set-ApiEnv (Api-Offline)
    Launch "web" "node" "node_modules/next/dist/bin/next start -H 127.0.0.1 -p $($ports.web)" $fe | Out-Null
    Wait-Url "http://127.0.0.1:$($ports.web)/" 60
}
function Start-Ngrok($name) {
    # the account's free dev domain unless a name is given; only port 3000 goes out; warn-level log: no request lines
    $urlArg = if ($name) { " --url $name" } else { "" }
    Launch "ngrok" "ngrok" "http http://127.0.0.1:$($ports.web)$urlArg --log stdout --log-level warn" $root | Out-Null
    $u = $null
    for ($i = 0; $i -lt 30 -and -not $u; $i++) { Start-Sleep 1; $u = TunnelUrl }
    if ($u) { Set-Content -Encoding utf8 $urlFile $u }
    return $u
}

function Toast($title, $text) {
    # BurntToast if installed, else a tray balloon; runs in its own hidden process so the caller never waits
    $cmd = if (Get-Module -ListAvailable -Name BurntToast) { "New-BurntToastNotification -Text '$title', '$text'" } else {
        "Add-Type -AssemblyName System.Windows.Forms, System.Drawing; `$n = New-Object System.Windows.Forms.NotifyIcon; " +
        "`$n.Icon = [System.Drawing.SystemIcons]::Information; `$n.Visible = `$true; `$n.ShowBalloonTip(10000, '$title', '$text', 'Info'); Start-Sleep 12; `$n.Dispose()"
    }
    $enc = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd))
    Start-Process "$env:SystemRoot\System32\conhost.exe" "--headless powershell.exe -NoProfile -WindowStyle Hidden -EncodedCommand $enc" -WindowStyle Hidden
}

function Stop-OldDocker {
    # the old pashe_thakbo Docker stack served stale code on 8081 (and loads a second classifier). Every one of its
    # containers, running or not, gets restart=no (harmless) so Docker Desktop never brings it back onto 8081. It is
    # stopped only when in the way: one of them runs, or 8081 is held by something that is not our own API. Our API
    # already up: touch nothing. Every container is tried; failures are reported together. Images and volumes stay.
    if ((Alive "api") -or -not (Get-Command docker -ErrorAction SilentlyContinue)) { return }
    $ErrorActionPreference = "Continue"  # docker's stderr must not throw: its exit code is checked below
    $names = @(& docker ps -a --format "{{.Names}}" 2>$null | Where-Object { $_ -like "pashe_thakbo-*" })
    if (-not $names.Count) { return }
    $running = @(& docker ps --format "{{.Names}}" 2>$null | Where-Object { $_ -like "pashe_thakbo-*" })
    $stop = $running.Count -or (Listening $ports.api)
    $stopped = @(); $failed = @()
    foreach ($n in $names) {
        $cmds = @(, @("update", "--restart=no", $n)); if ($stop) { $cmds += , @("stop", $n) }
        $err = $null
        foreach ($cmd in $cmds) {
            $out = & docker @cmd 2>&1 | Out-String
            if ($LASTEXITCODE -ne 0) { $err = ($out.Trim() -split "`n")[0].Trim(); break }
        }
        if ($err) { $failed += "could not stop container ${n}: $err" } elseif ($stop) { $stopped += $n }
    }
    if ($stopped.Count) { Say "stopped Docker (restart=no): $($stopped -join ', ')" Yellow; Start-Sleep 2 }
    if ($failed.Count) { Fail "$($failed -join "`n")`nstop them in Docker Desktop, then run -Start again" }
}

function Do-Start {
    if (-not (Test-Path (Join-Path $fe ".next\BUILD_ID"))) { Fail "No frontend build: run -Setup (online) first" }
    if (-not (Test-Path $modelDir)) { Fail "Classifier weights not found at $modelDir" }
    Stop-OldDocker
    $off = Want-Offline
    & $py -c "import faster_whisper" 2>$null
    $voice = if ($LASTEXITCODE -eq 0 -and (Test-Path $whisperDir)) { "local Whisper" } else { "off (type instead)" }
    Set-Content -Encoding utf8 (Join-Path $run "voice.txt") $voice
    # a component already running (ours: same pid and start time) is kept, so -Start is safe to repeat, e.g. at logon
    foreach ($c in @(@{ k = "ml"; n = "ML      "; go = { Start-Ml } }, @{ k = "api"; n = "API     "; go = { Start-Api $off } }, @{ k = "web"; n = "Frontend"; go = { Start-Web } })) {
        if (Alive $c.k) { Say "$($c.n) already running" Green; continue }
        if (Listening $ports[$c.k]) { Fail "Port $($ports[$c.k]) is in use by another program: Get-NetTCPConnection -LocalPort $($ports[$c.k]) | Select OwningProcess" }
        $s = & $c.go
        if ($s -lt 0) { Stop-All; Fail "$($c.n.Trim()) did not answer in time (see .run\logs\$($c.k).err.log)" }
        Say "$($c.n) up in $s s" Green
    }
    Say "Local: http://localhost:$($ports.web)   status page: http://localhost:$($ports.web)/ops" Cyan
    if ($off) { Say "OFFLINE mode (seed library, template replies): use http://localhost:3000 on the laptop." Yellow }
}

function Do-Tunnel {
    if (Api-Offline) { Say "Offline mode: no tunnel. Use http://localhost:3000 on the laptop." Yellow; return }
    if (-not (Listening $ports.web)) { Fail "Frontend is not running: -Start first" }
    $u = TunnelUrl
    if ($u -and -not (Alive "ngrok")) { Fail "An ngrok agent not started by this script is running on 4040. Stop it first." }
    if (-not $u) { $u = Start-Ngrok $Url }
    if (-not $u) {
        if ($Auto) { Say "ngrok: no tunnel yet; the watchdog keeps trying" Yellow; return }
        Fail "ngrok did not report a tunnel within 30 s (see .run\logs\ngrok.log; check 'ngrok config check')"
    }
    try { Set-Clipboard $u } catch { }
    Say "Public: $u  (copied to the clipboard)" Cyan
    & $py -c "import qrcode,sys; q=qrcode.QRCode(border=2); q.add_data(sys.argv[1]); q.print_ascii(invert=True)" $u
}

# ---- logon task and desktop shortcuts (user level: no admin) --------------------------------------------------------
$self = Join-Path $PSScriptRoot "deploy_local.ps1"
$conhost = "$env:SystemRoot\System32\conhost.exe"
$hiddenPs = "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$self`""
$desk = [Environment]::GetFolderPath("Desktop")
$links = [ordered]@{ "Start" = "-Start -Tunnel -Auto"; "Stop" = "-Stop"; "Offline (stage)" = "-Stage"; "Judges (tunnel)" = "-Stage -Tunnel" }
function Link-Name($n) { "Pashe Thakbo $([char]0x2013) $n" }

function Do-Install {
    $me = "$env:USERDOMAIN\$env:USERNAME"
    $action = New-ScheduledTaskAction -Execute $conhost -Argument "$hiddenPs -Start -Tunnel -Auto" -WorkingDirectory $root
    $trigger = New-ScheduledTaskTrigger -AtLogOn -User $me
    $trigger.Delay = "PT30S"
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
        -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
    $principal = New-ScheduledTaskPrincipal -UserId $me -LogonType Interactive -RunLevel Limited
    try {
        Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal `
            -Description "Pashe Thakbo: start the local app and its watchdog at logon (scripts\deploy_local.ps1)" -Force -ErrorAction Stop | Out-Null
    } catch {
        Say "Could not register the task as this user: $($_.Exception.Message)" Red
        Fail "It needs admin on this PC. Run this yourself in an admin PowerShell, then -Install again:`n  powershell -ExecutionPolicy Bypass -File `"$self`" -Install"
    }
    Say "task $taskName : at your logon (+30 s), hidden, restarts 3x a minute apart on failure" Green
    $ws = New-Object -ComObject WScript.Shell
    foreach ($n in $links.Keys) {
        $l = $ws.CreateShortcut((Join-Path $desk "$(Link-Name $n).lnk"))
        $l.TargetPath = $conhost; $l.Arguments = "$hiddenPs $($links[$n])"; $l.WorkingDirectory = $root
        $l.IconLocation = "$env:SystemRoot\System32\shell32.dll,$(if ($n -eq 'Stop') { 131 } else { 137 })"; $l.Save()
    }
    Set-Content -Encoding ascii (Join-Path $desk "$(Link-Name 'Status').url") "[InternetShortcut]`r`nURL=http://localhost:$($ports.web)/ops"
    Say "desktop shortcuts: Start, Stop, Status, Offline (stage), Judges (tunnel)" Green
}
function Do-Uninstall {
    if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $taskName -Confirm:$false; Say "task $taskName removed" }
    foreach ($n in @($links.Keys)) { Remove-Item (Join-Path $desk "$(Link-Name $n).lnk") -Force -ErrorAction SilentlyContinue }
    Remove-Item (Join-Path $desk "$(Link-Name 'Status').url") -Force -ErrorAction SilentlyContinue
    Say "desktop shortcuts removed" Green
}

# ---- manual, tested update (the watchdog never calls this) ---------------------------------------------------------
function Do-Update {
    Push-Location $root
    try {
        if (git status --porcelain --untracked-files=no) { Fail "Uncommitted changes in the checkout: update refused" }
        git fetch --quiet --tags origin; if ($LASTEXITCODE) { Fail "git fetch failed (no internet?): kept the current version" }
        $target = if ($Channel -eq "main") { "origin/main" } else { "demo-14dec" }
        $to = git rev-parse --verify --quiet "$target^{commit}"
        if (-not $to) { Fail "No $target on the remote: nothing to update to, kept the current version" }
        if ((git rev-parse HEAD) -eq $to) { Say "Already at $target" Green; return }
        git merge-base --is-ancestor HEAD $to
        if ($LASTEXITCODE) { Fail "$target is not a fast-forward of this checkout: update refused, kept the current version" }
        $wt = Join-Path ([IO.Path]::GetTempPath()) "pt-update-$(Get-Random)"
        git worktree add --detach --quiet $wt $to
        $ok = $false
        try {
            foreach ($d in "data\legal", "data\guides") {  # git-ignored library files the tests read
                if (Test-Path (Join-Path $root $d)) { cmd /c mklink /J "$(Join-Path $wt $d)" "$(Join-Path $root $d)" | Out-Null }
            }
            Push-Location $wt
            try {
                Say "pytest in $wt ..."; & $py -m pytest -q -p no:cacheprovider
                if ($LASTEXITCODE -eq 0) {
                    Push-Location frontend
                    try { npm ci --no-audit --no-fund; if ($LASTEXITCODE -eq 0) { npm run build; $ok = $LASTEXITCODE -eq 0 } } finally { Pop-Location }
                }
            } finally { Pop-Location }
        } finally {
            foreach ($d in "data\legal", "data\guides") { $j = Join-Path $wt $d; if (Test-Path $j) { cmd /c rmdir "$j" | Out-Null } }  # the link only
            git worktree remove --force $wt
        }
        if (-not $ok) { Toast "Pashe Thakbo" "Update failed, kept the current version"; Fail "Tests or build failed on ${target}: kept the current version" }
        Stop-All
        git merge --ff-only --quiet $to; if ($LASTEXITCODE) { Fail "fast-forward failed" }
        Push-Location $fe
        try { npm ci --no-audit --no-fund; npm run build; if ($LASTEXITCODE) { Fail "build failed after the switch: git reset to the old commit and -Setup" } } finally { Pop-Location }
        Start-Process $conhost "$hiddenPs -Start -Tunnel -Auto" -WorkingDirectory $root
        Toast "Pashe Thakbo" "Updated to $target, starting"
        Say "Updated to $target ($($to.Substring(0, 7))); starting in the background" Green
    } finally { Pop-Location }
}

function Wait-Mode($want, $tunnel) {
    $t = [Diagnostics.Stopwatch]::StartNew()
    while ($t.Elapsed.TotalSeconds -lt 30) {
        try { $st = Get-Content $statusFile -Raw | ConvertFrom-Json } catch { $st = $null }
        if ($st -and $st.mode -eq $want -and ([bool]$st.tunnelUrl -eq [bool]$tunnel)) {
            Say "$want$(if ($tunnel) { " + tunnel $($st.tunnelUrl)" }) in $([math]::Round($t.Elapsed.TotalSeconds, 1)) s" Green; return
        }
        Start-Sleep -Milliseconds 500
    }
    Say "not $want after 30 s: see http://localhost:3000/ops" Yellow
}

# dot-sourced by watchdog.ps1 for the functions above: stop here
if ($MyInvocation.InvocationName -eq '.') { return }

if (-not ($Setup -or $Start -or $Tunnel -or $Stop -or $Status -or $Check -or $Auto -or $Install -or $Uninstall -or $Update -or $Stage -or $Mode)) { Get-Help $PSCommandPath; exit 0 }
if ($Stop) { Stop-All; Toast "Pashe Thakbo" "Stopped" }
if ($Uninstall) { Do-Uninstall }
if ($Setup) { Do-Setup }
if ($Install) { Do-Install }
if ($Update) { Do-Update; exit 0 }
if ($Stage) {
    # the talk: offline pinned, laptop only; the judges: auto (online while the internet works) + the tunnel
    Write-Pin $(if ($Tunnel) { "auto" } else { "offline" }) $Tunnel $Url
    if (Watchdog-Running) { Wait-Mode $(if ($Tunnel) { "online" } else { "offline" }) $Tunnel; exit 0 }
    $Start = $true; $Auto = $true
} elseif ($Start) {
    Write-Pin $(if ($Offline) { "offline" } elseif ($Mode) { $Mode } else { "auto" }) $Tunnel $Url
} elseif ($Mode -or $Tunnel) {
    $p = Read-Pin
    Write-Pin $(if ($Mode) { $Mode } else { $p.mode }) ($Tunnel -or $p.tunnel) $(if ($Url) { $Url } else { $p.url })
    if ($Mode) { Say "pinned: $Mode$(if (-not (Watchdog-Running)) { ' (applies at the next -Start -Auto)' })" Green }
}
if ($Start) { Do-Start }
if ($Tunnel -and -not (Watchdog-Running)) { Do-Tunnel }
if ($Auto) { & (Join-Path $PSScriptRoot "watchdog.ps1"); exit $LASTEXITCODE }
if ($Status -and -not $Check) { Show-Status }
if ($Check) { Run-Check }

