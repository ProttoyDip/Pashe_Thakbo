"""Unit checks of scripts/deploy_local.ps1 functions, with docker, git and the port/pid probes mocked.

The script is dot-sourced (it returns before running anything, as watchdog.ps1 uses it); PowerShell functions named
docker / git / Alive / Listening shadow the real ones, so nothing touches Docker, the ports or .env.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[1] / "deploy_local.ps1"
PS = shutil.which("powershell") or shutil.which("pwsh")
pytestmark = pytest.mark.skipif(PS is None, reason="needs PowerShell")

MOCKS = r"""
$global:calls = @()
function Start-Sleep { }
function docker {
    $global:calls += ($args -join ' ')
    $global:LASTEXITCODE = 0
    if ($args[0] -eq 'ps') { return $global:containers }
    if ($args[0] -eq $global:failOn) { $global:LASTEXITCODE = 1; return 'Error response from daemon: permission denied' }
}
"""


def run_ps(body: str) -> subprocess.CompletedProcess:
    code = f". '{SCRIPT}'\n{MOCKS}\n{body}"
    return subprocess.run([PS, "-NoProfile", "-NonInteractive", "-Command", code], capture_output=True, text=True,
                          encoding="utf-8", timeout=60)


def docker_case(alive: bool, listening: bool, containers: list[str], fail_on: str = "") -> subprocess.CompletedProcess:
    names = ", ".join(f"'{c}'" for c in containers) or ""
    return run_ps(f"""
$global:containers = @({names}); $global:failOn = '{fail_on}'
function Alive($n) {{ ${str(alive).lower()} }}
function Listening($p) {{ ${str(listening).lower()} }}
Stop-OldDocker
"CALLS=" + ($global:calls -join ' | ')
""")


def test_nothing_running_and_8081_free_touches_nothing():
    r = docker_case(alive=False, listening=False, containers=[])
    assert r.returncode == 0, r.stderr
    assert "update" not in r.stdout and "stop" not in r.stdout.split("CALLS=")[1]


def test_our_own_api_up_touches_nothing():
    r = docker_case(alive=True, listening=True, containers=["pashe_thakbo-api-1"])
    assert r.returncode == 0, r.stderr
    assert r.stdout.strip().endswith("CALLS=")  # not even docker ps


def test_running_old_container_is_stopped_with_restart_no():
    r = docker_case(alive=False, listening=True, containers=["pashe_thakbo-api-1"])
    assert r.returncode == 0, r.stderr
    calls = r.stdout.split("CALLS=")[1]
    assert "update --restart=no pashe_thakbo-api-1" in calls and "stop pashe_thakbo-api-1" in calls
    assert "stopped Docker (restart=no): pashe_thakbo-api-1" in r.stdout


def test_docker_failure_is_loud_and_exits_nonzero():
    r = docker_case(alive=False, listening=True, containers=["pashe_thakbo-api-1"], fail_on="stop")
    assert r.returncode == 1
    assert "could not stop container pashe_thakbo-api-1: Error response from daemon: permission denied" in r.stdout
    assert "stop it in Docker Desktop, then run -Start again" in r.stdout
    assert "stopped Docker" not in r.stdout


def test_env_cannot_override_git_commit(tmp_path):
    (tmp_path / ".env").write_text("GIT_COMMIT=deadbeef\nSOME_SETTING=1\n", encoding="utf-8")
    r = run_ps(f"""
$root = '{tmp_path}'
function git {{ 'cafe1234' }}
Set-ApiEnv $false
"COMMIT=$env:GIT_COMMIT SETTING=$env:SOME_SETTING"
""")
    assert r.returncode == 0, r.stderr
    assert "COMMIT=cafe1234 SETTING=1" in r.stdout
