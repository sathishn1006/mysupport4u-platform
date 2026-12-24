# Programming for Data Science — Academic Readiness and Evidence Register

**Project implementation:** MySupport4U task-execution analytics prototype  
**Course:** Programming for Data Science  
**Institution:** Riga Nordic University  
**Status:** Working software prototype; academic submission is not yet complete.

This register distinguishes verified implementation from evidence still required. Do not mark an item complete until the stated evidence exists and has been reviewed.

## 1. Verified implementation

| Requirement area | Current implementation evidence | Status |
|---|---|---|
| Hosted application | PDS dashboard deployed at https://mysupport4u-platform.onrender.com/pds-dashboard.html | Implemented; live access must be rechecked before submission |
| Role separation | Separate PDS Admin and Analyst credentials configured through environment variables | Implemented; capture role-specific access evidence |
| Data pipeline | `data-science/pipeline.py` loads task snapshots, deduplicates by task ID and derives task features | Implemented; rerun from approved source data |
| Notebooks | Six notebooks cover acquisition, cleaning, EDA, feature engineering, training and evaluation | Present; currently no saved execution outputs |
| Model experiments | Logistic Regression, Random Forest and HistGradientBoosting | Implemented |
| Model reporting | Aggregate report records 39 labelled task rows and held-out evaluation metrics | Existing snapshot; regenerate from a verified, approved dataset |
| Live operational ledger | Dashboard reads six Google Sheets task records separately from the 39-row evaluation dataset | Implemented; do not combine these populations |
| Automated checks | PDS integration GitHub Actions run succeeded on commit `924febe08dcbd89ec2f7f9eadb8034aaaebaef31` | Verified for that commit |
| Local installation guide | Root `INSTALL.md`, setup scripts and Docker configuration are present | Present; clean-machine test still required |
| Dependency declaration | `data-science/requirements.txt` | Present; record exact installed versions in final report |

## 2. Important interpretation of current model results

The current evaluation snapshot reports:

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Logistic Regression | 0.80 | 1.00 | 0.75 | 0.86 | 0.75 |
| Random Forest | 0.70 | 0.86 | 0.75 | 0.80 | 0.75 |
| HistGradientBoosting | 0.80 | 0.80 | 1.00 | 0.89 | 0.50 |

HistGradientBoosting was selected by held-out F1 in this exploratory snapshot. However, the model predicted every held-out example as successful, its ROC-AUC was 0.50, and the recorded permutation importances were all zero. These results do **not** establish useful predictive discrimination or explainability. Do not describe this model as production-ready or use its predictions to make operational or personnel decisions.

The dataset is small (39 labelled task rows in the evaluation snapshot). A single 25% holdout split is highly sensitive to individual observations. A defensible next experiment should use a simple majority-class baseline and repeated stratified cross-validation where class counts permit; report mean and standard deviation, retain a final untouched test set if enough data exists, and explicitly state when sample size prevents robust validation.

## 3. Dataset provenance — mandatory before final report

The current pipeline's notebook describes a MySupport4U dashboard task-snapshot JSONL source. The live Google Sheets ledger is a separate operational source containing six records at the last verification. These sources must not be presented as one dataset.

Complete and attach the following evidence:
- [ ] Exact dataset name and business owner / source system.
- [ ] Written permission or lecturer approval to use the task-history data for this academic purpose.
- [ ] Exact source path or export method; extraction date and time.
- [ ] Original file preserved unchanged; SHA-256 checksum recorded.
- [ ] Number of files, rows before deduplication, unique task IDs after deduplication, columns and file size.
- [ ] Data dictionary with field definitions, data types, missing-value percentages and allowed values.
- [ ] Personal/client information review and documented minimisation or anonymisation.
- [ ] Licence / lawful basis and retention approach.
- [ ] Explanation of how the current task-execution problem relates to the approved project proposal.

**Approval warning:** The existing mini-project proposal describes marketing campaign analytics and lead prioritisation using a public marketing-response dataset. The implemented model instead predicts task completion status from task-execution records. This is a material change in domain, data source and target. The revised scope in `REVISED_PROJECT_SCOPE_FOR_LECTURER_APPROVAL.md` is a request for approval, not proof of approval.

