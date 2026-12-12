<#
Pashe Thakbo on this laptop, public over HTTPS with ngrok (docs/LOCAL_DEPLOY.md). No prompts; run from anywhere:
  powershell -ExecutionPolicy Bypass -File scripts\deploy_local.ps1 -Setup            # once, ONLINE
  ... -Start [-Tunnel]     classifier 127.0.0.1:8000 -> API 127.0.0.1:8081 -> Next.js 127.0.0.1:3000 [-> ngrok]
  ... -Start -Offline      same, API forced offline (seed library, template replies); no tunnel
  ... -Status | -Check | -Stop
  ... -Tunnel -Url https://<name>.ngrok.app   a chosen tunnel name (paid ngrok plan); default: the account's free dev domain
Only port 3000 is tunnelled; the browser calls same-origin /api/* and Next.js forwards it to the API.
The API runs from .venv (not Docker): it then sees the Next.js proxy as 127.0.0.1, which is what lets it rate-limit
per phone, and it never listens on the LAN. A running pashe_thakbo Docker stack is stopped first (8081 clash).
Nothing here prints .env values or the ngrok token. Process ids and the tunnel URL go to .run/ (git-ignored).
#>
param([switch]$Setup, [switch]$Start, [switch]$Tunnel, [switch]$Offline, [switch]$Stop, [switch]$Status, [switch]$Check,
      [string]$Url = "")  # -Url https://pashe-thakbo-prototype.ngrok.app: a chosen name (paid ngrok plans only, ERR_NGROK_313)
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
New-Item -ItemType Directory -Force $run | Out-Null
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
    $h[$name] = @{ id = $p.Id; started = $p.StartTime.ToString("o") }
    $h | ConvertTo-Json | Set-Content -Encoding utf8 $pidFile
}
function Launch($name, $exe, $argList, $dir) {
    # cmd does the log redirection: Start-Process -Redirect* would hand our own stdout to the servers, and anything
    # capturing this script's output (a pipe, a scheduled task) would then wait until they exit
    $log = Join-Path $run "$name.log"; $err = Join-Path $run "$name.err.log"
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

function Stop-All {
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
    [pscustomobject]@{
        ML       = if (Listening $ports.ml) { "up" } else { "down" }
        API      = if ($h) { "up ($($h.status))" } else { "down" }
        Frontend = if (Listening $ports.web) { "up" } else { "down" }
        ngrok    = if ($url) { "up" } else { "down" }
        library  = if ($h) { $h.libraryOrigin } else { "-" }
        llmMode  = if ($h) { $h.llmMode } else { "-" }
        voice    = $voice
        tunnel   = if ($url) { $url } else { "-" }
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
    Say "Setup done. Next: deploy_local.ps1 -Start -Tunnel, then -Check" Green
}

function Do-Start {
    if (Saved) { Fail "Already started (.run\pids.json). Run -Stop first." }
    # the pashe_thakbo Docker stack holds 8081 (and loads a second classifier): stop it, ours replaces it
    if ((Listening $ports.api) -and (Get-Command docker -ErrorAction SilentlyContinue)) {
        $names = & docker ps --format "{{.Names}}" 2>$null | Where-Object { $_ -like "pashe_thakbo-*" }
        if ($names) { & docker stop @names | Out-Null; Say "stopped Docker: $($names -join ', ')" Yellow; Start-Sleep 2 }
    }
    foreach ($k in "ml", "api", "web") { if (Listening $ports[$k]) { Fail "Port $($ports[$k]) is in use by another program: Get-NetTCPConnection -LocalPort $($ports[$k]) | Select OwningProcess" } }
    if (-not (Test-Path (Join-Path $fe ".next\BUILD_ID"))) { Fail "No frontend build: run -Setup (online) first" }
    if (-not (Test-Path $modelDir)) { Fail "Classifier weights not found at $modelDir" }

    # environment for the child processes; .env is read here and never printed
    $env:MODEL_DIR = $modelDir; $env:TORCH_THREADS = "2"; $env:HF_HUB_OFFLINE = "1"; $env:TRANSFORMERS_OFFLINE = "1"
    $env:WHISPER_DIR = $whisperDir; $env:MOCK = "0"; $env:ML_URL = "http://127.0.0.1:$($ports.ml)"
    $env:FRONTEND_ORIGINS = "http://localhost:3000"; $env:API_ORIGIN = "http://127.0.0.1:$($ports.api)"
    Remove-Item Env:TRUST_PROXY -ErrorAction SilentlyContinue  # local deploy: the loopback-proxy rule in api/limits.py
    if ($Offline) {
        foreach ($k in "SUPABASE_URL", "SUPABASE_ANON_KEY", "LLM_API_KEY", "NVIDIA_API_KEY", "XPL_API_KEY", "XPL_MODEL") { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
        $env:LLM_DISABLED = "1"; $env:COUNTS = "0"
    } elseif (Test-Path (Join-Path $root ".env")) {
        foreach ($line in Get-Content (Join-Path $root ".env")) {
            if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$' -and $Matches[1] -ne "TRUST_PROXY") { Set-Item "Env:$($Matches[1])" $Matches[2].Trim().Trim('"').Trim("'") }
        }
    }
    & $py -c "import faster_whisper" 2>$null
    $voice = if ($LASTEXITCODE -eq 0 -and (Test-Path $whisperDir)) { "local Whisper" } else { "off (type instead)" }
    Set-Content -Encoding utf8 (Join-Path $run "voice.txt") $voice

    Launch "ml" $py "-m uvicorn ml.app:app --host 127.0.0.1 --port $($ports.ml)" $root | Out-Null
    $s = Wait-Url "http://127.0.0.1:$($ports.ml)/health" 180
    if ($s -lt 0) { Stop-All; Fail "Classifier did not answer within 180 s (see .run\ml.err.log)" }
    Say "ML       up in $s s" Green
    Launch "api" $py "-m uvicorn api.main:app --host 127.0.0.1 --port $($ports.api) --workers 1" $root | Out-Null
    $s = Wait-Url "http://127.0.0.1:$($ports.api)/api/health" 60
    if ($s -lt 0) { Stop-All; Fail "API did not answer within 60 s (see .run\api.err.log)" }
    Say "API      up in $s s" Green
    Launch "web" "node" "node_modules/next/dist/bin/next start -H 127.0.0.1 -p $($ports.web)" $fe | Out-Null
    $s = Wait-Url "http://127.0.0.1:$($ports.web)/" 60
    if ($s -lt 0) { Stop-All; Fail "Frontend did not answer within 60 s (see .run\web.err.log)" }
    Say "Frontend up in $s s" Green
    Say "Local: http://localhost:$($ports.web)" Cyan
    if ($Offline) { Say "OFFLINE mode: no tunnel. Use http://localhost:3000 on the laptop." Yellow }
}

function Do-Tunnel {
    if ($Offline) { Say "Offline: the tunnel can't run. Use http://localhost:3000 on the laptop." Yellow; return }
    if (-not (Listening $ports.web)) { Fail "Frontend is not running: -Start first" }
    if (TunnelUrl) { Fail "An ngrok agent is already running on 4040 (not started by this script?). Stop it first." }
    # the account's free dev domain is used automatically; only port 3000 goes out
    $urlArg = if ($Url) { " --url $Url" } else { "" }
    Launch "ngrok" "ngrok" "http http://127.0.0.1:$($ports.web)$urlArg --log false" $root | Out-Null
    $url = $null
    for ($i = 0; $i -lt 30 -and -not $url; $i++) { Start-Sleep 1; $url = TunnelUrl }
    if (-not $url) { Fail "ngrok did not report a tunnel within 30 s (see .run\ngrok.err.log; check 'ngrok config check')" }
    Set-Content -Encoding utf8 $urlFile $url
    Set-Clipboard $url
    Say "Public: $url  (copied to the clipboard)" Cyan
    & $py -c "import qrcode,sys; q=qrcode.QRCode(border=2); q.add_data(sys.argv[1]); q.print_ascii(invert=True)" $url
}

if (-not ($Setup -or $Start -or $Tunnel -or $Stop -or $Status -or $Check)) { Get-Help $PSCommandPath; exit 0 }
if ($Stop) { Stop-All }
if ($Setup) { Do-Setup }
if ($Start) { Do-Start }
if ($Tunnel) { Do-Tunnel }
if ($Status -and -not $Check) { Show-Status }
if ($Check) { Run-Check }
