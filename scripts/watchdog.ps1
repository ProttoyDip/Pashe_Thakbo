<#
Keeps the local Pashe Thakbo running (docs/LOCAL_DEPLOY.md). Started by deploy_local.ps1 -Auto; one instance only
(.run/watchdog.lock). It never calls -Update.
  every 15 s  ML, API, frontend and (when wanted) ngrok; a component down 2 checks in a row is restarted on its own,
              back-off 15/30/60/120/240/300 s; 5 restarts in 10 minutes -> it gives up on that one and shows a toast
  every 30 s  the internet (HTTPS HEAD, 3 s): 2 failures -> offline (ngrok stopped, API restarted with no keys);
              3 successes -> online again (API with .env, ngrok back on the same free dev domain)
  every 1 s   .run/pin.json (deploy_local.ps1 -Mode / -Stage) and .run/stop.flag (-Stop); writes .run/status.json
Logs are status lines only (.run/logs/watchdog.log, 5 x 1 MB): never a request, a body, a transcript or a query string.
#>
. (Join-Path $PSScriptRoot "deploy_local.ps1")
$ErrorActionPreference = "Stop"
$wdLog = Join-Path $logs "watchdog.log"
function Log($msg) {
    if ((Test-Path $wdLog) -and (Get-Item $wdLog).Length -gt 1MB) { Rotate $wdLog }
    Add-Content -Encoding utf8 $wdLog "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg"
}

try { $lock = [IO.File]::Open($lockFile, "OpenOrCreate", "ReadWrite", "None") } catch { Log "another watchdog is running: exit"; exit 0 }
Remove-Item $stopFlag -Force -ErrorAction SilentlyContinue
Save "watchdog" (Get-Process -Id $PID)
$order = "ml", "api", "web", "ngrok"
$comp = @{}
foreach ($k in $order) { $comp[$k] = @{ state = "?"; since = $null; fails = 0; backoff = 0; next = [datetime]::MinValue; tries = @(); last = $null; gaveUp = $false } }
$wd = @{ started = Get-Date; mode = $(if (Api-Offline) { "offline" } else { "online" }); net = $null; netFails = 0; netOks = 0
         url = $null; qrFor = $null; health = $null; switch = $null }
$wd.net = $wd.mode -eq "online"  # the starting mode came from one check (deploy_local.ps1 -Start); changes need 2 or 3
Set-ApiEnv ($wd.mode -eq "offline")
Log "watchdog started (pid $PID, mode $($wd.mode))"

function Probe($k) {
    switch ($k) {
        "ml" { try { Invoke-WebRequest "http://127.0.0.1:$($ports.ml)/health" -UseBasicParsing -TimeoutSec 5 | Out-Null; $true } catch { $false } }
        "api" { $h = Health; if ($h) { $script:wd.health = $h }; [bool]$h }
        "web" { try { Invoke-WebRequest "http://127.0.0.1:$($ports.web)/" -UseBasicParsing -TimeoutSec 10 | Out-Null; $true } catch { $false } }
        "ngrok" { $u = TunnelUrl; if ($u) { $script:wd.url = $u }; [bool]$u }
    }
}
function Restart($k) {
    Stop-One $k
    $t = [Diagnostics.Stopwatch]::StartNew()
    $ok = switch ($k) {
        "ml" { (Start-Ml) -ge 0 }
        "api" { (Start-Api ($wd.mode -eq "offline")) -ge 0 }
        "web" { (Start-Web) -ge 0 }
        "ngrok" { [bool](Start-Ngrok (Read-Pin).url) }
    }
    Log "restart $k : $(if ($ok) { 'up' } else { 'FAILED' }) after $([math]::Round($t.Elapsed.TotalSeconds, 1)) s"
    return $ok
}
function Tunnel-Wanted { [bool](Read-Pin).tunnel -and $wd.mode -eq "online" }

function Check-Components {
    foreach ($k in $order) {  # dependency order: classifier, API, frontend, tunnel
        $c = $comp[$k]
        if ($k -eq "ngrok" -and -not (Tunnel-Wanted)) { $c.state = "off"; $c.fails = 0; $wd.url = $null; continue }
        if (Probe $k) {
            if ($c.state -ne "up") { Log "$k up"; $c.since = Get-Date }
            $c.state = "up"; $c.fails = 0; $c.backoff = 0; $c.gaveUp = $false
            continue
        }
        $c.fails++
        if ($c.gaveUp) { $c.state = "gave up"; continue }
        $c.state = "down"
        if ($c.fails -eq 1) { Log "$k down (1st check)" }
        if ($c.fails -lt 2 -or (Get-Date) -lt $c.next) { continue }
        $c.tries = @($c.tries | Where-Object { $_ -gt (Get-Date).AddMinutes(-10) })
        if ($c.tries.Count -ge 5) {
            $c.gaveUp = $true; $c.state = "gave up"
            Log "$k : 5 restarts in 10 minutes, no more retries"
            Toast "Pashe Thakbo: $k keeps failing" "Stopped restarting $k after 5 tries in 10 minutes. Use Stop, then Start."
            continue
        }
        $c.tries += Get-Date; $c.last = Get-Date
        $ok = Restart $k
        $delay = [math]::Min(15 * [math]::Pow(2, $c.backoff), 300); $c.backoff++
        $c.next = (Get-Date).AddSeconds($delay)
        if ($ok) { $c.state = "up"; $c.since = Get-Date; $c.fails = 0 } else { Log "$k : next try in $delay s" }
    }
}

