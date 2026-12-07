"""Every generated Kaggle notebook must be valid Python with no JSON literals (false/true/null)."""
import ast
import io
import json
import tokenize
import zipfile

import pytest

from ml.train import kaggle_runner as kr


def code_cells(d):
    nb = json.loads((d / "train_kernel.ipynb").read_text(encoding="utf-8"))
    return ["".join(c["source"]) for c in nb["cells"] if c["cell_type"] == "code"]


@pytest.mark.parametrize("mid", sorted(kr.MODELS))
def test_notebook_cells_compile_without_json_literals(mid, tmp_path, monkeypatch):
    monkeypatch.setattr(kr, "BUILD", tmp_path)
    d = kr.build(mid, "someuser")
    cells = code_cells(d)
    assert len(cells) == (4 if mid == "V2D" else 3)  # V2D adds the TEACHER cell
    for i, src in enumerate(cells):
        compile(src, f"{mid}_cell{i}", "exec")
        ast.parse(src)
        names = {t.string for t in tokenize.generate_tokens(io.StringIO(src).readline) if t.type == tokenize.NAME}
        assert not names & {"false", "true", "null"}, f"JSON literal in {mid} cell {i}"
    assert cells[-1].rstrip().splitlines()[-1] == 'print(f"DONE {MID} {mb:.0f}")'
    assert "make_zip(f\"res_{MID}_partial.zip\")" in cells[-2]
    assert "res_{MID}.zip" in cells[-1]


@pytest.mark.parametrize("mid", sorted(kr.MODELS))
def test_embedded_config_is_python(mid, tmp_path, monkeypatch):
    monkeypatch.setattr(kr, "BUILD", tmp_path)
    d = kr.build(mid, "someuser", seeds=[42])
    line = next(l for l in code_cells(d)[0].splitlines() if l.startswith("CFG = "))
    ns = {}
    exec(line, ns)
    assert ns["CFG"] == kr.config(mid, [42])
    assert ns["CFG"]["hf"] == kr.MODELS[mid][0] and ns["CFG"]["ablation"] is kr.MODELS[mid][2]
    meta = json.loads((d / "kernel-metadata.json").read_text())
    assert meta["kernel_type"] == "notebook" and meta["code_file"] == "train_kernel.ipynb"
    assert meta["enable_gpu"] and meta["enable_internet"] and meta["is_private"]
    assert meta["dataset_sources"] == ["someuser/pashe-thakbo-processed"] + (["someuser/pashe-thakbo-res-v2b"] if mid == "V2D" else [])  # teacher weights


def test_old_json_embedding_would_be_caught():
    src = "CFG = " + json.dumps({"ablation": False})
    names = {t.string for t in tokenize.generate_tokens(io.StringIO(src).readline) if t.type == tokenize.NAME}
    assert "false" in names


FAKE_TRAINER = """
import argparse, json, os, shutil, sys, time
import numpy as np, pandas as pd
ap = argparse.ArgumentParser()
for x in ("--model", "--stage", "--seed", "--input", "--out_dir", "--data_dir", "--init_from"):
    ap.add_argument(x)
a, extra = ap.parse_known_args()
here = os.path.dirname(os.path.abspath(__file__))
open(os.path.join(here, "args.log"), "a").write(f"stage{a.stage} {os.path.basename(a.data_dir)} {' '.join(extra)} init={a.init_from}\\n")
log = os.path.join(here, "calls.log")
n_calls = sum(1 for _ in open(log)) if os.path.exists(log) else 0
open(log, "a").write(f"stage{a.stage} {a.input} s{a.seed}\\n")
if os.environ.get("FAKE_HANG_CALL") == str(n_calls + 1):
    time.sleep(120)  # silent hang: the notebook watchdog must kill this
if os.environ.get("FAKE_FAIL_FROM") and n_calls + 1 >= int(os.environ["FAKE_FAIL_FROM"]):
    sys.exit(1)
if os.environ.get("FAKE_BROKEN_CALL") == str(n_calls + 1):
    sys.exit(0)  # claims success but writes nothing: saving this run raises inside the notebook
os.makedirs(a.out_dir, exist_ok=True)
shutil.copytree(os.path.join(here, "tiny"), os.path.join(a.out_dir, "best"), dirs_exist_ok=True)
labels = json.load(open(os.path.join(here, "tiny", "labels.json")))
n = len(pd.read_csv(os.path.join(a.data_dir, "stage2_val.csv")).dropna(subset=[a.input]))
np.save(os.path.join(a.out_dir, "val_proba.npy"), np.random.RandomState(int(a.seed)).dirichlet(np.ones(len(labels)), n))
if "--save_train_proba" in extra:
    np.save(os.path.join(a.out_dir, "train_proba.npy"), np.full((3, len(labels)), 1 / len(labels)))
json.dump({"best_val_macro_f1": 0.5 + int(a.seed) / 1e5}, open(os.path.join(a.out_dir, "metrics.json"), "w"))
"""


