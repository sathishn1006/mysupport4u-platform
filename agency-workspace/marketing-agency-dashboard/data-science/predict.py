"""Serve predictions from the trained scikit-learn pipeline over JSON stdin/stdout."""
from __future__ import annotations
import json, sys
from pathlib import Path
import joblib

HERE = Path(__file__).resolve().parent
MODEL = HERE / "output" / "task_success_model.joblib"
FEATURES = ["description_chars", "description_words", "assignment_count", "employee_count", "priority", "requires_approval", "has_client_context"]

def main():
    if not MODEL.exists():
        raise FileNotFoundError("Trained model not found. Run pipeline.py first.")
    payload = json.load(sys.stdin)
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
    row = {
        "description_chars": len(description),
        "description_words": len(description.split()),
        "assignment_count": assignments,
        "employee_count": employees,
        "priority": priority,
        "requires_approval": int(bool(approval)),
        "has_client_context": int(bool(client))
    }
    model = joblib.load(MODEL)
    probability = float(model.predict_proba([{k: row[k] for k in FEATURES}])[0][1])
    predicted = int(model.predict([{k: row[k] for k in FEATURES}])[0])
    print(json.dumps({
        "predicted_outcome": "completed" if predicted == 1 else "unsuccessful",
        "completion_probability": round(probability, 4),
        "model_type": type(model.named_steps["model"]).__name__,
        "interpretation": "Experimental estimate based on a small historical dataset; do not use as the sole basis for operational decisions."
    }))

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)
