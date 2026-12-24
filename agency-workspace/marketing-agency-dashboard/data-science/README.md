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
No synthetic rows are created. The pipeline prints row counts and label distribution. It skips model training if there are fewer than 30 labelled tasks or fewer than 5 examples in either outcome class. Metrics are generated from the actual available records and must be copied into the report only after execution.

## Target and limitations
The initial prediction target is whether a task completed successfully. Only fields available from the task request are used as predictors. Final status is the label. This is an operational classification prototype, not a measure of employee quality. Historical data may be sparse, selected, or affected by retries, model/provider outages, prompt changes and human approvals. Results must not be used for employment decisions.
