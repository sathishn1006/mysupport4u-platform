# MySupport4U: Data Science and Application Integration - Final Project Report

**Course:** Programming for Data Science (IN0695-LV)  
**Project:** MySupport4U AI Marketing Agency - Task Outcome Analytics and Role-Based Analytics Dashboard  
**Version:** Working academic project report  
**Status:** Working draft; lecturer approval of the revised project scope and dataset provenance are not yet verified. Current pipeline changes require a fresh CI run and fresh notebook outputs.

> **Academic integrity and evidence note:** This report describes the implementation and evidence currently available in the project workspace. It does not claim that unverified installation, Docker, hosted deployment, or end-to-end demonstrations have passed. The author should review, understand, and amend this report before submission and disclose AI assistance in accordance with the course rules.

## Executive summary

This project extends the MySupport4U AI marketing agency workspace with a data-science workflow for analysing historical task outcomes and presenting aggregate results through a role-protected analytics area. The work combines a reproducible Python pipeline, feature engineering, model training and evaluation, a Node.js application integration, and separate Admin and Analyst access.

The previously committed evaluation snapshot reports **39 unique task records**: 30 completed, 5 partially completed, and 4 failed. This is a historical report snapshot, not evidence that the revised JSONL pipeline has just been rerun. The current pipeline reads task snapshot JSONL, whereas earlier project documentation refers to CSV exports. Confirm the exact approved source file, extraction date, and provenance before treating the 39 rows as the final research dataset.

Three candidate classifiers were evaluated: Logistic Regression, Random Forest, and HistGradientBoosting. HistGradientBoosting had the highest observed F1 score (0.889) on the held-out test split, but the test set contained only 10 records. It predicted every test record as positive, yielding a ROC-AUC of 0.50; permutation importance was zero for all seven engineered features. Consequently, this model is an experimental demonstration of the workflow, **not a dependable predictor and not suitable for operational decisions**.

A separate development branch adds a PDS analytics interface and API to the existing Node.js application. Admin and Analyst credentials are scoped to the PDS routes, rather than replacing the main application's authentication. The Python test import-path error was corrected. GitHub Actions run 51618087565 completed successfully: PDS authentication tests, Python dependency installation, prediction/pipeline tests, and privacy-filtered source archive creation/upload all passed. A separate repository text-format workflow also passed in run 51618087472. The branch has not been merged into the production branch, and no production deployment is claimed.

## 1. Background and problem statement

MySupport4U is an AI-enabled marketing agency workspace in which tasks are assigned to specialist AI employees and their outcomes are recorded. Task histories provide a potential source of structured operational data. However, historical records are not automatically useful for analysis: they must be consolidated, cleaned, labelled, transformed into features, evaluated, and presented in a way that distinguishes observed evidence from uncertain predictions.

The project addresses two related needs:

1. Provide a repeatable data workflow for converting task-history exports into an analysis-ready dataset and evaluating candidate models.
2. Provide a separate analytics interface for authorised users to inspect aggregate model results and submit task descriptions for an experimental outcome estimate.

The project does not attempt to automate staff decisions, guarantee task success, or infer individual employee performance.

## 2. Aim, objectives and scope

### 2.1 Aim

To design and implement a reproducible data-science workflow and a role-separated analytics interface using historical MySupport4U task records.

### 2.2 Objectives

- Import and consolidate the available task-ledger CSV exports.
- Remove duplicate task records and standardise outcome labels.
- Create a documented, reproducible feature-engineering and model-training pipeline.
- Compare multiple classification algorithms using a held-out test split.
- Report evaluation metrics and limitations transparently.
- Integrate a PDS analytics area into the Node.js application without changing production.
- Separate Admin and Analyst access for the PDS routes.
- Provide automated tests and installation documentation.

### 2.3 In scope

- Historical task-ledger analysis.
- Binary outcome modelling for exploratory evaluation.
- Python pipeline and six sequential notebooks.
- Model evaluation and explainability checks.
- PDS Admin and Analyst route protection.
- Aggregate analytics and a task-estimation interface.
- Documentation, tests, and reproducible setup instructions.

### 2.4 Out of scope

- A production-grade predictive service.
- Automated task assignment or employee ranking.
- A relational database; the current implementation is file-based.
- A verified public deployment of the PDS feature.
- Claims that the model generalises to new clients, task categories, or future operating conditions.

## 3. Data source and preparation

### 3.1 Source data