def fake_dataset(root):
    from transformers import BertConfig, BertForSequenceClassification, BertTokenizerFast
    from ml.train.generate import LABELS
    train = root / "input" / "ds" / "ml" / "train"
    train.mkdir(parents=True)
    (root / "input" / "ds" / "ml" / "__init__.py").write_text("")
    (train / "__init__.py").write_text("")
    (train / "train_transformer.py").write_text(FAKE_TRAINER)
    tiny = train / "tiny"
    tiny.mkdir()
    (tiny / "vocab.txt").write_text("\n".join(["[PAD]", "[UNK]", "[CLS]", "[SEP]", "[MASK]", "a", "b"]))
    BertTokenizerFast(vocab_file=str(tiny / "vocab.txt")).save_pretrained(tiny)
    cfg = BertConfig(vocab_size=7, hidden_size=8, num_hidden_layers=1, num_attention_heads=2, intermediate_size=16,
                     num_labels=len(LABELS))
    BertForSequenceClassification(cfg).save_pretrained(tiny, safe_serialization=True)
    (tiny / "labels.json").write_text(json.dumps(LABELS))
    data = root / "input" / "ds" / "data"
    data.mkdir()
    (data / "stage2_val.csv").write_text("label,text_raw,text_bn,lang,source\n" +
                                         "".join(f"{l},a b,a,bn,nv\n" for l in LABELS))
    (data / "v2").mkdir()
    (data / "v2" / "stage2_val.csv").write_text("label,text_raw,text_bn,lang,source\n" + "".join(f"{l},a b,,bn,mm\n" for l in LABELS * 2))


def run_cells(cells, upto):
    ns = {"__name__": "__main__"}
    for c in cells[:upto]:
        exec(compile(c, "cell", "exec"), ns)
    return ns


def test_simulated_run_partial_zip_resume_and_done(tmp_path, monkeypatch, capsys):
    from ml.train import import_kaggle, select_winner
    fake_dataset(tmp_path)
    for k, v in {"PT_WORK": tmp_path / "work", "PT_INPUT": tmp_path / "input", "PT_RUNS": tmp_path / "runs",
                 "PT_ALLOW_CPU": "1", "PT_SKIP_DOWNLOAD": "1", "FAKE_FAIL_FROM": "3"}.items():
        monkeypatch.setenv(k, str(v))
    (tmp_path / "work").mkdir()
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    cells = code_cells(kr.build("M3", "someuser", seeds=[42, 13]))
    work = tmp_path / "work"

    # session 1: Stage 1 (call 1) and the first Stage-2 run (call 2) succeed, every later call fails
    run_cells(cells, 2)
    out = capsys.readouterr().out
    assert "HF auth: no" in out  # no Kaggle secret off Kaggle: runs anonymously, never prints a token
    assert "SAVED M3_text_bn s42 val_macro_f1=0.50042" in out
    part = work / "res_M3_partial.zip"
    with zipfile.ZipFile(part) as z:
        assert z.testzip() is None
        names = z.namelist()
    assert any(n.endswith("M3_text_bn_s42/metrics.json") for n in names)
    assert any(n.endswith("M3_text_bn_s42/val_preds.csv") for n in names)
    assert any(n.endswith("M3_text_bn_s42/best/model.safetensors") for n in names)
    assert not any("tmp_" in n or n.endswith(".tmp/") for n in names)
    assert not (work / "res_M3.zip").exists()

    # session 2 (after a crash): resumes, never retrains the saved run, then finishes and prints DONE last
    monkeypatch.delenv("FAKE_FAIL_FROM")
    log = work / "ml" / "train" / "calls.log"
    before = log.read_text().splitlines()
    ns = run_cells(cells, 1)
    ns["SIZE_LIMIT"] = 1  # force pruning: only the best seed's checkpoint per variant stays
    for c in cells[1:]:
        exec(compile(c, "cell", "exec"), ns)
    out = capsys.readouterr().out
    new_calls = log.read_text().splitlines()[len(before):]
    assert "stage2 text_bn s42" not in new_calls and "stage1 text_bn s42" not in new_calls
    assert "skip, already saved: M3_text_bn_s42" in out
    assert out.rstrip().splitlines()[-1].startswith("DONE M3 ")
    final = work / "res_M3.zip"
    with zipfile.ZipFile(final) as z:
        assert z.testzip() is None
    summary = json.loads((work / "results" / "M3" / "summary.json").read_text())
    assert {r["run"] for r in summary["runs"]} == {"M3_text_bn_s42", "M3_text_bn_s13", "M3_text_raw_s42", "M3_text_raw_s13"}

    # importer converts the per-run layout into the one select_winner reads
    monkeypatch.setattr(select_winner, "KAG", tmp_path / "kag")
    monkeypatch.setattr(import_kaggle, "ROOT", tmp_path)
    dest = import_kaggle.unpack("M3", final)
    assert sorted(p.name for p in (dest / "M3_text_raw").iterdir()) == [
        "best_s42", "metrics_s13.json", "metrics_s42.json", "val_preds_s13.csv", "val_preds_s42.csv",
        "val_proba_s13.npy", "val_proba_s42.npy"]


