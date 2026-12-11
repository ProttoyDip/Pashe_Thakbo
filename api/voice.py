"""Speech to text for her story. Local faster-whisper by default; audio stays in memory (BytesIO) and is never written,
logged or stored, and neither is the transcript. The route runs the crisis check on the transcript before anything else.

Env: VOICE_PROVIDER=local (default) | off; WHISPER_MODEL (default "small"); WHISPER_DIR (weights folder, outside the
repo); WHISPER_DOWNLOAD=1 lets the first call fetch the weights from Hugging Face (free); otherwise only local files are
used, so the demo works with Wi-Fi off (scripts/demo_local.ps1 fetches them beforehand). A paid API provider is not
wired: it needs the project lead's approval first.
"""
import io
import threading

from api.library import env

MAX_BYTES = 10 * 1024 * 1024  # ~10 min of compressed speech; more is refused before decoding
MOCK = {"transcript": "amar chobi diye taka chaitese", "language": "banglish", "durationMs": 4200}  # MOCK=1
MAX_SECONDS = 180  # longer recordings are cut: a story, not a meeting
_model = None
_lock = threading.Lock()


class Unavailable(Exception):
    """Voice is off or the model is not installed here: the app keeps the text box."""


def provider() -> str:
    return env("VOICE_PROVIDER") or "local"


def model():
    global _model
    if _model is None:
        with _lock:
            if _model is None:
                try:
                    from faster_whisper import WhisperModel
                except ImportError as e:
                    raise Unavailable("faster-whisper is not installed (pip install -r api/requirements-voice.txt)") from e
                try:
                    _model = WhisperModel(env("WHISPER_MODEL") or "small", device="cpu", compute_type="int8",
                                          download_root=env("WHISPER_DIR") or None,
                                          local_files_only=env("WHISPER_DOWNLOAD") != "1")
                except Exception as e:  # noqa: BLE001 - missing weights offline, a bad folder: same answer to the user
                    raise Unavailable("whisper weights not found locally (run scripts/demo_local.ps1 once online)") from e
    return _model


def transcribe(audio: bytes, lang: str | None = None) -> dict:
    """{transcript, language, durationMs}. lang: 'bn' | 'en' | None (detect). Banglish is spoken Bangla, so it comes
    back in Bangla script or Latin depending on the model; the crisis check reads both."""
    if provider() == "off":
        raise Unavailable("voice input is switched off on this server")
    m = model()  # Unavailable before any decoding work
    from faster_whisper import decode_audio
    try:
        pcm = decode_audio(io.BytesIO(audio))  # 16 kHz mono float32, in memory
    except Exception as e:  # noqa: BLE001 - not audio, or a codec PyAV cannot read
        raise ValueError("audio could not be decoded") from e
    pcm = pcm[: 16000 * MAX_SECONDS]
    segs, info = m.transcribe(pcm, language=lang, beam_size=1, vad_filter=True, condition_on_previous_text=False)
    text = " ".join(s.text.strip() for s in segs).strip()
    return {"transcript": text[:2000], "language": info.language or "unknown", "durationMs": int(len(pcm) / 16)}