The current Python pipeline reads task snapshot JSONL from the MySupport4U dashboard data directory, or from a path supplied through `MYSUPPORT4U_TASKS_JSONL`. The pipeline deduplicates by task ID and retains the latest encountered snapshot. The hosted task-history dashboard reads a separate Google Sheets ledger. These are distinct data paths and must not be conflated. The exact provenance and approval status of the 39-row evaluation snapshot must be confirmed before final submission. Raw task-level records must not be committed to public GitHub.

### 3.2 Dataset profile

| Measure | Observed value |
|---|---:|
| Unique tasks after consolidation | 39 |
| Completed | 30 |
| Partially completed | 5 |
| Failed | 4 |
| Positive binary labels (completed) | 30 |
| Negative binary labels (partial or failed) | 9 |
| Missing creation timestamps | 0 |

For binary modelling, the target was defined as:

- **1 - Completed**
- **0 - Not completed** (partially completed or failed)

This grouping simplifies the classification task but loses the distinction between partially completed and failed. That limitation should be considered when interpreting model results.

### 3.3 Cleaning and validation

The workflow consolidates the exports, removes duplicate task records, standardises status labels, checks timestamp availability, and produces a cleaned analysis dataset. The training workflow checks minimum data conditions before fitting a model: at least 30 labelled tasks and at least five examples in each target class.

The available data meets those minimum checks, but the dataset remains small and class-imbalanced. Passing a minimum threshold is not evidence that the data is sufficient for a reliable predictive model.

## 4. Methodology

### 4.1 Workflow

1. Load the supplied task-ledger exports.
2. Consolidate records and deduplicate tasks.
3. Standardise task outcomes and create the binary target.
4. Engineer input features from task descriptions and metadata.
5. Split labelled records into training and held-out test data.
6. Fit candidate classifiers using a fixed, reproducible workflow.
7. Evaluate the models with classification metrics and a confusion matrix.
8. Select the candidate with the highest observed F1 score.
9. Save the trained model and analysis outputs locally.
10. Expose aggregate results and a guarded prediction endpoint through the PDS application area.

### 4.2 Engineered features

The revised pipeline restricts predictive inputs to request-time attributes:

- `description_chars`: number of characters in the task description.
- `description_words`: number of words in the task description.
- `priority`: task priority.
- `requires_approval`: approval requirement indicator.
- `has_client_context`: whether client context is present.

Assignment and employee counts remain available for descriptive analysis but are excluded from model training because assignments may be created after task submission. Specialist results, retry counts and final status are also excluded as predictors. Verify the timestamp and provenance of each field against the approved raw data before final submission.

### 4.3 Candidate algorithms

The revised pipeline compares Logistic Regression, Random Forest and HistGradientBoosting against a majority-class baseline. It also reports balanced accuracy and stratified cross-validation within the training partition. A stratified holdout set remains reserved for evaluation. The new implementation has not yet passed its complete CI test run, so fresh metrics must be generated before replacing the historical results below.

## 5. Results

### 5.1 Previously recorded held-out evaluation (historical snapshot)

The previously committed report snapshot used a held-out test set of 10 records. These figures are retained here only to explain the earlier experiment; they are not results from the revised leakage-controlled pipeline.

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Logistic Regression | 0.80 | 1.00 | 0.75 | 0.857 | 0.75 |
| Random Forest | 0.70 | 0.857 | 0.75 | 0.800 | 0.75 |
| HistGradientBoosting | 0.80 | 0.80 | 1.00 | 0.889 | 0.50 |

HistGradientBoosting was selected by F1 score. Its confusion matrix was `[[0, 2], [0, 8]]` under the report's negative-then-positive class ordering. In practical terms, it classified every test record as completed. Its ROC-AUC of 0.50 indicates no demonstrated ranking ability on this test split.

Permutation importance was 0.0 for all seven features in the recorded evaluation. This means the current experiment did not demonstrate useful predictive contribution from these features on the test data.

### 5.2 Interpretation of the historical snapshot

The observed F1 score should not be presented alone. The class imbalance, small test set, all-positive predictions, ROC-AUC of 0.50, and zero permutation importances show that the model's apparent score is not evidence of meaningful predictive performance.

The correct conclusion is that the project demonstrates an end-to-end modelling process and an evaluation discipline, while the current dataset is inadequate for a reliable task-outcome estimator.

### 5.3 Recommended next data-science steps

- Collect substantially more labelled task records across different task types and time periods.
- Preserve three outcome categories rather than collapsing partial and failed outcomes, if sample size allows.
- Review label consistency with a documented labelling guide.
- Use time-aware validation if the intended use is to estimate future task outcomes.
- Compare against a simple majority-class baseline.
- Tune decision thresholds only after sufficient validation data exists.
- Re-run feature-importance analysis on a larger independent test set.
- Monitor drift and recalibrate before any operational use.

## 6. Application design and implementation

