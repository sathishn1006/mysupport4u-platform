"""Validated prediction helper and JSON stdin/stdout adapter."""
from __future__ import annotations
import json, sys
from pathlib import Path
import joblib
import pandas as pd

HERE = Path(__file__).resolve().parent
MODEL = HERE / "output" / "task_success_model.joblib"
FEATURES = ["description_chars", "description_words", "assignment_count", "employee_count", "priority", "requires_approval", "has_client_context"]

def predict(payload: dict, model_path: Path = MODEL) -> dict:
    if not model_path.exists():
        raise FileNotFoundError("Trained model not found. Run pipeline.py first.")
    if not isinstance(payload, dict):
        raise ValueError("Request body must be a JSON object.")
    description = str(payload.get("description", "")).strip()
    if not description or len(description) > 5000:
        raise ValueError("Description is required and must be 1–5000 characters.")
    priority = str(payload.get("priority", "unknown")).strip().lower()
    if priority not in {"low", "medium", "high", "urgent", "unknown"}:
        raise ValueError("Priority must be low, medium, high, urgent, or unknown.")
    assignments = payload.get("assignment_count", 1)
    employees = payload.get("employee_count", assignments)
    approval = payload.get("requires_approval", False)
    client = payload.get("has_client_context", False)
    for name, value in (("assignment_count", assignments), ("employee_count", employees)):
        if isinstance(value, bool) or not isinstance(value, int) or value < 0 or value > 100:
            raise ValueError(f"{name} must be an integer from 0 to 100.")
    for name, value in (("requires_approval", approval), ("has_client_context", client)):
        if not isinstance(value, bool):
            raise ValueError(f"{name} must be true or false.")
    row = {
        "description_chars": len(description),
        "description_words": len(description.split()),
        "assignment_count": assignments,
        "employee_count": employees,
        "priority": priority,
        "requires_approval": int(approval),
        "has_client_context": int(client)
    }
    model = joblib.load(model_path)
    features = {key: row[key] for key in FEATURES}
    probability = float(model.predict_proba(pd.DataFrame([features]))[0][1])
    predicted = int(model.predict(pd.DataFrame([features]))[0])
    return {
        "predicted_outcome": "completed" if predicted == 1 else "unsuccessful",
        "completion_probability": round(probability, 4),
        "model_type": type(model.named_steps["model"]).__name__,
        "interpretation": "Experimental estimate based on a small historical dataset; do not use as the sole basis for operational decisions."
    }

def main():
    try:
        print(json.dumps(predict(json.load(sys.stdin))))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)

if __name__ == "__main__":
    main()
