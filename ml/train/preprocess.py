"""Shared preprocessing: PII scrub -> script detection -> Banglish transliteration (cached) -> normalize.

Imported by training code and by ml/app.py so train and serve see the same text.
"""
import json
import re
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "data" / "interim" / "translit_cache.jsonl"
TRANSLIT_MODEL = "kazalbrur/BanglishToBanglaTrsnsliteration"
TRANSLIT_TOKENIZER = "csebuetnlp/banglat5"  # the model repo ships no tokenizer; it is fine-tuned from BanglaT5

# Bangladeshi mobile numbers: optional +88/88, then 01[3-9] + 8 digits, allowing spaces or dashes; Bangla digits too.
_D = "[0-9০-৯]"
PHONE = re.compile(rf"(?<![0-9০-৯])(?:\+?(?:88|৮৮)[\s-]?)?(?:0|০)(?:1|১)[3-9৩-৯](?:[\s-]?{_D}){{8}}(?![0-9০-৯])")
EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
URL = re.compile(r"(?:https?://|www\.)\S+", re.I)
HANDLE = re.compile(r"(?<![\w@])@[A-Za-z0-9_.]{2,30}")
BN_CHARS = re.compile(r"[ঀ-৿]")
LATIN_CHARS = re.compile(r"[A-Za-z]")


def scrub(text: str) -> str:
    """Replace PII with placeholder tokens. Order matters: emails before handles, URLs first."""
    text = URL.sub("<url>", text)
    text = EMAIL.sub("<email>", text)
    text = PHONE.sub("<phone>", text)
    text = HANDLE.sub("<user>", text)
    return text


def script(text: str) -> str:
    bn, la = len(BN_CHARS.findall(text)), len(LATIN_CHARS.findall(text))
    if bn == 0 and la == 0:
        return "other"
    return "bn" if bn >= la else "latin"


_norm = None


def normalize(text: str) -> str:
    global _norm
    if _norm is None:
        from normalizer import normalize as n
        _norm = n
    return _norm(text)


class Transliterator:
    """Banglish -> Bangla with a JSONL cache. Loads the model lazily."""

    def __init__(self, cache_path: Path = CACHE, device: str = "cpu"):
        self.cache_path = Path(cache_path)
        self.device = device
        self.cache = {}
        self._lock = threading.Lock()
        if self.cache_path.exists():
            for line in self.cache_path.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    d = json.loads(line)
                    self.cache[d["src"]] = d["out"]
        self.tok = self.model = None

    def _load(self):
        if self.model is None:
            from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
            self.tok = AutoTokenizer.from_pretrained(TRANSLIT_TOKENIZER, use_fast=False)
            self.model = AutoModelForSeq2SeqLM.from_pretrained(TRANSLIT_MODEL).to(self.device).eval()

    def __call__(self, texts, batch_size=32, max_len=128):
        import torch
        todo = sorted({t for t in texts if t not in self.cache}, key=len)
        if todo:
            self._load()
            new = {}
            for i in range(0, len(todo), batch_size):
                chunk = todo[i:i + batch_size]
                enc = self.tok(chunk, return_tensors="pt", padding=True, truncation=True, max_length=max_len).to(self.device)
                with torch.no_grad():
                    out = self.model.generate(**enc, max_new_tokens=max_len, num_beams=1)
                for s, o in zip(chunk, self.tok.batch_decode(out, skip_special_tokens=True)):
                    new[s] = o.strip()
            with self._lock:
                self.cache.update(new)
                self.cache_path.parent.mkdir(parents=True, exist_ok=True)
                with open(self.cache_path, "a", encoding="utf-8") as f:
                    for s, o in new.items():
                        f.write(json.dumps({"src": s, "out": o}, ensure_ascii=False) + "\n")
        return [self.cache[t] for t in texts]


def to_bn(texts, translit: "Transliterator", pre_bn=None):
    """Return text_bn for already-scrubbed texts. pre_bn: optional ready Bangla (e.g. BanTH's own back-transliteration)."""
    pre_bn = pre_bn or [None] * len(texts)
    latin_idx = [i for i, t in enumerate(texts) if pre_bn[i] is None and script(t) == "latin"]
    lat_out = translit([texts[i] for i in latin_idx]) if latin_idx else []
    out = [p if p is not None else t for t, p in zip(texts, pre_bn)]
    for i, o in zip(latin_idx, lat_out):
        out[i] = o
    return [normalize(t) for t in out]


def preprocess_one(text: str, translit: "Transliterator"):
    raw = scrub(text)
    return raw, to_bn([raw], translit)[0]
