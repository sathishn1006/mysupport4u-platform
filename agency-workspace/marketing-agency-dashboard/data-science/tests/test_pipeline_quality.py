"""Software tests only: fixtures below are synthetic and are never project/model evidence."""
import json
from pathlib import Path

import pandas as pd
import sys

DATA_SCIENCE_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(DATA_SCIENCE_DIR))

from pipeline import MODEL_FEATURES, load_tasks, train_if_ready


def test_model_features_exclude_post_assignment_counts():
    assert "assignment_count" not in MODEL_FEATURES
    assert "employee_count" not in MODEL_FEATURES
    assert "specialist_count" not in MODEL_FEATURES
    assert "retry_count" not in MODEL_FEATURES


def test_load_tasks_deduplicates_and_keeps_latest_snapshot(tmp_path, monkeypatch):
    source = tmp_path / "tasks.jsonl"
    rows = [
        {"id": "a", "status": "failed", "description": "first version"},
        {"id": "a", "status": "completed", "description": "latest version",
         "createdAt": "2026-01-02T10:00:00Z", "priority": "high"},
        {"id": "b", "status": "blocked", "description": "second task"},
    ]
    source.write_text("\n".join(json.dumps(row) for row in rows), encoding="utf-8")
    monkeypatch.setenv("MYSUPPORT4U_TASKS_JSONL", str(source))

    df = load_tasks()

    assert len(df) == 2
    latest = df.loc[df.task_id == "a"].iloc[0]
    assert latest.status == "completed"
    assert latest.description_words == 2
    assert latest.label_success == 1


def test_training_guard_does_not_train_small_sample():
    df = pd.DataFrame({
        "label_success": [1, 1, 0, None],
        "description_chars": [10, 20, 15, 5],
        "description_words": [2, 3, 2, 1],
        "priority": ["normal"] * 4,
        "requires_approval": [0] * 4,
        "has_client_context": [0] * 4,
    })

    result = train_if_ready(df)

    assert result["trained"] is False
    assert "at least 30" in result["reason"]


def test_model_report_compares_baseline_and_cross_validation(tmp_path, monkeypatch):
    # Synthetic fixture validates software behavior only; it is not used as research data.
    import pipeline
    monkeypatch.setattr(pipeline, "OUT", tmp_path)
    rows = []
    for index in range(48):
        success = 1 if index % 4 else 0
        rows.append({
            "label_success": success,
            "description_chars": 80 + index * 3 + success * 10,
            "description_words": 12 + index % 9 + success * 2,
            "priority": ["normal", "high", "low"][index % 3],
            "requires_approval": index % 2,
            "has_client_context": (index // 2) % 2,
            "assignment_count": index % 4,
            "employee_count": index % 3,
        })
    result = train_if_ready(pd.DataFrame(rows))

    assert result["trained"] is True
    assert "Majority-class baseline" in result["models"]
    assert result["test_rows"] > 0
    assert result["cross_validation_on_training_partition"]
    assert (tmp_path / "task_success_model.joblib").exists()
