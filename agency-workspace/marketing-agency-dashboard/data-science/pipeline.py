"""Reproducible analytics pipeline for real MySupport4U task history."""
from __future__ import annotations

import json
import os
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, balanced_accuracy_score, confusion_matrix,
    precision_recall_fscore_support, roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
SEED = 42
DASH = Path(__file__).resolve().parents[1]
DEFAULT_LOG = DASH / "data" / "tasks.jsonl"
SUCCESS = {"completed"}
FAILURE = {"failed", "partially completed", "blocked"}

# These fields are available from the task request, before assignment/execution.
# Assignment and employee counts are retained for descriptive analysis only:
# they can be created or changed after a task is submitted and may leak outcome information.
MODEL_NUMERIC = ["description_chars", "description_words", "requires_approval", "has_client_context"]
MODEL_CATEGORICAL = ["priority"]
MODEL_FEATURES = MODEL_NUMERIC + MODEL_CATEGORICAL


def read_jsonl(path: Path) -> list[dict]:
    rows = []
    if not path.exists():
        return rows
    for line in path.read_text(encoding="utf-8").splitlines():
        try:
            item = json.loads(line)
            if isinstance(item, dict) and item.get("id"):
                rows.append(item)
        except json.JSONDecodeError:
            continue
    return rows


def load_tasks() -> pd.DataFrame:
    path = Path(os.environ.get("MYSUPPORT4U_TASKS_JSONL", str(DEFAULT_LOG)))
    rows = read_jsonl(path)
    if not rows:
        raise SystemExit(
            f"No real task snapshots found at {path}. Export actual task history "
            "or set MYSUPPORT4U_TASKS_JSONL."
        )
    latest = {}
    for row in rows:
        latest[str(row["id"])] = row
    records = []
    for task in latest.values():
        status = str(task.get("status") or task.get("executionStatus") or "").strip().lower()
        label = 1 if status in SUCCESS else (0 if status in FAILURE else None)
        assignments = task.get("assignments") if isinstance(task.get("assignments"), list) else []
        description = str(task.get("description") or task.get("title") or "")
        records.append({
            "task_id": str(task["id"]),
            "created_at": task.get("createdAt") or task.get("created_at") or "",
            "status": status,
            "label_success": label,
            "description_chars": len(description),
            "description_words": len(description.split()),
            "assignment_count": len(assignments),
            "employee_count": len({
                str(a.get("employeeSlug") or a.get("employeeName") or "")
                for a in assignments if isinstance(a, dict)
            }),
            "priority": str(task.get("priority") or "unknown").lower(),
            "requires_approval": int(bool(task.get("requiresApproval"))),
            "has_client_context": int(bool(task.get("clientProfileId") or task.get("clientContext"))),
        })
    df = pd.DataFrame(records).drop_duplicates("task_id", keep="last")
    df["created_at"] = pd.to_datetime(df["created_at"], errors="coerce", utc=True)
    return df


def _metrics(y_true, prediction, probability=None) -> dict:
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, prediction, average="binary", zero_division=0
    )
    auc = None
    if probability is not None and len(set(y_true)) == 2:
        auc = float(roc_auc_score(y_true, probability))
    return {
        "accuracy": float(accuracy_score(y_true, prediction)),
        "balanced_accuracy": float(balanced_accuracy_score(y_true, prediction)),
        "precision": float(precision),
        "recall": float(recall),
        "f1": float(f1),
        "roc_auc": auc,
        "confusion_matrix": confusion_matrix(y_true, prediction, labels=[0, 1]).tolist(),
    }


