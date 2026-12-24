# MySupport4U PDS Extension — Installation Guide

## Supported environment
- Windows 10/11, macOS, or Linux.
- Node.js 20 LTS (the underlying application requires Node.js 18+).
- Python 3.11 or 3.12 recommended.
- Docker Engine + Docker Compose plugin for container setup.
- Local dashboard port: TCP 4173.

## 1. Extract and configure
Extract the project ZIP to a writable folder. Open a terminal in the extracted repository root.

Windows:
```bat
setup.bat
```

macOS/Linux:
```bash
chmod +x setup.sh run.sh
./setup.sh
```

The setup script creates a Python virtual environment, installs the pinned data-science packages, installs Node dependencies, creates local data storage and copies the environment template to `.env` when needed.

Open `.env` and replace all three PDS account password placeholders and the main dashboard password with unique strong passwords. Keep `.env` private; never commit or share it. The Admin and Analyst accounts must use different usernames and passwords.

## 2. Start the application
Windows: double-click `run.bat` or run it from Command Prompt.
macOS/Linux: `./run.sh`.

Open `http://127.0.0.1:4173` for the main dashboard. Open `http://127.0.0.1:4173/pds-dashboard.html` for the PDS role-specific analytics page. The browser requests credentials when prompted. Use the Admin or Analyst credentials for the PDS page. PDS credentials are limited to the PDS analytics routes and do not grant access to the main agency dashboard.

## 3. Dataset and model setup
The public repository deliberately excludes task ledgers, client profiles, and the trained model. Copy the approved task history JSONL file into `local-data/tasks.jsonl`, or set `MYSUPPORT4U_TASKS_JSONL` to its path in the environment. Confirm you have permission to process the records and remove personal/client information that is not needed.

Activate the Python environment, then run:
```bash
python agency-workspace/marketing-agency-dashboard/data-science/pipeline.py
```
The pipeline writes the cleaned analytics dataset, report and trained model under `agency-workspace/marketing-agency-dashboard/data-science/output/`. The training guard requires at least 30 labelled tasks and at least five examples in each class. If the threshold is not met, no model is created and predictions remain unavailable.

## 4. Docker
Copy `.env.example` to `.env` (or use the setup script first), replace the credentials, then:
```bash
docker compose build
docker compose up -d
docker compose logs -f
```
Open the same local URLs. Stop with `docker compose down`. The compose file mounts `local-data` and the model output directory so records and generated artifacts persist outside the container.

## 5. Verify
| Check | Expected result |
|---|---|
| Main dashboard | Loads at port 4173 with main dashboard credentials |
| PDS page with Admin credentials | Shows Admin workspace and model review section |
| PDS page with Analyst credentials | Shows Analyst workspace and prediction form |
| PDS page with no/invalid PDS credentials | Browser credential prompt or HTTP 401 |
| Python pipeline with approved dataset | Creates analytics report; trains only when threshold is met |
| Prediction with trained model | Returns experimental estimate with limitations |
| Prediction without trained model | Returns a clear model-not-found error |

Run tests from repository root:
```bash
node --test agency-workspace/marketing-agency-dashboard/tests/pds-auth.test.mjs
python -m pytest -q agency-workspace/marketing-agency-dashboard/data-science/tests
```

## 6. Environment variables
See `.env.example`. Required for PDS roles: `PDS_ADMIN_USER`, `PDS_ADMIN_PASSWORD`, `PDS_ANALYST_USER`, `PDS_ANALYST_PASSWORD`. `PYTHON_EXECUTABLE` selects the Python interpreter launched by the Node server. `DATA_DIR` controls the main app's writable data folder. Optional Google Sheets variables are documented in the dashboard README.

## 7. Troubleshooting
- **Port 4173 is busy:** set `PORT=4174` and `AGENCY_DASHBOARD_PORT=4174` in `.env`, then use port 4174 in the browser.
- **Python is not found:** install Python 3.11+, recreate `.venv`, and set `PYTHON_EXECUTABLE` to the full interpreter path.
- **No model file:** add the approved task ledger and run `pipeline.py`; verify the dataset meets the minimum class counts.
- **No task records:** confirm `local-data/tasks.jsonl` exists or set `MYSUPPORT4U_TASKS_JSONL` to the correct JSONL path.
- **PDS login rejected:** check the four PDS credential variables in `.env`, restart the server, and ensure the browser is not reusing an old Basic Auth session.
- **Docker cannot start:** check that Docker Engine is running and that port 4173 is not already allocated.
- **Google Sheets is disconnected:** leave the optional integration variables blank for offline use, or verify the deployed Apps Script URL and shared secret.

## Clean-machine installation evidence
A clean-machine test must be performed on a separate computer or fresh virtual machine by extracting the final ZIP, following only this guide, starting the app, running the notebooks/pipeline/tests, and recording screenshots. This evidence is not yet available and must not be represented as completed until that test is actually performed.