### 6.1 Existing application foundation

The project uses the existing MySupport4U Node.js application as its host. The PDS area is added as a distinct route group and static dashboard, while the existing main application remains separate.

### 6.2 Role-based access

The PDS integration defines two roles:

- **Admin:** can access aggregate evaluation information and the administrative model-evaluation area.
- **Analyst:** can access the analytics interface and submit task details to the experimental prediction endpoint.

PDS credentials are configured separately using environment variables:

- `PDS_ADMIN_USER`
- `PDS_ADMIN_PASSWORD`
- `PDS_ANALYST_USER`
- `PDS_ANALYST_PASSWORD`

The PDS credentials are scoped to PDS routes and do not replace the main application's authentication. Secrets must be supplied through local environment configuration and must not be committed to source control.

### 6.3 API endpoints

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/pds/summary` | Returns the aggregate analysis report to an authorised PDS user. |
| GET | `/api/pds/tasks` | Returns a bounded task-data response behind PDS authentication; review whether this endpoint is necessary before release. |
| POST | `/api/pds/predict` | Validates an input payload and invokes the local Python prediction script for an authorised role. |

The prediction endpoint validates task description length, priority, numeric counts, and boolean indicators before invoking the Python process. The model file is generated locally by the data-science pipeline and is not committed to the public repository.

### 6.4 User interface

The responsive PDS dashboard presents aggregate project information and role-dependent sections. The Admin view focuses on model evaluation; the Analyst view provides the experimental task-estimation form. The interface should display the model caveat wherever predictions are shown so that estimates are not mistaken for guaranteed outcomes.

### 6.5 Data storage

The current PDS implementation uses JSON and CSV artefacts generated by the pipeline. A relational database and a formal database schema are not implemented. Therefore, a database ER diagram is not applicable to the current file-based design; the project's logical data entities and file relationships are documented separately.

## 7. Testing and verification status

### 7.1 Automated tests

The project includes Python tests for the pipeline and Node.js tests for PDS authentication and role restrictions. GitHub Actions run 51618087565 completed successfully on commit `bb36782751f54f69b7d7d8bd74621f6a1b3ae550`. It passed the PDS role authentication tests, installed the pinned Python dependencies, passed the prediction and pipeline tests, and built and uploaded a privacy-filtered source archive. The separate no-dashes repository check passed in run 51618087472. These checks do not replace clean-machine installation, notebook execution against approved data, or browser demonstration.

### 7.2 Verification register

| Area | Current evidence | Status |
|---|---|---|
| Data pipeline | Work package generated and validation manifest produced | Completed in local work package |
| Six notebooks | Executed notebooks and HTML exports present in work package | Completed in local work package |
| Model training | Model and evaluation report generated | Completed; exploratory only |
| Python tests | GitHub Actions run 51618087565 | Passed |
| Node PDS authentication tests | GitHub Actions run 51618087565 | Passed |
| PDS dashboard in browser | Static assets and API routes added | Requires manual end-to-end verification |
| Clean-machine installation | Setup and install documentation added | Not yet evidenced |
| Windows setup scripts | Files added | Not yet verified |
| Docker build and compose | Files added | Not yet verified |
| Public hosted PDS deployment | Not deployed | Not completed |
| Admin and Analyst demonstration | UI and route separation implemented | Recording/demo still required |

### 7.3 Release gate

Before submission, perform a clean installation from the final ZIP on a separate environment. Record the operating system and exact versions, run setup, generate the model, start the app, log in with both roles, test authorised and unauthorised routes, submit a prediction, run the tests, and capture screenshots. Do not mark any item as passed until the evidence exists.

## 8. SWOT analysis

| Strengths | Weaknesses |
|---|---|
| Reproducible Python pipeline and sequential notebooks. | Only 39 labelled task records. |
| Real task-history data rather than a synthetic demonstration dataset. | Strong class imbalance: 30 positive versus 9 negative. |
| Multiple candidate models and transparent evaluation. | Selected model predicts every test case as completed. |
| Separate PDS role authentication and dashboard. | Current model has no demonstrated predictive value. |
| Development branch keeps production separate. | Clean installation, Docker and full browser workflow remain to be verified. |

| Opportunities | Threats |
|---|---|
| Collect more consistent historical labels. | Users may over-trust a prediction despite its limitations. |
| Add time-aware validation and a majority baseline. | Changes in task types or workflow may cause data drift. |
| Improve dashboard usability and reporting. | Accidental exposure of task-level or credential data. |
| Add monitoring after model quality is demonstrated. | Environment differences may prevent clean installation. |

## 9. Risk and mitigation register

| Risk | Potential impact | Mitigation |
|---|---|---|
| Small and imbalanced dataset | Misleading performance estimates | Treat model as exploratory; collect more labelled data. |
| Prediction interpreted as certainty | Poor operational decisions | Display limitations and prohibit automated decisions. |
| Credentials exposed | Unauthorised access | Use environment variables, example-only templates, and secret scanning. |
| Raw task records exposed publicly | Confidentiality breach | Keep raw CSV and task-level data out of public GitHub. |
| Local Python environment mismatch | Prediction endpoint failure | Pin dependencies and document Python version and executable configuration. |
| Unverified installation scripts | Lecturer unable to run project | Perform clean-machine installation and capture evidence. |
| Production regression | Existing service disruption | Keep changes on the academic branch; do not merge or deploy without approval. |

## 10. Ethical, privacy and practical impact

The analysis concerns operational task records. Task descriptions may contain client or business context, so raw records should be handled as confidential project data. Public repositories should contain only the minimum aggregate information needed to demonstrate the project.

The model is not suitable for evaluating individual employees, assigning blame, or making employment-related decisions. Its current test results do not demonstrate reliable predictive ability. Any future use should require adequate data, validation, transparency, access controls, and human oversight.

The practical contribution at this stage is a reproducible analytical workflow and a prototype interface, not a proven business forecasting system.

## 11. Future scope

1. Confirm lecturer approval of the revised scope and exact dataset source before further analysis.
2. Retain outcome granularity and investigate multi-class modelling.
3. Add a majority baseline and repeated or time-aware validation.
4. Reassess feature design and model calibration.
5. Add downloadable aggregate reports with privacy controls.
6. Complete clean-machine installation and Docker verification.
7. Complete the Admin and Analyst browser demonstration.
8. Consider a database only if data volume and audit requirements justify it.
9. Deploy the PDS feature only after security, privacy, and release checks are complete.

## 12. Conclusion

The project has produced a consolidated task dataset, a reproducible Python analysis package, six executed notebooks with HTML exports, candidate model evaluations, and a development-branch integration of a role-separated PDS analytics area in the MySupport4U Node.js application.

The results also reveal an important limitation: the current best-F1 model does not demonstrate useful predictive ability on the small held-out sample. The report therefore treats the model as an educational prototype and avoids presenting it as a dependable operational tool.

The remaining submission work is evidence-driven: verify installation from the final ZIP, complete browser testing for both roles, validate the Docker workflow, capture the required screen recording, prepare the presentation, and assemble the final submission pack. The academic branch must remain separate from production until explicitly approved.

## References

The following sources document the principal technologies used. They are technical references, not evidence that a specific feature in this project has passed testing.

1. Python Software Foundation. *Python Documentation*. https://docs.python.org/3/
2. pandas development team. *pandas documentation*. https://pandas.pydata.org/docs/
3. scikit-learn developers. *scikit-learn User Guide*. https://scikit-learn.org/stable/user_guide.html
4. scikit-learn developers. *Model evaluation: quantifying the quality of predictions*. https://scikit-learn.org/stable/modules/model_evaluation.html
5. Node.js contributors. *Node.js Documentation*. https://nodejs.org/docs/latest/api/
6. pytest developers. *pytest documentation*. https://docs.pytest.org/
7. GitHub. *GitHub Actions documentation*. https://docs.github.com/actions
8. Docker. *Docker documentation*. https://docs.docker.com/

## Appendix A - Reproducibility checklist

- [ ] Extract the final submission ZIP into a clean folder.
- [ ] Confirm the documented Python and Node.js versions.
- [ ] Create the virtual environment and install pinned requirements.
- [ ] Copy the example environment file and configure local credentials.
- [ ] Run the six notebooks from first to last.
- [ ] Run the data pipeline and confirm expected output artefacts.
- [ ] Run Python and Node.js tests.
- [ ] Start the application and verify the PDS summary endpoint.
- [ ] Verify Admin access and Analyst access separately.
- [ ] Verify missing and invalid credentials are rejected.
- [ ] Submit a prediction and confirm the warning about model limitations is visible.
- [ ] Build and run the Docker configuration.
- [ ] Capture clean-install screenshots and a full screen recording.
- [ ] Rebuild the ZIP and verify that no secrets or unintended raw data are included.

## Appendix B - AI assistance declaration draft

AI tools were used to assist with planning, code drafting, documentation structure, and language editing. The project data, implementation, test evidence, interpretation, and final submitted content must be reviewed and verified by the student. The student remains responsible for understanding the submitted code and results, checking all claims, and complying with the institution's rules on acknowledgement of AI assistance. Amend this declaration to match the actual work performed and the course's required format.
