import numpy as np
import pytest

from ml.train import v2_final as vf


def test_test_v2_refuses_a_second_run(tmp_path, monkeypatch):
    marker = tmp_path / "opened.json"
    marker.write_text("{}")
    monkeypatch.setattr(vf, "OPENED", marker)
    with pytest.raises(SystemExit, match="refusing"):
        vf.test(dry=False)


def test_temperature_scaling_keeps_argmax_and_t1_is_identity():
    p = np.array([[0.7, 0.2, 0.1], [0.1, 0.3, 0.6]])
    assert np.allclose(vf.scale(p, 1.0), p)
    cooled = vf.scale(p, 0.7)
    assert (cooled.argmax(1) == p.argmax(1)).all() and (cooled.max(1) > p.max(1)).all()
