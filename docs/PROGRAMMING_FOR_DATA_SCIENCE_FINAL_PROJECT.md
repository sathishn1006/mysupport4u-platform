# MySupport4U - Programming for Data Science Final Project
## Project definition
**Title:** Data-Driven Operational Intelligence for MySupport4U AI Marketing Agency.

**Problem:** MySupport4U executes multi-specialist AI tasks. Operators need transparent evidence about workload, task outcomes, task mix and operational reliability. The project analyses recorded task execution history and investigates whether task request characteristics are associated with successful completion.

**Data source:** Actual task snapshots written by the MySupport4U dashboard to `agency-workspace/marketing-agency-dashboard/data/tasks.jsonl`. A separate Google Sheets Task Ledger may be used only after an owner-authorised export. Do not commit client-confidential records or secrets.

**Initial ML question:** Can request-time characteristics help estimate the probability that a task reaches Completed rather than Failed / Partially completed / Blocked? This is exploratory operational decision support, not employee-performance scoring.

## Implemented in this repository
- Python ingestion of task snapshot JSONL with malformed-line handling and latest-snapshot-per-task deduplication.
- Feature table and status analytics output.
- Three candidate classifiers: Logistic Regression, Random Forest and HistGradientBoosting.
- Fixed seed, stratified holdout, classification metrics, confusion matrix and permutation importance.
- Training guard: at least 30 labelled tasks and 5 examples per outcome class; otherwise no model is trained and the reason is recorded.
- Six notebook starting points under `data-science/notebooks/`.

## Mandatory evidence still to produce
1. Obtain written lecturer approval of this project and data source before treating it as approved.
2. Run the pipeline against actual task history and preserve the generated dataset and report. If the minimum sample is not met, gather additional genuine historical records or agree a revised data-science question with the lecturer. Never fabricate rows.
3. Execute notebooks 01-06 top-to-bottom, save outputs and export HTML.
4. Add full data dictionary, missingness and duplicate analysis, EDA interpretations and justified statistical tests.
5. Add robust cross-validation and temporal validation if the data volume/time span supports them; document limitations.
6. Extend the existing application with Admin and Analyst analytics views, prediction interface, model version and audit history. Existing agency dashboard is not by itself proof that these Data Science modules exist.
7. Add secure role-based authentication, database persistence, batch input validation and PDF/CSV report exports if not already implemented.
8. Add automated Python tests, pinned root-level dependencies, Docker, Windows/macOS/Linux scripts and clean-machine test.
9. Complete PRD, TRD, UI/UX, all required diagrams, implementation plan, testing report, full report, slide deck and recording.
10. Capture genuine screenshots and actual metrics from the final local system. Do not claim unperformed tests or deployments.

## Data dictionary (initial analytical extract)
| Field | Type | Meaning |
|---|---|---|
| task_id | string | Stable task identifier |
| created_at | datetime | Task creation timestamp when present |
| status | category | Latest recorded lifecycle status |
| label_success | integer / null | 1 Completed; 0 Failed/Partially completed/Blocked; null otherwise |
| description_chars | integer | Request description length |
| description_words | integer | Request word count |
| assignment_count | integer | Number of approved specialist assignments |
| employee_count | integer | Number of distinct assigned employees |
| priority | category | Recorded priority or unknown |
| requires_approval | boolean | Whether human approval is required |
| has_client_context | boolean | Whether client context was attached |

## Ethics and GDPR
Task descriptions may contain personal or commercially sensitive information. Keep raw records local, minimise collected fields, redact personal identifiers before analysis, restrict access, set retention/deletion rules and document the lawful basis with the data owner. Do not expose individual task text in public dashboards. Do not use model outputs for hiring, firing, discipline or employee ranking. Report sample limitations and bias.

## AI use disclosure
ChatGPT assisted with planning, code scaffolding, debugging and documentation drafts. The student must review, adapt, execute and understand all submitted work, and accurately disclose the assistance used.
