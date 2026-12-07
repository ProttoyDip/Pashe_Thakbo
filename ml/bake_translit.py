"""Docker build step: download the transliterator only if the served model reads text_bn."""
import json
from pathlib import Path

s = json.loads(Path("ml/model/serving.json").read_text(encoding="utf-8"))
if s.get("input") == "text_bn":
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    AutoTokenizer.from_pretrained("csebuetnlp/banglat5", use_fast=False)
    AutoModelForSeq2SeqLM.from_pretrained("kazalbrur/BanglishToBanglaTrsnsliteration")
    print("transliterator baked in")
else:
    print("text_raw model: no transliterator needed")