def test_watchdog_kills_silent_run_and_moves_on(tmp_path, monkeypatch, capsys):
    fake_dataset(tmp_path)
    for k, v in {"PT_WORK": tmp_path / "work", "PT_INPUT": tmp_path / "input", "PT_RUNS": tmp_path / "runs",
                 "PT_ALLOW_CPU": "1", "PT_SKIP_DOWNLOAD": "1", "PT_STALL_S": "10",  # > a slow start under load, << the 120 s hang
                 "FAKE_HANG_CALL": "2"}.items():  # call 2 = first Stage-2 run (M3_text_bn s42) hangs silently
        monkeypatch.setenv(k, str(v))
    (tmp_path / "work").mkdir()
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    cells = code_cells(kr.build("M3", "someuser", seeds=[42]))
    run_cells(cells, 3)
    out = capsys.readouterr().out
    assert "STALLED M3_text_bn s42" in out
    assert "SAVED M3_text_raw s42" in out  # moved on to the next run
    assert out.rstrip().splitlines()[-1].startswith("DONE M3 ")
    work = tmp_path / "work"
    summary = json.loads((work / "results" / "M3" / "summary.json").read_text())
    assert summary["stalled"] == ["M3_text_bn s42"]
    assert [r["run"] for r in summary["runs"]] == ["M3_text_raw_s42"]
    with zipfile.ZipFile(work / "res_M3_partial.zip") as z:
        assert z.testzip() is None


def test_trimmed_plan_trains_exactly_planned_runs(tmp_path, monkeypatch, capsys):
    fake_dataset(tmp_path)
    for k, v in {"PT_WORK": tmp_path / "work", "PT_INPUT": tmp_path / "input", "PT_RUNS": tmp_path / "runs",
                 "PT_ALLOW_CPU": "1", "PT_SKIP_DOWNLOAD": "1"}.items():
        monkeypatch.setenv(k, str(v))
    (tmp_path / "work").mkdir()
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    run_cells(code_cells(kr.build("M4", "someuser")), 3)
    summary = json.loads((tmp_path / "work" / "results" / "M4" / "summary.json").read_text())
    assert sorted(r["run"] for r in summary["runs"]) == sorted(kr.planned_runs("M4"))
    calls = (tmp_path / "work" / "ml" / "train" / "calls.log").read_text().splitlines()
    assert [c for c in calls if c.startswith("stage1")] == ["stage1 text_raw s42"]  # no Stage 1 for the text_bn evidence run
    assert capsys.readouterr().out.rstrip().splitlines()[-1].startswith("DONE M4 ")


