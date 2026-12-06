"""Fine-tune an encoder. Stage 1: 4-class abuse data. Stage 2: 9-class TFGBV data with early stopping.

python -m ml.train.train_transformer --model csebuetnlp/banglabert --stage 2 --seed 42 --input text_bn \
    [--init_from runs/x/stage1] --data_dir data/processed --out_dir build/runs/M2_text_bn_s42
Writes <out_dir>/metrics.json (val) and <out_dir>/best/ (HF checkpoint: safetensors + tokenizer + labels.json).
v2 options (defaults keep the v1 recipe): --llrd 0.9 --label_smoothing 0.1 --grad_accum 2 --warmup 0.1,
--soft_labels teacher_train_proba.npy --kd_alpha 0.5 --kd_T 2 (distillation), --save_train_proba (teacher output).
"""
import argparse
import json
import math
import os
import random
import time
from pathlib import Path

os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")  # no tokenizer threads across fork: avoids deadlocks
HB_S = float(os.environ.get("PT_HB_S", "120"))  # heartbeat period (s); the Kaggle watchdog relies on output

import numpy as np
import pandas as pd
import torch
from torch.utils.data import DataLoader

S1 = ["sexual", "threat", "harassment", "neutral"]
S2 = ["sextortion", "leaked_image", "deepfake", "fake_profile", "hacked", "stalking", "threats", "doxxing", "unclear"]


def set_seed(s):
    random.seed(s)
    np.random.seed(s)
    torch.manual_seed(s)
    torch.cuda.manual_seed_all(s)


def loader(df, tok, inp, labels, max_len, bs, shuffle, seed, soft=None):
    enc = tok(list(df[inp].astype(str)), truncation=True, max_length=max_len)
    y = [labels.index(l) for l in df.label]
    items = [{"input_ids": i, "attention_mask": a, "labels": t} for i, a, t in zip(enc["input_ids"], enc["attention_mask"], y)]
    if soft is not None:
        for it, row in zip(items, soft):
            it["soft"] = row

    def collate(b):
        out = tok.pad([{k: x[k] for k in ("input_ids", "attention_mask")} for x in b], return_tensors="pt")
        out["labels"] = torch.tensor([x["labels"] for x in b])
        if "soft" in b[0]:
            out["soft"] = torch.tensor(np.stack([x["soft"] for x in b]), dtype=torch.float)
        return out
    g = torch.Generator().manual_seed(seed)
    return DataLoader(items, batch_size=bs, shuffle=shuffle, collate_fn=collate, generator=g, num_workers=0)


@torch.no_grad()
def predict(model, dl, device, fp16):
    model.eval()
    probs = []
    for b in dl:
        b = {k: v.to(device) for k, v in b.items() if k not in ("labels", "soft")}
        with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=fp16):
            logits = model(**b).logits
        probs.append(torch.softmax(logits.float(), -1).cpu().numpy())
    return np.concatenate(probs)


def param_groups(model, lr, decay, wd=0.01):
    """AdamW groups with layer-wise LR decay: head lr, encoder layer i lr*decay^(L-i), embeddings lr*decay^(L+1).
    No weight decay on biases and LayerNorm weights. decay=1.0 gives one lr for all."""
    n_layers = model.config.num_hidden_layers
    groups = {}
    for name, p in model.named_parameters():
        if not p.requires_grad:
            continue
        if ".encoder.layer." in name:
            depth = n_layers - int(name.split(".encoder.layer.")[1].split(".")[0])
        elif ".embeddings." in name:
            depth = n_layers + 1
        else:
            depth = 0  # classifier head / pooler
        no_wd = name.endswith("bias") or "LayerNorm" in name
        key = (depth, no_wd)
        groups.setdefault(key, {"params": [], "lr": lr * decay ** depth, "weight_decay": 0.0 if no_wd else wd})["params"].append(p)
    return list(groups.values())


def kd_loss(logits, teacher_proba, T):
    """KL(teacher softened by T || student / T) * T^2, from teacher probabilities."""
    t = torch.softmax(torch.log(teacher_proba.clamp_min(1e-8)) / T, -1)
    return torch.nn.functional.kl_div(torch.log_softmax(logits / T, -1), t, reduction="batchmean") * T * T


