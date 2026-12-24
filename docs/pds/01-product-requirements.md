# Product Requirements Document - MySupport4U Task Analytics

**Project:** MySupport4U AI Marketing Agency - Programming for Data Science extension  
**Status:** Academic development branch; implementation and clean-machine verification in progress.

## 1. Problem statement
MySupport4U records work requests and execution outcomes across its AI marketing team. Without a structured analysis process, it is difficult to summarize historical task outcomes consistently or explore whether request-level characteristics are associated with completion. This project adds a reproducible data pipeline, descriptive analytics, an experimental classification model, and role-restricted views to the existing platform.

## 2. Objectives
1. Convert available task history into a deduplicated, documented analytics dataset.
2. Clean and engineer request-time features without using post-submission assignment data or the final outcome as input features.
3. Compare Logistic Regression, Random Forest and HistGradientBoosting using a fixed random seed and a held-out test set.
4. Provide an Admin view for aggregate dataset/model review.
5. Provide an Analyst view for an explicitly experimental task-outcome estimate.
6. Make local setup reproducible with pinned Python dependencies, Node.js instructions and Docker configuration.
7. Protect task-level records and credentials from public source control.

## 3. Intended users and roles
- **Admin:** Reviews aggregate data quality, class distribution and model evaluation. Admin credentials are configured separately.
- **Analyst:** Views the analyst workspace and submits a proposed task to the prediction endpoint. Analyst access does not grant the main agency dashboard.
- **Project maintainer:** Installs dependencies, provides an approved task-history export, runs the pipeline and maintains the model artifact.

## 4. Scope
### In scope
- Task-history ingestion from the platform JSONL log or an owner-provided export.
- Deduplication by task identifier.
- Outcome labelling from terminal task statuses.
- Request-level feature engineering.
- Descriptive summaries and model comparison.
- Role-gated PDS analytics UI and prediction API.
- Tests, installation scripts, environment template and Docker setup.

### Out of scope
- Automated task assignment or execution based on predictions.
- Employee ranking, performance scoring or employment decisions.
- Publishing, advertising spend, customer contact or other external actions.
- Claims that the model establishes causation.
- Public exposure of raw task ledgers, client records, passwords or private model inputs.

## 5. Functional requirements
| ID | Requirement | Acceptance evidence |
|---|---|---|
| FR-01 | Load real task snapshots and handle malformed JSONL lines safely. | Pipeline test and run log |
| FR-02 | Keep the latest record per task ID. | Deduplication test |
| FR-03 | Label completed as 1 and failed/partially completed/blocked as 0. | Label distribution report |
| FR-04 | Train only when there are at least 30 labelled tasks and at least 5 in each class. | Pipeline guard test |
| FR-05 | Compare the three configured classifiers on a stratified holdout. | Analysis report |
| FR-06 | Require separate Admin and Analyst credentials for PDS routes. | Role authentication tests |
| FR-07 | Validate prediction inputs before calling Python. | Prediction validation tests |
| FR-08 | Explain experimental limitations in the UI and output. | UI review |
| FR-09 | Provide local setup and Docker instructions. | Clean-machine test evidence |

## 6. Non-functional requirements
- Reproducibility: fixed seed (42) in the training workflow.
- Security: credentials supplied through environment variables; no secrets in source control.
- Privacy: task-level ledgers and model artifacts excluded from public commits by default.
- Maintainability: Python pipeline separated from Node.js HTTP application.
- Portability: Windows and macOS/Linux scripts plus Docker configuration.
- Transparency: metrics, class counts, assumptions and limitations documented.

## 7. Success criteria and known constraints
The project is considered technically ready only when a clean extraction of the submitted ZIP can be installed and tested using the supplied guide. A successful CI run is not proof of a clean-machine installation or a working hosted demo.

The previously committed evaluation snapshot contains 39 labelled task records: 30 completed and 9 unsuccessful (5 partially completed and 4 failed). Its held-out test set contained 10 records. The historical best F1 score was 0.889 for HistGradientBoosting, but its ROC-AUC was 0.50 and it predicted every held-out record as completed. All recorded permutation importances were 0.0. These are historical results, not fresh results from the revised leakage-controlled pipeline. The model must not be used for operational decisions.