def test_run_all_reaches_final_cell_after_errors(tmp_path, monkeypatch, capsys):
    """A run that crashes while saving (and a training cell that never ran) must not stop Run All before DONE."""
    fake_dataset(tmp_path)
    for k, v in {"PT_WORK": tmp_path / "work", "PT_INPUT": tmp_path / "input", "PT_RUNS": tmp_path / "runs",
                 "PT_ALLOW_CPU": "1", "PT_SKIP_DOWNLOAD": "1",
                 "FAKE_BROKEN_CALL": "2"}.items():  # call 2 = first Stage-2 run: exit 0 with no outputs
        monkeypatch.setenv(k, str(v))
    (tmp_path / "work").mkdir()
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    cells = code_cells(kr.build("M3", "someuser", seeds=[42]))
    run_cells(cells, 3)  # raises if any cell raises
    out = capsys.readouterr().out
    assert "ERROR M3_text_bn_s42: FileNotFoundError" in out
    assert "SAVED M3_text_raw s42" in out  # moved on to the next run
    assert out.rstrip().splitlines()[-1].startswith("DONE M3 ")
    summary = json.loads((tmp_path / "work" / "results" / "M3" / "summary.json").read_text())
    assert summary["skipped"] == ["M3_text_bn_s42"] and len(summary["errors"]) == 1

    ns = run_cells(cells, 1)  # Run All where the training cell was skipped or died before defining its lists
    exec(compile(cells[2], "cell", "exec"), ns)
    assert capsys.readouterr().out.rstrip().splitlines()[-1].startswith("DONE M3 ")
    summary = json.loads((tmp_path / "work" / "results" / "M3" / "summary.json").read_text())
    assert summary["errors"] == ["training cell did not finish"]


def test_v2_large_recipe_reaches_trainer_and_saves_teacher_proba(tmp_path, monkeypatch, capsys):
    fake_dataset(tmp_path)
    for k, v in {"PT_WORK": tmp_path / "work", "PT_INPUT": tmp_path / "input", "PT_RUNS": tmp_path / "runs",
                 "PT_ALLOW_CPU": "1", "PT_SKIP_DOWNLOAD": "1"}.items():
        monkeypatch.setenv(k, str(v))
    (tmp_path / "work").mkdir()
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    ns = run_cells(code_cells(kr.build("V2B", "someuser", seeds=[42])), 3)
    assert ns["BUDGET_H"] == 5.0 and ns["SIZE_LIMIT"] == 3.6e9
    s1, s2 = (tmp_path / "work" / "ml" / "train" / "args.log").read_text().splitlines()
    assert s1.startswith("stage1 data ") and "--llrd 0.9" in s1 and "--grad_accum 2" in s1  # Stage 1: public data, B recipe
    assert s2.startswith("stage2 v2 ") and "--label_smoothing 0.1" in s2 and "--save_train_proba" in s2  # Stage 2: v2 splits
    run = tmp_path / "work" / "results" / "V2B" / "V2B_text_raw_s42"
    assert (run / "train_proba.npy").exists() and len(open(run / "val_preds.csv").readlines()) == 1 + 18  # v2 val rows
    assert "DONE V2B" in capsys.readouterr().out


def test_student_soft_labels_come_from_the_teacher_cell(tmp_path, monkeypatch):
    monkeypatch.setattr(kr, "BUILD", tmp_path)
    cells = code_cells(kr.build("V2D", "someuser"))
    assert len(cells) == 4 and "make_teacher" in cells[1]  # SETUP, TEACHER, TRAIN, FINAL
    assert '.replace("__TEACHER__", globals().get("TEACHER_P", ""))' in cells[2]
    assert kr.config("V2D")["s2_args"] == ["--soft_labels", "__TEACHER__"]


