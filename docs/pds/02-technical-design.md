# Technical Requirements and System Design

## 1. Architecture overview
The solution extends the existing Node.js MySupport4U dashboard with a separate PDS analytics area. The Python data-science module owns ingestion, cleaning, feature engineering, training, evaluation and prediction. The Node.js server owns HTTP routing, role checks and the browser interface.

## 2. Components
| Component | Responsibility |
|---|---|
| Existing MySupport4U task log | Source of task snapshots; local/private data |
| `pipeline.py` | Load, deduplicate, label, engineer features, train and evaluate |
| `output/` | Generated cleaned dataset, report and trained model (local artifact) |
| `predict.py` | Validate request fields, load model and return a probability/class estimate |
| `pds-auth.mjs` | Authenticate PDS Admin and Analyst accounts |
| Node.js `server.mjs` PDS routes | Serve summary and invoke Python prediction |
| PDS dashboard HTML/CSS/JS | Role-specific Admin/Analyst browser experiences |
| GitHub Actions | Run automated Node and Python checks on the academic branch |

## 3. Technology
- Node.js 20 recommended for the application; existing project declares Node.js 18+.
- Python 3.11 recommended for the data-science module.
- pandas, NumPy, scikit-learn, joblib, matplotlib and pytest are pinned in the data-science requirements file.
- Docker Compose provides a container-based local runtime.
- GitHub Actions runs automated checks on the PDS integration branch.

## 4. Data and feature design
The documented target is binary task outcome:
- 1: completed
- 0: failed, partially completed or blocked

Predictor features in the revised pipeline:
- `description_chars`
- `description_words`
- `priority`
- `requires_approval`
- `has_client_context`

Assignment and employee counts are descriptive fields only and excluded from model training because assignment may occur after task submission. Specialist results and retry counts are execution-time fields and excluded. The final status is the label and is not included as a predictor. Task ID and timestamps support record identity/audit but are not model inputs. Employee names and raw task descriptions are not required as model features.

## 5. Interfaces
### Summary endpoint
- `GET /api/pds/summary`
- Requires valid PDS Admin or Analyst credentials.
- Returns the role and aggregate analysis report.

### Prediction endpoint
- `POST /api/pds/predict`
- Requires valid PDS credentials.
- JSON fields: `description` (1-5000 characters), `priority` (low, medium, high, urgent, unknown), `assignment_count` (0-100), `employee_count` (0-100), `requires_approval` (boolean), `has_client_context` (boolean).
- Invokes the configured Python interpreter and returns predicted outcome, completion probability, model type and a limitations statement.
- Returns an error if the model artifact is absent or the prediction service fails.

## 6. Security and privacy
- PDS credentials are separate from the main dashboard password.
- PDS credentials are limited to the PDS page assets and `/api/pds/*` routes.
- Passwords are environment variables, not source constants.
- Use HTTPS for hosted access; local development may use loopback.
- Raw task data, client profiles, .env files and generated model files must not be committed to the public repository.
- The model is experimental and must not be used for employee evaluation or other high-impact decisions.

## 7. Dataset provenance and validation status
The offline Python pipeline reads task snapshot JSONL, while the hosted task-history page reads a separate Google Sheets ledger. The previously committed model evaluation report is a 39-record historical snapshot and must not be assumed to have been regenerated from the current six-record live ledger. Confirm the approved source and extraction date before final submission. The revised pipeline includes a majority-class baseline and training-only stratified cross-validation; fresh evaluation output is pending successful CI and execution on the approved dataset.

## 8. Deployment assumptions
The Docker configuration expects port 4173 and persistent local-data/model-output mounts. Hosted deployment is not yet approved or verified. Do not deploy this academic branch to the production Render service without explicit review and approval.