def train_if_ready(df: pd.DataFrame) -> dict:
    labelled = df[df.label_success.notna()].copy()
    counts = labelled.label_success.value_counts().to_dict()
    report = {
        "labelled_tasks": int(len(labelled)),
        "class_counts": {str(k): int(v) for k, v in counts.items()},
        "trained": False,
        "features": MODEL_FEATURES,
        "excluded_from_model": [
            "assignment_count: assignment may happen after task submission",
            "employee_count: assignment may happen after task submission",
            "specialist_results and retry_count: execution-time fields",
            "final status: used only as the target label",
        ],
    }
    if len(labelled) < 30 or len(counts) < 2 or min(counts.values()) < 5:
        report["reason"] = (
            "Insufficient real labelled history: need at least 30 labelled tasks "
            "and at least 5 examples in each outcome class. No model was trained."
        )
        return report

    X = labelled[MODEL_FEATURES]
    y = labelled.label_success.astype(int)
    prep = ColumnTransformer([
        ("num", Pipeline([
            ("impute", SimpleImputer(strategy="median")),
            ("scale", StandardScaler()),
        ]), MODEL_NUMERIC),
        ("cat", Pipeline([
            ("impute", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore")),
        ]), MODEL_CATEGORICAL),
    ])
    models = {
        "Logistic Regression": LogisticRegression(
            max_iter=1000, class_weight="balanced", random_state=SEED
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=200, min_samples_leaf=2,
            class_weight="balanced", random_state=SEED
        ),
        "HistGradientBoosting": HistGradientBoostingClassifier(
            max_iter=120, random_state=SEED
        ),
    }
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=SEED, stratify=y
    )

    baseline = DummyClassifier(strategy="most_frequent")
    baseline.fit(X_train, y_train)
    baseline_prediction = baseline.predict(X_test)
    results = {
        "Majority-class baseline": _metrics(y_test, baseline_prediction)
    }
    fitted = {}
    cv_splits = min(5, int(y_train.value_counts().min()))
    cv_summary = {}
    for name, estimator in models.items():
        pipe = Pipeline([("prep", prep), ("model", estimator)])
        pipe.fit(X_train, y_train)
        prediction = pipe.predict(X_test)
        probability = pipe.predict_proba(X_test)[:, 1] if hasattr(pipe, "predict_proba") else None
        results[name] = _metrics(y_test, prediction, probability)
        fitted[name] = pipe
        if cv_splits >= 2:
            cv = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=SEED)
            scores = cross_validate(
                Pipeline([("prep", prep), ("model", estimator)]),
                X_train, y_train, cv=cv,
                scoring={"f1": "f1", "balanced_accuracy": "balanced_accuracy"},
                error_score="raise",
            )
            cv_summary[name] = {
                "folds": cv_splits,
                "f1_mean": float(scores["test_f1"].mean()),
                "f1_std": float(scores["test_f1"].std()),
                "balanced_accuracy_mean": float(scores["test_balanced_accuracy"].mean()),
                "balanced_accuracy_std": float(scores["test_balanced_accuracy"].std()),
                "scope": "training partition only; held-out test partition remains untouched",
            }

    best = max(models, key=lambda name: results[name]["f1"])
    OUT.mkdir(parents=True, exist_ok=True)
    joblib.dump(fitted[best], OUT / "task_success_model.joblib")
    report.update({
        "trained": True,
        "target": "1=Completed, 0=Failed/Partially completed/Blocked",
        "test_rows": int(len(y_test)),
        "models": results,
        "cross_validation_on_training_partition": cv_summary,
        "selected_model_by_f1": best,
        "selection_note": (
            "F1 selection is exploratory on a small dataset. Compare against the "
            "majority-class baseline and inspect balanced accuracy, ROC-AUC and "
            "confusion matrices before interpreting performance."
        ),
    })
    try:
        importance = permutation_importance(
            fitted[best], X_test, y_test, n_repeats=10,
            random_state=SEED, scoring="f1"
        )
        report["permutation_importance"] = {
            feature: float(value)
            for feature, value in zip(MODEL_FEATURES, importance.importances_mean)
        }
    except Exception as exc:
        report["permutation_importance_error"] = str(exc)
    return report


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    df = load_tasks()
    df.to_csv(OUT / "task_analytics_dataset.csv", index=False)
    summary = {
        "total_unique_tasks": int(len(df)),
        "status_counts": {
            str(k): int(v) for k, v in df.status.value_counts(dropna=False).items()
        },
        "missing_created_at": int(df.created_at.isna().sum()),
        "median_description_words": float(df.description_words.median()),
        "median_assignments": float(df.assignment_count.median()),
    }
    result = {"dataset_summary": summary, "model_evaluation": train_if_ready(df)}
    (OUT / "analysis_report.json").write_text(
        json.dumps(result, indent=2, default=str), encoding="utf-8"
    )
    print(json.dumps(result, indent=2, default=str))


if __name__ == "__main__":
    main()