def fake_teacher_parts(root):
    """res_V2B.zip with one tiny checkpoint, split into two opaque parts in its own input dataset; returns the MD5."""
    import hashlib, shutil
    z = root / "res_V2B.zip"
    with zipfile.ZipFile(z, "w") as zf:
        for f in (root / "input" / "ds" / "ml" / "train" / "tiny").iterdir():
            zf.write(f, f"results/V2B/V2B_text_raw_s42/best/{f.name}")
    data = z.read_bytes()
    d = root / "input" / "pashe-thakbo-res-v2b"
    d.mkdir()
    (d / "res_V2B.zip.part01").write_bytes(data[len(data) // 2:])  # written first: the join must sort by name
    (d / "res_V2B.zip.part00").write_bytes(data[:len(data) // 2])
    return hashlib.md5(data).hexdigest()


def test_v2d_teacher_from_parts_soft_labels_and_final_parts(tmp_path, monkeypatch, capsys):
    import hashlib, re
    import numpy as np
    from ml.train.generate import LABELS
    fake_dataset(tmp_path)
    (tmp_path / "input" / "ds" / "data" / "v2" / "stage2_train.csv").write_text(
        "label,text_raw,text_bn,lang,source\n" + "".join(f"{l},a b,,bn,mm\n" for l in LABELS * 3))
    md5 = fake_teacher_parts(tmp_path)
    for k, v in {"PT_INPUT": tmp_path / "input", "PT_RUNS": tmp_path / "runs", "PT_TMP": tmp_path / "ktmp",
                 "PT_ALLOW_CPU": "1", "PT_SKIP_DOWNLOAD": "1"}.items():
        monkeypatch.setenv(k, str(v))
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    teacher = {"source": "C", "members": ["V2B_text_raw_s42"], "zips": {"V2B": md5}, "expect_val_macro_f1": -1.0}
    monkeypatch.setattr(kr, "teacher_cfg", lambda: dict(teacher))

    # 1. a teacher that does not reproduce its val score: no training, but the FINAL cell still runs and reports it
    monkeypatch.setenv("PT_WORK", str(tmp_path / "w1"))
    (tmp_path / "w1").mkdir()
    ns = run_cells(code_cells(kr.build("V2D", "someuser", seeds=[42])), 4)
    out = capsys.readouterr().out
    assert "teacher zip V2B: 2 parts, MD5 ok, testzip ok" in out and "DONE V2D" in out
    assert ns["summary"]["runs"] == [] and "does not reproduce" in ns["summary"]["errors"][0]
    assert not (tmp_path / "w1" / "ml" / "train" / "args.log").exists()  # not even Stage 1
    f1 = float(re.search(r"val macro-F1 ([0-9.]+) \(expected", out).group(1))

    # 2. the right expectation: the teacher's train probabilities reach the trainer as soft labels
    teacher["expect_val_macro_f1"] = f1
    monkeypatch.setenv("PT_WORK", str(tmp_path / "w2"))
    (tmp_path / "w2").mkdir()
    ns = run_cells(code_cells(kr.build("V2D", "someuser", seeds=[42])), 4)
    out = capsys.readouterr().out
    tp = tmp_path / "w2" / "teacher" / "teacher_train_proba.npy"
    assert np.load(tp).shape == (27, len(LABELS))
    s2 = [l for l in (tmp_path / "w2" / "ml" / "train" / "args.log").read_text().splitlines() if l.startswith("stage2")]
    assert s2 and f"--soft_labels {tp}" in s2[0]
    assert ns["summary"]["teacher"]["val_macro_f1"] == round(f1, 4) and [r["run"] for r in ns["summary"]["runs"]] == ["V2D_text_raw_s42"]
    parts = sorted((tmp_path / "w2" / "parts_V2D").glob("res_V2D.zip.part*"))
    joined = b"".join(p.read_bytes() for p in parts)
    assert joined == (tmp_path / "w2" / "res_V2D.zip").read_bytes()
    assert (tmp_path / "w2" / "parts_V2D" / "res_V2D.md5").read_text().split()[0] == hashlib.md5(joined).hexdigest()
    assert out.rstrip().splitlines()[-1].startswith("DONE V2D")
    assert not (tmp_path / "ktmp" / "teacher").exists()  # extracted weights cleaned up


def test_dataset_never_packs_sealed_test_v2(tmp_path, monkeypatch):
    root = tmp_path / "repo"
    (root / "ml" / "train").mkdir(parents=True)
    (root / "ml" / "__init__.py").write_text("")
    (root / "ml" / "train" / "x.py").write_text("")
    (root / "data" / "processed").mkdir(parents=True)
    (root / "data" / "processed_v2").mkdir(parents=True)
    for f in ("stage2_train.csv", "stage2_test.csv", "stage2_test_v2.csv"):
        (root / "data" / "processed" / f).write_text("x")
    (root / "data" / "processed_v2" / "stage2_train.csv").write_text("x")
    monkeypatch.setattr(kr, "ROOT", root)
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    monkeypatch.setattr(kr, "username", lambda: "u")
    monkeypatch.setattr(kr, "k", lambda *a, **kw: "")
    monkeypatch.setattr(kr.subprocess, "run", lambda *a, **kw: type("R", (), {"returncode": 1})())
    kr.dataset()
    out = tmp_path / "build" / "kaggle_data"
    assert {p.relative_to(out).as_posix() for p in out.rglob("*.csv")} == {"data/stage2_train.csv", "data/stage2_test.csv", "data/v2/stage2_train.csv"}


def test_v2b_one_stage1_for_three_seeds_partial_zip_each_and_resume(tmp_path, monkeypatch, capsys):
    """XLM-R large: Stage 1 once, reused by every seed; a partial zip after each seed; a crash loses at most the running seed."""
    fake_dataset(tmp_path)
    for k, v in {"PT_WORK": tmp_path / "work", "PT_INPUT": tmp_path / "input", "PT_RUNS": tmp_path / "runs",
                 "PT_ALLOW_CPU": "1", "PT_SKIP_DOWNLOAD": "1", "FAKE_FAIL_FROM": "3"}.items():
        monkeypatch.setenv(k, str(v))
    (tmp_path / "work").mkdir()
    monkeypatch.setattr(kr, "BUILD", tmp_path / "build")
    cells = code_cells(kr.build("V2B", "someuser"))
    work, calls = tmp_path / "work", tmp_path / "work" / "ml" / "train" / "calls.log"
    run_cells(cells, 2)  # session 1: Stage 1 and seed 13 succeed, seed 42 crashes
    out = capsys.readouterr().out
    assert out.count("SAVED V2B_text_raw s") == 1
    with zipfile.ZipFile(work / "res_V2B_partial.zip") as z:
        assert any(n.endswith("V2B_text_raw_s13/metrics.json") for n in z.namelist())
    monkeypatch.delenv("FAKE_FAIL_FROM")
    before = len(calls.read_text().splitlines())
    ns = run_cells(cells, 1)  # session 2 (resume), with a fresh partial zip after each seed
    zips = []
    real = ns["make_zip"]
    ns["make_zip"] = lambda name: (zips.append(name), real(name))[1]
    for c in cells[1:]:
        exec(compile(c, "cell", "exec"), ns)
    out = capsys.readouterr().out
    new = calls.read_text().splitlines()[before:]
    assert not any(c.startswith("stage1") for c in new) and new == ["stage2 text_raw s42", "stage2 text_raw s2026"]
    assert "skip, already saved: V2B_text_raw_s13" in out and out.count("SAVED V2B_text_raw s") == 2
    assert zips == ["res_V2B_partial.zip", "res_V2B_partial.zip", "res_V2B.zip"]
    args = (work / "ml" / "train" / "args.log").read_text().splitlines()
    s1 = [a for a in args if a.startswith("stage1")]
    assert len(s1) == 1 and all("stage1" in a.split("init=")[1] for a in args if a.startswith("stage2"))  # every seed starts from Stage 1


def test_schedule_orders_v2_notebooks_with_dhaka_finish_times(capsys):
    import datetime as dt
    start = dt.datetime(2026, 12, 6, 20, 0, tzinfo=kr.DHAKA)
    rows = kr.schedule(start)
    assert [r[0] for r in rows] == ["V2A", "V2B", "V2D"]
    assert all(a[2] <= b[1] for a, b in zip(rows, rows[1:]))  # sequential: each starts after the previous finishes
    b = kr.EST_RUN_MIN["V2B"]
    assert rows[1][2] - rows[1][1] == dt.timedelta(minutes=b["stage1"] + 3 * b["seed"] + b["overhead"])
    assert "Dhaka" in capsys.readouterr().out


def test_v2_size_limits_keep_all_three_seed_checkpoints():
    """PREREG_v2 §3-4: int8 entries are scored as a mean over seeds and ensembles need members, so no v2 seed is pruned."""
    fp16 = {"FacebookAI/xlm-roberta-base": 0.56e9, "FacebookAI/xlm-roberta-large": 1.12e9}
    for mid in ("V2A", "V2B", "V2D"):
        c = kr.config(mid)
        assert len(c["seeds"]) * fp16[c["hf"]] < c["size_limit"], mid
