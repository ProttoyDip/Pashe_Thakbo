"""Every generated Kaggle notebook must be valid Python with no JSON literals (false/true/null)."""
import ast
import io
import json
import tokenize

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
    assert len(cells) == 3
    for i, src in enumerate(cells):
        compile(src, f"{mid}_cell{i}", "exec")
        ast.parse(src)
        names = {t.string for t in tokenize.generate_tokens(io.StringIO(src).readline) if t.type == tokenize.NAME}
        assert not names & {"false", "true", "null"}, f"JSON literal in {mid} cell {i}"
    assert cells[-1].rstrip().endswith('print(f"DONE {MID} {size_mb:.0f}")')
    assert "res_{MID}.zip" in cells[-1]


@pytest.mark.parametrize("mid", sorted(kr.MODELS))
def test_embedded_config_is_python(mid, tmp_path, monkeypatch):
    monkeypatch.setattr(kr, "BUILD", tmp_path)
    d = kr.build(mid, "someuser", seeds=[42])
    line = next(l for l in code_cells(d)[0].splitlines() if l.startswith("CFG = "))
    ns = {}
    exec(line, ns)
    hf, inputs, ablation = kr.MODELS[mid]
    assert ns["CFG"] == {"id": mid, "hf": hf, "inputs": inputs, "ablation": ablation, "seeds": [42]}
    meta = json.loads((d / "kernel-metadata.json").read_text())
    assert meta["kernel_type"] == "notebook" and meta["code_file"] == "train_kernel.ipynb"
    assert meta["enable_gpu"] and meta["enable_internet"]
    assert meta["dataset_sources"] == ["someuser/pashe-thakbo-processed"]


def test_old_json_embedding_would_be_caught():
    src = "CFG = " + json.dumps({"ablation": False})
    names = {t.string for t in tokenize.generate_tokens(io.StringIO(src).readline) if t.type == tokenize.NAME}
    assert "false" in names
