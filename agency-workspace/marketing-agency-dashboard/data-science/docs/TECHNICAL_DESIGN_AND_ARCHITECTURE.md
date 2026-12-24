# Technical Design and Architecture
## MySupport4U Data Science Extension

**Status:** implementation-based technical description; dataset and project-scope approval remain pending.

## 1. System purpose
The extension provides descriptive analytics over MySupport4U task-execution history and an experimental classifier for the recorded task outcome. It is not a staff-performance measurement system.

## 2. Components and data flow

```mermaid
flowchart TD
    A[MySupport4U task records] --> B[Task snapshot JSONL export]
    A --> C[Google Sheets task ledger]
    B --> D[Python data-science pipeline]
    D --> E[Deduplicate by task ID]
    E --> F[Feature preparation and quality checks]
    F --> G[Descriptive dataset and summary]
    F --> H{Enough labelled examples?}
    H -->|No| I[Record reason; skip training]
    H -->|Yes| J[Train/test split]
    J --> K[Baseline and model comparison]
    K --> L[Evaluation report and model artifact]
    C --> M[Node task-history API]
    M --> N[Protected PDS dashboard]
    G --> N
    L --> N
```

The JSONL snapshot path is the documented input to the Python pipeline. The hosted dashboard task-history table uses a separate Google Sheets ledger. The two sources must not be described as one dataset: the currently displayed evaluation snapshot contains 39 labelled task records, while the live ledger previously showed six records.

## 3. Data preparation
- Read JSONL records and ignore malformed lines.
- Keep records with a task ID.
- Deduplicate by task ID, retaining the latest encountered snapshot.
- Derive the target from final status: Completed = 1; Failed, Partially completed and Blocked = 0.
- Retain unlabelled statuses for descriptive analysis but exclude them from supervised training.
- Parse creation timestamps and count missing values; do not fabricate timestamps.
- Keep assignment and employee counts for descriptive analysis only.

## 4. Predictive feature policy
The current pipeline restricts model inputs to request-time fields:
- Description character count.
- Description word count.
- Priority.
- Approval requirement.
- Client-context presence.

Assignment and employee counts are excluded from model training because assignment may occur after task submission. Specialist results, retry counts and final status are also excluded as predictors. Before final academic use, verify the timestamp and provenance of every field against the approved raw data.

## 5. Model and evaluation design
- Require at least 30 labelled tasks and at least five examples in each outcome class.
- Use a stratified 75/25 training/holdout split with random seed 42.
- Fit preprocessing inside each model pipeline to avoid fitting imputers, scalers or encoders on the holdout set.
- Compare Logistic Regression, Random Forest and HistGradientBoosting with a majority-class baseline.
- Run stratified cross-validation within the training partition only.
- Report accuracy, balanced accuracy, precision, recall, F1, ROC-AUC where defined, and a confusion matrix.
- Calculate permutation importance on the held-out partition.
- Select the prototype model by F1, but interpret it only alongside baseline and other metrics.

## 6. API and security boundaries
The hosted PDS dashboard is protected by separate Admin and Analyst role credentials. The task-history endpoint reads the Google Sheets task ledger and returns privacy-reduced fields such as task ID, timestamp, status, priority, description word count and assignment/employee counts. Credentials and raw task records must not be committed to the public repository. Use HTTPS and unique credentials.

The live task-history endpoint and offline Python training pipeline are distinct data paths. A live ledger summary must not be represented as the source of the historical model evaluation unless the pipeline is explicitly rerun against that exact ledger.

## 7. Known limitations and controls
- The 39-row evaluation sample is small and imbalanced.
- The held-out test partition has only 10 rows.
- The previously recorded selected model predicted every held-out example as successful, had ROC-AUC 0.50 and zero permutation importance for every feature.
- Those results do not demonstrate useful ranking or predictive performance.
- Predictions are not for operational decisions, employee ranking, discipline, hiring or performance appraisal.
- Re-run the pipeline and notebooks on the lecturer-approved dataset before final submission.
- Capture actual local installation, notebook execution and test outputs; repository presence alone is not evidence that these steps were completed.

## 8. Reproducibility
Follow the commands in the data-science README. Keep the approved source data outside the public repository. Record the source, extraction date, row count, label distribution, software versions, random seed and output checksums in the final report.
