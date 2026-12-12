"""/api/voice/transcribe: in memory only, crisis check on the transcript first, refusals carry the numbers."""
import logging

import pytest
from fastapi.testclient import TestClient

from api import limits, main, voice


@pytest.fixture(autouse=True)
def fresh():
    limits.reset()


def post(c, data, ctype="audio/webm", **form):
    return c.post("/api/voice/transcribe", files={"audio": ("a", data, ctype)}, data=form)


def test_mock_transcript(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    r = post(TestClient(main.app), b"\x1a\x45\xdf\xa3 not really webm")
    assert r.status_code == 200 and r.json()["transcript"] and r.json()["danger"] is None


def test_crisis_by_voice_shows_the_crisis_screen(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    r = post(TestClient(main.app), "ami nijeke sesh kore dibo".encode(), "text/plain", ageBand="under18")
    d = r.json()["danger"]
    assert r.status_code == 200 and d["kind"] == "selfharm"
    phones = [s["phone"] for s in d["services"]]
    assert phones[0] == "999" and "1098" in phones


def test_real_path_runs_the_crisis_check(monkeypatch, caplog):
    monkeypatch.setenv("MOCK", "0")
    seen = {}

    def fake(audio, lang=None):
        seen["bytes"] = audio
        return {"transcript": "I want to kill myself", "language": "en", "durationMs": 1000}

    monkeypatch.setattr(voice, "transcribe", fake)
    caplog.set_level(logging.DEBUG)
    r = post(TestClient(main.app), b"RIFF....WAVE", lang="en")
    assert r.json()["danger"]["kind"] == "selfharm" and seen["bytes"] == b"RIFF....WAVE"
    assert "kill myself" not in caplog.text  # nothing she said reaches the logs


def test_refusals_carry_numbers(monkeypatch):
    monkeypatch.setenv("MOCK", "0")
    c = TestClient(main.app)
    monkeypatch.setattr(voice, "MAX_BYTES", 10)
    r = post(c, b"x" * 11)
    assert r.status_code == 413 and r.json()["detail"]["services"][0]["phone"] == "999"
    monkeypatch.setattr(voice, "MAX_BYTES", 10 * 1024 * 1024)

    def off(audio, lang=None):
        raise voice.Unavailable("off")
    monkeypatch.setattr(voice, "transcribe", off)
    r = post(c, b"abc")
    assert r.status_code == 503 and r.json()["detail"]["code"] == "voice_unavailable" and r.json()["detail"]["services"]

    def bad(audio, lang=None):
        raise ValueError("not audio")
    monkeypatch.setattr(voice, "transcribe", bad)
    assert post(c, b"abc").status_code == 422


def test_voice_off_switch(monkeypatch):
    monkeypatch.setenv("VOICE_PROVIDER", "off")
    with pytest.raises(voice.Unavailable):
        voice.transcribe(b"x")


def test_voice_scripts_crisis_lines_trip_the_check():
    import json
    from pathlib import Path
    from api import safety
    clips = json.loads((Path(__file__).resolve().parents[2] / "eval" / "voice" / "scripts.json").read_text("utf-8"))["clips"]
    assert len(clips) == 10
    for c in clips:
        assert bool(safety.danger(c["text"])) == c["crisis"], c["id"]


def _wav(seconds: float) -> bytes:
    import io as _io
    import wave
    b = _io.BytesIO()
    with wave.open(b, "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(16000)
        w.writeframes(b"\x00\x01" * int(16000 * seconds))
    return b.getvalue()


def test_decode_stops_at_max_seconds(monkeypatch):
    pytest.importorskip("av")
    monkeypatch.setattr(voice, "MAX_SECONDS", 2)
    assert len(voice.decode(_wav(5))) == 2 * 16000  # long audio is cut while decoding, not after


def test_voice_busy_is_unavailable_not_a_queue(monkeypatch):
    import threading
    monkeypatch.setattr(voice, "model", lambda: object())
    monkeypatch.setattr(voice, "_slots", threading.BoundedSemaphore(1))
    voice._slots.acquire()
    with pytest.raises(voice.Unavailable):
        voice.transcribe(_wav(1))


def test_voice_limit_counts_only_after_the_crisis_check(monkeypatch):
    monkeypatch.setenv("MOCK", "1")
    monkeypatch.setenv("RL_VOICE", "1")
    c = TestClient(main.app)
    assert post(c, "ami bhalo achi".encode(), "text/plain").status_code == 200  # uses the one allowed call
    r = post(c, "ami bhalo achi".encode(), "text/plain")
    assert r.status_code == 429 and r.json()["detail"]["services"]  # limited, still with the numbers
    r = post(c, "ami nijeke sesh kore dibo".encode(), "text/plain")
    assert r.status_code == 200 and r.json()["danger"]["kind"] == "selfharm"  # a crisis is never refused


def test_a_failed_model_load_is_not_retried_for_60_s(monkeypatch):
    import sys
    import types
    calls, now = [], [1000.0]

    def broken(*a, **k):
        calls.append(1)
        raise OSError("no weights")
    monkeypatch.setitem(sys.modules, "faster_whisper", types.SimpleNamespace(WhisperModel=broken))
    monkeypatch.setattr(voice, "_model", None)
    monkeypatch.setattr(voice, "_failed", None)
    monkeypatch.setattr(voice.time, "time", lambda: now[0])
    for _ in range(3):
        with pytest.raises(voice.Unavailable):
            voice.model()
    assert calls == [1]  # one load attempt, then the cached failure
    now[0] += 61
    with pytest.raises(voice.Unavailable):
        voice.model()
    assert calls == [1, 1]  # retried after 60 s
