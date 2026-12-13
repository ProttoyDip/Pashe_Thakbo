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

# docker ps -a -> $global:all, docker ps -> $global:running; a call whose joined args equal an entry of $global:failOn
# fails with exit code 1 and a daemon error, as the real CLI does
MOCKS = r"""
function Start-Sleep { }
function docker {
    $line = $args -join ' '
    [Console]::Out.WriteLine("CALL $line")  # straight to stdout: still seen when Fail exits the process
    $global:LASTEXITCODE = 0
    if ($args[0] -eq 'ps') { if ($args -contains '-a') { return $global:all } else { return $global:running } }
    if ($global:failOn -contains $line) { $global:LASTEXITCODE = 1; return "Error response from daemon: denied ($($args[-1]))" }
}
"""


def ps_quote(s: object) -> str:
    """For a PowerShell single-quoted string: a ' inside is written ''."""
    return str(s).replace("'", "''")


def run_ps(body: str) -> subprocess.CompletedProcess:
    code = f". '{ps_quote(SCRIPT)}'\n{MOCKS}\n{body}"
    return subprocess.run([PS, "-NoProfile", "-NonInteractive", "-Command", code], capture_output=True, text=True,
                          encoding="utf-8", timeout=60)


def ps_list(items: list[str]) -> str:
    return ", ".join(f"'{ps_quote(i)}'" for i in items)


def docker_case(alive: bool, listening: bool, all_: list[str], running: list[str], fail_on: list[str] = ()):
    r = run_ps(f"""
$global:all = @({ps_list(all_)}); $global:running = @({ps_list(running)}); $global:failOn = @({ps_list(list(fail_on))})
function Alive($n) {{ ${str(alive).lower()} }}
function Listening($p) {{ ${str(listening).lower()} }}
Stop-OldDocker
""")
    return r, [line[5:].strip() for line in r.stdout.splitlines() if line.startswith("CALL ")]


def test_ps_quote_doubles_apostrophes():
    assert ps_quote(r"C:\Users\O'Brien\repo") == r"C:\Users\O''Brien\repo"
    r = subprocess.run([PS, "-NoProfile", "-NonInteractive", "-Command", f"Write-Output '{ps_quote(chr(39).join(['O', 'Brien']))}'"],
                       capture_output=True, text=True, encoding="utf-8", timeout=30)
    assert r.stdout.strip() == "O'Brien"


def test_nothing_there_touches_nothing():
    r, calls = docker_case(alive=False, listening=False, all_=[], running=[])
    assert r.returncode == 0, r.stderr
    assert not any(c.startswith(("update", "stop")) for c in calls)


def test_our_own_api_up_touches_nothing():
    r, calls = docker_case(alive=True, listening=True, all_=["pashe_thakbo-api-1"], running=["pashe_thakbo-api-1"])
    assert r.returncode == 0, r.stderr
    assert calls == []  # not even docker ps


def test_stopped_containers_and_free_port_get_restart_no_but_no_stop():
    r, calls = docker_case(alive=False, listening=False, all_=["pashe_thakbo-api-1", "pashe_thakbo-ml-1"], running=[])
    assert r.returncode == 0, r.stderr
    assert "update --restart=no pashe_thakbo-api-1" in calls and "update --restart=no pashe_thakbo-ml-1" in calls
    assert not any(c.startswith("stop") for c in calls) and "stopped Docker" not in r.stdout


def test_running_old_container_is_stopped_with_restart_no():
    r, calls = docker_case(alive=False, listening=True, all_=["pashe_thakbo-api-1"], running=["pashe_thakbo-api-1"])
    assert r.returncode == 0, r.stderr
    assert calls.index("update --restart=no pashe_thakbo-api-1") < calls.index("stop pashe_thakbo-api-1")
    assert "stopped Docker (restart=no): pashe_thakbo-api-1" in r.stdout


def test_one_failure_does_not_stop_the_others_and_is_listed_alone():
    both = ["pashe_thakbo-api-1", "pashe_thakbo-ml-1"]
    r, calls = docker_case(alive=False, listening=True, all_=both, running=both, fail_on=["stop pashe_thakbo-ml-1"])
    assert r.returncode == 1
    assert "stop pashe_thakbo-api-1" in calls and "stop pashe_thakbo-ml-1" in calls  # both attempted
    assert "could not stop container pashe_thakbo-ml-1: Error response from daemon: denied (pashe_thakbo-ml-1)" in r.stdout
    assert "could not stop container pashe_thakbo-api-1" not in r.stdout
    assert "stopped Docker (restart=no): pashe_thakbo-api-1" in r.stdout
    assert "stop them in Docker Desktop, then run -Start again" in r.stdout


def test_env_cannot_override_git_commit(tmp_path):
    (tmp_path / ".env").write_text("GIT_COMMIT=deadbeef\nSOME_SETTING=1\n", encoding="utf-8")
    r = run_ps(f"""
$root = '{ps_quote(tmp_path)}'
function git {{ 'cafe1234' }}
Set-ApiEnv $false
"COMMIT=$env:GIT_COMMIT SETTING=$env:SOME_SETTING"
""")
    assert r.returncode == 0, r.stderr
    assert "COMMIT=cafe1234 SETTING=1" in r.stdout
