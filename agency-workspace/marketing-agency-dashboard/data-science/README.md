# MySupport4U Data Science Extension

This module turns the agency's real task execution history into an auditable analytics dataset. It reads the dashboard's JSONL task snapshots (or an owner-exported CSV), deduplicates snapshots by task ID, creates descriptive analytics, and attempts a predictive model only when the real labelled sample is large enough.

## Run
From the repository root:
```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r agency-workspace/marketing-agency-dashboard/data-science/requirements.txt
python agency-workspace/marketing-agency-dashboard/data-science/pipeline.py
```
Set `MYSUPPORT4U_TASKS_JSONL` to the actual task history path if it is not at the dashboard default. Outputs are written to `agency-workspace/marketing-agency-dashboard/data-science/output/`.

## Data integrity
No synthetic rows are created. The pipeline prints row counts and label distribution. It skips model training if there are fewer than 30 labelled tasks or fewer than 5 examples in either outcome class. Metrics are generated from the actual available records and must be copied into the report only after execution. The pipeline also reports a majority-class baseline, stratified cross-validation on the training partition, balanced accuracy and a held-out confusion matrix.

## Target and limitations
The initial prediction target is whether a task completed successfully. The model uses request-time fields only: description length, priority, approval requirement and client-context presence. Assignment and employee counts are retained for descriptive analysis but excluded from prediction because assignments may be created after submission. Final status is the label. This is an operational classification prototype, not a measure of employee quality. Historical data may be sparse, selected, or affected by retries, model/provider outages, prompt changes and human approvals. Results must not be used for employment decisions.

## Prediction service and dashboard
After the pipeline has trained and saved `output/task_success_model.joblib`, the Node dashboard can call `predict.py` for an experimental estimate. The Python executable must be available to the Node process; set `PYTHON_EXECUTABLE` if it is not named `python` (Windows) or `python3` (macOS/Linux). The API validates the task description, priority, assignment counts and boolean context flags before invoking the model.

The protected dashboard page is `/pds-dashboard.html`. Configure four separate environment variables for its role gate:
- `PDS_ADMIN_USER` and `PDS_ADMIN_PASSWORD`
- `PDS_ANALYST_USER` and `PDS_ANALYST_PASSWORD`

Use unique credentials and HTTPS for any hosted access. Do not commit credentials, task ledgers, or the trained model to the public repository. Install the requirements and run the pipeline in the deployment environment before expecting predictions to work there. The dashboard's aggregate report is a demonstration snapshot; regenerate it from the real task ledger before final submission.

Run tests:
```bash
pytest agency-workspace/marketing-agency-dashboard/data-science/tests agency-workspace/marketing-agency-dashboard/tests
```

Prediction estimates are experimental and based on a small, imbalanced historical sample. They are not reliable operational forecasts and must not be used for employee evaluation or other high-impact decisions.
