<#
Pashe Thakbo local demo that works with Wi-Fi OFF. Run from anywhere:
  powershell -ExecutionPolicy Bypass -File scripts\demo_local.ps1            # MOCK=1 API + frontend
  powershell -ExecutionPolicy Bypass -File scripts\demo_local.ps1 -Model     # real classifier (C:/pt_models/V2B_s42) + Whisper (C:/pt_models/whisper)
  ... -Check      run the 4 demo journeys against the running API, then exit
  ... -NoFrontend API only

Before going offline (once, with internet): .venv with api/requirements.txt (+ requirements-voice.txt for -Model),
`cd frontend; npm ci; npm run build` (fonts are bundled at build time), and the Whisper weights in C:/pt_models/whisper.
Offline: no Supabase (seed library), no LLM (templates), no counters. Nothing typed or spoken is stored; the API logs paths only.
#>
param([switch]$Model, [switch]$Check, [switch]$NoFrontend)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$py = Join-Path $root ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) { throw "No .venv: python -m venv .venv; .venv\Scripts\pip install -r api\requirements.txt (with internet)" }

# Offline environment for every child process: no keys, no outbound calls.
foreach ($k in "SUPABASE_URL", "SUPABASE_ANON_KEY", "LLM_API_KEY", "NVIDIA_API_KEY", "XPL_API_KEY", "XPL_MODEL") { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
$env:COUNTS = "0"; $env:LLM_DISABLED = "1"; $env:HF_HUB_OFFLINE = "1"; $env:TRANSFORMERS_OFFLINE = "1"
$env:FRONTEND_ORIGINS = "http://localhost:3000"; $env:ML_URL = "http://127.0.0.1:8000"
if (-not $env:WHISPER_DIR) { $env:WHISPER_DIR = "C:/pt_models/whisper" }
$env:MOCK = if ($Model) { "0" } else { "1" }
$env:PYTHONIOENCODING = "utf-8"

$procs = @()
function Wait-Url($url, $secs) {
    for ($i = 0; $i -lt $secs; $i++) {
        try { Invoke-RestMethod $url -TimeoutSec 2 | Out-Null; return $true } catch { Start-Sleep 1 }
    }
    return $false
}

try {
    if ($Model) {
        $md = if ($env:PT_EXPORT) { $env:PT_EXPORT } else { "C:/pt_models/V2B_s42" }
        if (-not (Test-Path $md)) { throw "Classifier not found at $md (set PT_EXPORT)" }
        if (-not (Test-Path $env:WHISPER_DIR)) { throw "Whisper weights not found at $env:WHISPER_DIR" }
        $env:MODEL_DIR = $md; $env:TORCH_THREADS = "2"
        $procs += Start-Process $py "-m uvicorn ml.app:app --host 127.0.0.1 --port 8000" -WorkingDirectory $root -PassThru -WindowStyle Minimized
        if (-not (Wait-Url "http://127.0.0.1:8000/health" 120)) { throw "ml service did not start" }
    }
    $procs += Start-Process $py "-m uvicorn api.main:app --host 127.0.0.1 --port 8081 --workers 1" -WorkingDirectory $root -PassThru -WindowStyle Minimized
    if (-not (Wait-Url "http://127.0.0.1:8081/api/health" 60)) { throw "API did not start on :8081" }
    Write-Host "API  http://127.0.0.1:8081  (MOCK=$env:MOCK)" -ForegroundColor Green

    if ($Check) {
        $env:API_URL = "http://127.0.0.1:8081"
        & $py -m pytest -q (Join-Path $root "api\tests\test_e2e_demo.py") -p no:cacheprovider
        if ($LASTEXITCODE -ne 0) { throw "demo journeys failed" }
        return
    }
    if (-not $NoFrontend) {
        $fe = Join-Path $root "frontend"
        if (-not (Test-Path (Join-Path $fe ".next\BUILD_ID"))) { throw "No frontend build: cd frontend; npm run build (with internet, once)" }
        $procs += Start-Process "npm.cmd" "start" -WorkingDirectory $fe -PassThru -WindowStyle Minimized
        if (-not (Wait-Url "http://localhost:3000" 90)) { throw "frontend did not start on :3000" }
        Write-Host "App  http://localhost:3000" -ForegroundColor Green
    }
    Read-Host "Demo running. Press Enter to stop"
}
finally {
    foreach ($p in $procs) { if (-not $p.HasExited) { & taskkill /PID $p.Id /T /F | Out-Null } }
}
