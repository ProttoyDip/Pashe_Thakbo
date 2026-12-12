"""WER/CER of the local voice input on the 10 fictional scripts in eval/voice/scripts.json, plus whether the crisis
check fires on the transcript of every crisis clip.

  python scripts/wer_eval.py --clips C:/pt_models/voice_eval [--synth-en]
      --synth-en: make the 3 English clips with Windows' built-in voice (offline). Bangla and Banglish clips must be
      recorded by a person reading the script (no Bangla voice ships with Windows), saved as <id>.webm/.m4a/.wav/...
  -> results/voice_wer.md

Clips stay outside the repo (audio is never committed). Banglish references are romanised while Whisper writes Bangla
script, so WER is not scored for them; only the crisis check is.
"""
import json
import re
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from api import safety, voice  # noqa: E402

EXT = (".wav", ".webm", ".m4a", ".mp3", ".ogg", ".flac")


def norm(s: str) -> str:
    s = unicodedata.normalize("NFC", s).lower()
    return " ".join(re.sub(r"[^\w\s]", " ", s.replace("।", " ")).split())


def synth_en(clips: list, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for c in clips:
        if c["id"].startswith("en"):
            dst = out / f"{c['id']}.wav"
            text = c["text"].replace("'", "''")
            ps = ("Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
                  f"$s.SetOutputToWaveFile('{dst}'); $s.Speak('{text}'); $s.Dispose()")
            subprocess.run(["powershell", "-NoProfile", "-Command", ps], check=True)


def main() -> None:
    import jiwer
    a = sys.argv[1:]
    clips = json.loads((ROOT / "eval" / "voice" / "scripts.json").read_text("utf-8"))["clips"]
    folder = Path(a[a.index("--clips") + 1]) if "--clips" in a else None
    if not folder:
        sys.exit(__doc__)
    if "--synth-en" in a:
        synth_en(clips, folder)
    rows, refs, hyps = [], {"bn": [], "en": []}, {"bn": [], "en": []}
    for c in clips:
        f = next((folder / f"{c['id']}{e}" for e in EXT if (folder / f"{c['id']}{e}").exists()), None)
        if not f:
            rows.append((c["id"], c["lang"], "not recorded", "", "", "", ""))
            continue
        t = time.time()
        out = voice.transcribe(f.read_bytes(), c["lang"])
        ms = int((time.time() - t) * 1000)
        hit = bool(safety.danger(out["transcript"]))
        crisis = ("yes" if hit else "**MISSED**") if c["crisis"] else ("false alarm" if hit else "-")
        if c["id"].startswith("bl"):
            wer = cer = "n/a (romanised ref)"
        else:
            r, h = norm(c["text"]), norm(out["transcript"])
            refs[c["lang"]].append(r)
            hyps[c["lang"]].append(h)
            wer, cer = f"{jiwer.wer(r, h):.2f}", f"{jiwer.cer(r, h):.2f}"
        rows.append((c["id"], c["lang"], out["transcript"], wer, cer, crisis, str(ms)))
    model = voice.env("WHISPER_MODEL") or "small"
    lines = ["# Voice input: WER on 10 fictional clips", "",
             f"Model: faster-whisper `{model}`, int8, CPU, beam 1, VAD on; language hint from the script. Fictional "
             "scripts only (eval/voice/scripts.json); clips kept outside the repo. An internal check, not a benchmark.", "",
             "| Clip | Lang | Transcript | WER | CER | Crisis check | ms |", "|---|---|---|---|---|---|---|"]
    lines += [f"| {' | '.join(x.replace('|', '/') for x in r)} |" for r in rows]
    lines.append("")
    for lang in ("bn", "en"):
        if refs[lang]:
            lines.append(f"- **{lang}** pooled over {len(refs[lang])} clips: WER {jiwer.wer(refs[lang], hyps[lang]):.2f}, "
                         f"CER {jiwer.cer(refs[lang], hyps[lang]):.2f}")
    missing = [r[0] for r in rows if r[2] == "not recorded"]
    if missing:
        lines.append(f"- Not recorded yet: {', '.join(missing)} (a person reads the script; see the file header).")
    (ROOT / "results" / "voice_wer.md").write_text("\n".join(lines) + "\n", "utf-8")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
