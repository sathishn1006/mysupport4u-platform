from pathlib import Path
import sys
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import predict

class FakeModel:
    named_steps = {"model": type("DemoClassifier", (), {})()}
    def predict_proba(self, rows):
        assert len(rows) == 1
        return [[0.2, 0.8]]
    def predict(self, rows):
        return [1]

def test_valid_payload_returns_probability(monkeypatch, tmp_path):
    model_path = tmp_path / "model.joblib"
    model_path.write_bytes(b"fixture")
    monkeypatch.setattr(predict.joblib, "load", lambda _: FakeModel())
    result = predict.predict({
        "description": "Prepare a weekly campaign report",
        "priority": "high",
        "assignment_count": 2,
        "employee_count": 2,
        "requires_approval": True,
        "has_client_context": False
    }, model_path)
    assert result["predicted_outcome"] == "completed"
    assert result["completion_probability"] == 0.8
    assert result["model_type"] == "DemoClassifier"

@pytest.mark.parametrize("payload", [
    {},
    {"description": "   "},
    {"description": "x", "priority": "critical"},
    {"description": "x", "assignment_count": -1},
    {"description": "x", "employee_count": 101},
    {"description": "x", "requires_approval": "yes"},
])
def test_invalid_payload_is_rejected(monkeypatch, tmp_path, payload):
    model_path = tmp_path / "model.joblib"
    model_path.write_bytes(b"fixture")
    with pytest.raises(ValueError):
        predict.predict(payload, model_path)

def test_missing_model_is_reported(tmp_path):
    with pytest.raises(FileNotFoundError):
        predict.predict({"description": "Prepare report"}, tmp_path / "missing.joblib")