## 4. Academic deliverables register

### Project report (Part A)
- [ ] Cover page with confirmed programme, student ID, faculty, semester and submission date.
- [ ] Abstract based on final verified dataset and measured results.
- [ ] Introduction, problem statement and measurable objectives.
- [ ] Literature review with real cited sources and comparison of existing approaches.
- [ ] Scope, constraints and limitations.
- [ ] Approved proposal and dataset-approval evidence.

### Product and technical documentation (Parts B–C)
- [ ] PRD: at least two personas, user stories, numbered functional/data/non-functional requirements, MoSCoW priorities and KPIs.
- [ ] TRD: frontend, responsive/mobile behaviour, backend APIs, Python/library versions, database/storage, cloud deployment, local environment and integrations.
- [ ] API inventory checked against actual server routes and response schemas.
- [ ] Environment-variable register that identifies secrets without publishing secret values.

### Data science and ML (Part D)
- [ ] Dataset description and complete data dictionary.
- [ ] Reproducible ingestion, validation and data versioning.
- [ ] Missingness, duplicate and outlier analysis with justified treatment.
- [ ] Before/after cleaning summary.
- [ ] EDA charts with written interpretation under every chart.
- [ ] Feature engineering rationale and final feature list.
- [ ] Baseline plus at least three algorithms where the data supports comparison.
- [ ] Hyperparameter strategy and cross-validation where feasible.
- [ ] Held-out metrics, confusion matrix, ROC/PR curves as appropriate, error analysis and overfit check.
- [ ] Explainability analysis; explain zero/unstable importance honestly.
- [ ] Ethics, privacy, bias, fairness and responsible-use limitations.
- [ ] Fixed seeds, pinned packages, end-to-end command, unit tests and notebook outputs.

### Design, flow and architecture (Parts E–G)
- [ ] Sitemap and wireframes for all implemented pages.
- [ ] Responsive desktop/tablet/mobile evidence.
- [ ] Admin and Analyst journeys, login/logout and error paths.
- [ ] Data ingestion, training, prediction and report-export flows.
- [ ] System architecture and pipeline diagrams.
- [ ] DFD Level 0 and Level 1, ER diagram and database schema (or explicit explanation if no relational database is used).
- [ ] Use-case, class, role-permission, sequence, activity, component, deployment and API diagrams.
- [ ] Written explanation under each diagram.

### Implementation, testing and operations (Parts H–K)
- [ ] Implementation plan and actual milestone history.
- [ ] Testing strategy, test cases, actual results and defect log.
- [ ] Full dependency/version inventory and reproducible configuration.
- [ ] Local install guide for Windows and macOS/Linux.
- [ ] Setup/run scripts and Docker Compose verified from a clean environment.
- [ ] Dataset checksum, data setup and expected-result verification.
- [ ] Five real troubleshooting cases documented.
- [ ] Clean-machine installation evidence with screenshots.
- [ ] Screenshots of successful tests, app roles, dashboard and model outputs.

### Presentation and final package (Parts L onward)
- [ ] 29-slide presentation following the lecturer's exact slide order.
- [ ] PPTX and PDF versions.
- [ ] Slide numbers and required student identification on each slide.
- [ ] Project screenshots, charts and diagrams from the actual implementation.
- [ ] Screen recording: presentation, clean installation and full demonstration.
- [ ] Google Drive evidence link and access test.
- [ ] One complete ZIP with source, data permitted for submission, model artifacts, docs, screenshots and setup material.
- [ ] Credentials/access document delivered securely and separately from public source control.

## 5. Safe release rules

1. Never commit `.env`, passwords, API keys, client records or private task exports.
2. Do not include private operational data in a public ZIP. Provide a permission-cleared, anonymised dataset or a documented safe sample.
3. Do not claim lecturer approval unless written evidence is available.
4. Do not claim notebook execution, cross-validation, clean-machine installation, screenshots or recording until completed.
5. The academic package must be reviewed and understood by the student. The lecturer's guidelines require original work and prohibit submitting unreviewed AI-generated copy.
