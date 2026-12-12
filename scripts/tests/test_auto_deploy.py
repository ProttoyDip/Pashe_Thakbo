"""Live checks of the automated local deploy (scripts/deploy_local.ps1 -Start -Tunnel -Auto + scripts/watchdog.ps1).

Opt-in, against the running stack on this laptop:
    PT_DEPLOY_TESTS=1 .venv/Scripts/python -m pytest scripts/tests -v -s
Order matters (file order): /ops, logs, restart after a kill, internet drop and back. Each prints its measured times.
"""

import json
import os
import subprocess
import threading
import time
import uuid
from pathlib import Path

import httpx
import pytest

pytestmark = pytest.mark.skipif(os.environ.get("PT_DEPLOY_TESTS") != "1", reason="live deploy test: set PT_DEPLOY_TESTS=1")

ROOT = Path(__file__).resolve().parents[2]
RUN = ROOT / ".run"
WEB = "http://127.0.0.1:3000"
SKIP = {"ngrok-skip-browser-warning": "1"}
CRISIS = {"ageBand": "adult", "text": "ami ar baachte chai na, nijeke sesh kore dibo"}


def status() -> dict:
    try:
        return json.loads((RUN / "status.json").read_text(encoding="utf-8-sig"))
    except (OSError, ValueError):
        return {}


def wait_for(cond, secs: float, step: float = 0.5):
    t = time.monotonic()
    while time.monotonic() - t < secs:
        if cond():
            return round(time.monotonic() - t, 1)
        time.sleep(step)
    return None


def api_up() -> bool:
    try:
        return httpx.get(f"{WEB}/api/health", timeout=3).status_code == 200
    except httpx.HTTPError:
        return False


class Prober(threading.Thread):
    """Every 0.25 s: the frontend page and a crisis reply through the frontend. Records the longest run of failures."""

    def __init__(self):
        super().__init__(daemon=True)
        self.stop, self.web_fail, self.api_gap, self.n = False, 0, 0.0, 0

    def run(self):
        first_fail = None
        with httpx.Client(timeout=3) as c:
            while not self.stop:
                self.n += 1
                try:
                    if c.get(f"{WEB}/").status_code != 200:
                        self.web_fail += 1
                except httpx.HTTPError:
                    self.web_fail += 1
                try:
                    ok = c.post(f"{WEB}/api/story", json=CRISIS).json().get("danger", {}).get("services", [{}])[0].get("phone") == "999"
                except (httpx.HTTPError, ValueError, AttributeError, IndexError):
                    ok = False
                now = time.monotonic()
                if ok and first_fail is not None:
                    self.api_gap, first_fail = max(self.api_gap, now - first_fail), None
                elif not ok and first_fail is None:
                    first_fail = now
                time.sleep(0.25)


def tunnel() -> str | None:
    return status().get("tunnelUrl")


def test_ops_is_local_only():
    assert httpx.get(f"{WEB}/ops").status_code == 200
    r = httpx.get(f"{WEB}/ops/status")
    assert r.status_code == 200 and r.json()["status"]["mode"] in ("online", "offline")
    assert httpx.get(f"{WEB}/ops", headers={"X-Forwarded-For": "8.8.4.4"}).status_code == 404
    url = tunnel()
    assert url, "no tunnel: start with -Start -Tunnel -Auto"
    for p in ("/ops", "/ops/status"):
        assert httpx.get(f"{url}{p}", headers=SKIP, timeout=15).status_code == 404
    assert httpx.get(f"{url}/", headers=SKIP, timeout=15).status_code == 200  # the app itself is still public


def test_logs_hold_no_user_text():
    marker = f"PTMARK{uuid.uuid4().hex[:12]}"
    for base in (WEB, tunnel()):
        sid = httpx.post(f"{base}/api/session", json={}, headers=SKIP, timeout=15).json()["sessionId"]
        httpx.post(f"{base}/api/story", json={"sessionId": sid, "ageBand": "adult", "text": f"keu amar chobi edit korse {marker}"}, headers=SKIP, timeout=30)
        httpx.post(f"{base}/api/chat", json={"sessionId": sid, "age": "adult", "message": f"ki korbo {marker}"}, headers=SKIP, timeout=60)
        httpx.get(f"{base}/api/legal/entries", params={"q": marker}, headers=SKIP, timeout=15)
        httpx.get(f"{base}/ops?{marker}=1", headers=SKIP, timeout=15)
    time.sleep(2)
    files = [p for p in RUN.rglob("*") if p.is_file() and p.name != "watchdog.lock"]  # the lock: empty, held open
    hits = [str(p) for p in files if marker.encode() in p.read_bytes()]
    print(f"\nfiles searched under .run: {len(files)}, marker hits: {len(hits)}")
    assert hits == []


def test_killed_api_is_restarted_within_45_s():
    pid = subprocess.run(
        ["powershell", "-NoProfile", "-Command", "(Get-NetTCPConnection -LocalPort 8081 -State Listen).OwningProcess"],
        capture_output=True, text=True, check=True,
    ).stdout.split()[0]
    p = Prober()
    p.start()
    subprocess.run(["taskkill", "/PID", pid, "/F"], capture_output=True, check=True)
    t0 = time.monotonic()
    time.sleep(2)
    back = wait_for(api_up, 60)
    secs = round(time.monotonic() - t0, 1)
    p.stop = True
    p.join()
    print(f"\nAPI killed (pid {pid}): back after {secs if back is not None else 'NEVER'} s; frontend failures {p.web_fail}/{p.n}")
    assert back is not None and secs < 45
    assert p.web_fail == 0


def test_internet_drop_goes_offline_and_back_online_with_the_same_url():
    url, net = tunnel(), RUN / "nethost.txt"
    assert url and status().get("mode") == "online"
    p = Prober()
    p.start()
    gap_off = None
    try:
        net.write_text("https://127.0.0.1:9/", encoding="ascii")  # a dead address: the internet check fails
        t = wait_for(lambda: status().get("mode") == "offline" and not status().get("tunnelUrl"), 150)
        off = status()
        print(f"\noffline after {t} s: {off.get('lastSwitch')}, library {off.get('libraryOrigin')}, replies {off.get('llmMode')}")
        assert t is not None
        assert httpx.get(f"{WEB}/api/health", timeout=5).json()["llmMode"] != "llm"
        gap_off = round(p.api_gap, 1)
        net.unlink()
        t = wait_for(lambda: status().get("mode") == "online" and status().get("tunnelUrl"), 180)
        on = status()
        print(f"online after {t} s: {on.get('lastSwitch')}, tunnel {on.get('tunnelUrl')}")
        assert t is not None and on["tunnelUrl"] == url
    finally:
        net.unlink(missing_ok=True)
        p.stop = True
        p.join()
    print(f"longest crisis-reply gap through the frontend: {round(p.api_gap, 1)} s (by the offline switch {gap_off} s); frontend failures {p.web_fail}/{p.n}")
    assert p.api_gap < 10 and p.web_fail == 0