def macro_f1(y_true, proba, labels):
    from sklearn.metrics import f1_score
    pred = [labels[i] for i in proba.argmax(1)]
    return float(f1_score(y_true, pred, labels=labels, average="macro", zero_division=0))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--stage", type=int, choices=[1, 2], required=True)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--input", default="text_bn", choices=["text_bn", "text_raw"])
    ap.add_argument("--init_from", default=None)
    ap.add_argument("--data_dir", default="data/processed")
    ap.add_argument("--out_dir", required=True)
    ap.add_argument("--max_len", type=int, default=128)
    ap.add_argument("--batch", type=int, default=32)
    ap.add_argument("--lr", type=float, default=2e-5)
    ap.add_argument("--epochs", type=int, default=None)
    ap.add_argument("--patience", type=int, default=2)
    ap.add_argument("--threads", type=int, default=8)
    ap.add_argument("--llrd", type=float, default=1.0)
    ap.add_argument("--label_smoothing", type=float, default=0.0)
    ap.add_argument("--grad_accum", type=int, default=1)
    ap.add_argument("--warmup", type=float, default=0.1)
    ap.add_argument("--soft_labels", default=None, help="teacher probabilities, .npy aligned to the train CSV rows")
    ap.add_argument("--kd_alpha", type=float, default=0.5, help="weight of the hard-label loss when distilling")
    ap.add_argument("--kd_T", type=float, default=2.0)
    ap.add_argument("--save_train_proba", action="store_true")
    a = ap.parse_args()

    from transformers import AutoModelForSequenceClassification, AutoTokenizer, get_linear_schedule_with_warmup
    set_seed(a.seed)
    torch.set_num_threads(a.threads)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    fp16 = device.type == "cuda"
    labels = S1 if a.stage == 1 else S2
    epochs = a.epochs or (2 if a.stage == 1 else 10)
    data = Path(a.data_dir)
    tr = pd.read_csv(data / f"stage{a.stage}_train.csv").dropna(subset=[a.input])
    va = pd.read_csv(data / f"stage{a.stage}_val.csv").dropna(subset=[a.input])
    src = a.init_from or a.model
    tok = AutoTokenizer.from_pretrained(src)
    model = AutoModelForSequenceClassification.from_pretrained(
        src, num_labels=len(labels), id2label=dict(enumerate(labels)), label2id={l: i for i, l in enumerate(labels)},
        ignore_mismatched_sizes=True).to(device)  # new head when moving Stage 1 (4) -> Stage 2 (9)
    soft = None
    if a.soft_labels:
        soft = np.load(a.soft_labels)
        assert soft.shape == (len(tr), len(labels)), f"soft labels {soft.shape} != {(len(tr), len(labels))}"
    dl_tr = loader(tr, tok, a.input, labels, a.max_len, a.batch, True, a.seed, soft)
    dl_va = loader(va, tok, a.input, labels, a.max_len, 64, False, a.seed)
    counts = tr.label.value_counts().reindex(labels).fillna(0).values
    w = torch.tensor(len(tr) / (len(labels) * np.maximum(counts, 1)), dtype=torch.float, device=device)
    loss_fn = torch.nn.CrossEntropyLoss(weight=w if a.stage == 2 else None, label_smoothing=a.label_smoothing)
    opt = torch.optim.AdamW(param_groups(model, a.lr, a.llrd), lr=a.lr)
    steps = math.ceil(len(dl_tr) / a.grad_accum) * epochs  # optimizer steps
    sched = get_linear_schedule_with_warmup(opt, int(a.warmup * steps), steps)
    scaler = torch.amp.GradScaler("cuda", enabled=fp16)
    out = Path(a.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    hist, best, bad, t0 = [], -1.0, 0, time.time()
    print(f"ready: n_train={len(tr)} n_val={len(va)} steps={steps} device={device}", flush=True)
    step, last_hb = 0, time.time()
    for ep in range(epochs):
        model.train()
        tot = 0.0
        opt.zero_grad(set_to_none=True)
        for i, b in enumerate(dl_tr):
            b = {k: v.to(device) for k, v in b.items()}
            y = b.pop("labels")
            t = b.pop("soft", None)
            with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=fp16):
                logits = model(**b).logits
            loss = loss_fn(logits.float(), y)
            if t is not None:
                loss = a.kd_alpha * loss + (1 - a.kd_alpha) * kd_loss(logits.float(), t, a.kd_T)
            scaler.scale(loss / a.grad_accum).backward()
            tot += loss.item()
            if (i + 1) % a.grad_accum and i + 1 != len(dl_tr):
                continue  # accumulate
            scaler.unscale_(opt)
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            scaler.step(opt)
            scaler.update()
            sched.step()
            opt.zero_grad(set_to_none=True)
            step += 1
            if time.time() - last_hb >= HB_S:
                mem = torch.cuda.memory_allocated() / 1e6 if device.type == "cuda" else 0.0
                print(f"HB step={step} loss={loss.item():.4f} gpu_mem={mem:.0f}MB", flush=True)
                last_hb = time.time()
        proba = predict(model, dl_va, device, fp16)
        f = macro_f1(list(va.label), proba, labels)
        hist.append({"epoch": ep + 1, "train_loss": round(tot / len(dl_tr), 4), "val_macro_f1": round(f, 4), "min": round((time.time() - t0) / 60, 1)})
        print(json.dumps(hist[-1]), flush=True)
        if f > best:
            best, bad = f, 0
            model.save_pretrained(out / "best", safe_serialization=True)
            tok.save_pretrained(out / "best")
            (out / "best" / "labels.json").write_text(json.dumps(labels))
            np.save(out / "val_proba.npy", proba)
        else:
            bad += 1
            if a.stage == 2 and bad >= a.patience:
                break
    if a.save_train_proba and best >= 0:  # teacher soft labels for distillation, from the best checkpoint
        bm = AutoModelForSequenceClassification.from_pretrained(out / "best").to(device)
        np.save(out / "train_proba.npy", predict(bm, loader(tr, tok, a.input, labels, a.max_len, 64, False, a.seed), device, fp16))
    meta = {"model": a.model, "stage": a.stage, "seed": a.seed, "input": a.input, "init_from": a.init_from,
            "best_val_macro_f1": round(best, 4), "history": hist, "device": str(device), "fp16": fp16,
            "n_train": len(tr), "n_val": len(va), "llrd": a.llrd, "label_smoothing": a.label_smoothing,
            "grad_accum": a.grad_accum, "batch": a.batch, "lr": a.lr, "distilled_from": a.soft_labels, "minutes": round((time.time() - t0) / 60, 1),
            "torch": torch.__version__, "transformers": __import__("transformers").__version__}
    (out / "metrics.json").write_text(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