function Check-Internet {
    if (Net-Up) { $wd.netOks++; $wd.netFails = 0 } else { $wd.netFails++; $wd.netOks = 0 }
    if ($wd.net -and $wd.netFails -ge 2) { $wd.net = $false; Log "internet: down (2 checks)" }
    if (-not $wd.net -and $wd.netOks -ge 3) { $wd.net = $true; Log "internet: up (3 checks)" }
}

function Switch-Mode($to) {
    Log "switch: $($wd.mode) -> $to"
    $t = [Diagnostics.Stopwatch]::StartNew()
    if ($to -eq "offline") { Stop-One "ngrok"; $wd.url = $null; Remove-Item $urlFile -ErrorAction SilentlyContinue }
    $down = [Diagnostics.Stopwatch]::StartNew()  # API downtime: from stopping the old process to the new one's health answer
    Stop-One "api"
    $wd.mode = $to
    $ok = (Start-Api ($to -eq "offline")) -ge 0
    $gap = [math]::Round($down.Elapsed.TotalSeconds, 1)
    $comp.api.fails = 0; $comp.api.last = Get-Date; $wd.health = Health  # /ops shows the new library and reply mode at once
    if ($to -eq "online" -and (Read-Pin).tunnel) { $wd.url = Start-Ngrok (Read-Pin).url; $comp.ngrok.fails = 0 }
    $wd.switch = @{ to = $to; at = (Get-Date).ToString("o"); apiDowntimeSec = $gap; totalSec = [math]::Round($t.Elapsed.TotalSeconds, 1) }
    Log "switch done: $to, API $(if ($ok) { 'up' } else { 'NOT up' }), API downtime $gap s, total $($wd.switch.totalSec) s"
    if ($to -eq "offline") { Toast "Pashe Thakbo" "Offline mode: use http://localhost:3000" }
    elseif ($wd.url) { Toast "Pashe Thakbo" "Online: $($wd.url)" }
    else { Toast "Pashe Thakbo" "Online (laptop only: http://localhost:3000)" }
}

function Iso($d) { if ($d) { return $d.ToString("o") } return $null }
function Write-Status {
    if ($wd.url -and $wd.url -ne $wd.qrFor) {  # QR made here, locally, once per tunnel URL
        & $py -c "import qrcode, qrcode.image.svg, sys; qrcode.make(sys.argv[1], image_factory=qrcode.image.svg.SvgPathImage, border=2).save(sys.argv[2])" $wd.url (Join-Path $run "qr.svg") 2>$null
        $wd.qrFor = $wd.url
    }
    $cs = [ordered]@{}
    foreach ($k in $order) {
        $c = $comp[$k]
        $cs[$k] = [ordered]@{ state = $c.state; since = (Iso $c.since); lastRestart = (Iso $c.last)
                              restarts10m = @($c.tries | Where-Object { $_ -gt (Get-Date).AddMinutes(-10) }).Count }
    }
    $p = Read-Pin
    $s = [ordered]@{
        updated = (Get-Date).ToString("o"); watchdogStarted = $wd.started.ToString("o"); mode = $wd.mode; pin = $p.mode
        internet = $(if ($wd.net) { "up" } else { "down" }); tunnelWanted = [bool]$p.tunnel; tunnelUrl = $wd.url
        libraryOrigin = $(if ($wd.health) { $wd.health.libraryOrigin } else { $null }); llmMode = $(if ($wd.health) { $wd.health.llmMode } else { $null })
        lastSwitch = $wd.switch; components = $cs
    }
    $tmp = "$statusFile.tmp"
    $s | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 $tmp
    Move-Item $tmp $statusFile -Force
}

$nextComp = Get-Date; $nextNet = (Get-Date).AddSeconds(30); $code = 0
try {
    while (-not (Test-Path $stopFlag)) {
        try {
            if ((Get-Date) -ge $nextNet) { $nextNet = (Get-Date).AddSeconds(30); Check-Internet }
            $pin = (Read-Pin).mode
            $want = if ($pin -eq "offline" -or $pin -eq "online") { $pin } elseif ($wd.net) { "online" } else { "offline" }
            if ($want -ne $wd.mode) { Switch-Mode $want; Write-Status }
            if (-not (Tunnel-Wanted) -and (Alive "ngrok")) { Stop-One "ngrok"; $wd.url = $null; Log "ngrok stopped (not wanted)" }
            if ((Tunnel-Wanted) -and $comp.ngrok.state -eq "off") { $comp.ngrok.state = "?"; $comp.ngrok.fails = 1; $nextComp = Get-Date }  # just asked for: start at once
            if ((Get-Date) -ge $nextComp) { $nextComp = (Get-Date).AddSeconds(15); Check-Components }
            Write-Status
        } catch { Log "tick error: $($_.Exception.Message)" }
        Start-Sleep 1
    }
    Log "stop requested: exit"
} catch { Log "watchdog crashed: $($_.Exception.Message)"; $code = 1 }
finally { Remove-Item $stopFlag -Force -ErrorAction SilentlyContinue; $lock.Close() }
exit $code
