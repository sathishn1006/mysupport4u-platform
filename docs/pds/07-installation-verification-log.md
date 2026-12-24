# Installation and Verification Log

**Project:** MySupport4U PDS Extension  
**Branch:** `pds-final-project-integration`  
**Purpose:** Record actual checks and distinguish verified results from pending release evidence.

## Checks performed

| Check | Result | Evidence / notes |
|---|---|---|
| Local data-science unit tests | PASS | `python -m pytest -q /mnt/data/mysupport4u_pds_work/tests` — 3 passed (current workspace). |
| Repository installation scripts reviewed | REVIEWED | `setup.sh`, `run.sh`, `setup.bat`, and `run.bat` were inspected. They have not yet been executed on a clean Windows/macOS/Linux machine. |
| Docker Compose persistence configuration | CORRECTED | Set `DATA_DIR=/app/local-data` and `PYTHON_EXECUTABLE=/opt/pds-venv/bin/python`; mounted output directory remains persistent. |
| Aggregate report fields | CORRECTED | Removed unsupported zero-valued median fields from the committed aggregate report. |
| Node PDS authentication tests | PASS | Latest GitHub Actions run 51509788659 completed successfully on commit `f87cf974d7267fe50c69c480f869de468381be29`. |
| Full local application startup | NOT VERIFIED | Must be run from the final extracted ZIP. |
| Admin and Analyst browser login | NOT VERIFIED | Must test both roles and unauthorised access in a browser. |
| Prediction endpoint end-to-end | NOT VERIFIED | Requires local model artefact and running Node/Python integration. |
| Docker image build and container startup | NOT VERIFIED | Run `docker compose build` and `docker compose up` on a machine with Docker. |
| Clean-machine installation | NOT VERIFIED | Requires a separate computer or fresh virtual machine and screenshots. |
| Hosted PDS deployment | NOT COMPLETED | Academic branch has not been merged or deployed. |

## Latest test evidence (24 December 2026)\n\n- Local work-package test run: `3 passed` using the current workspace Python environment.\n- GitHub Actions run [51509788659](https://github.com/sathishn1006/mysupport4u-platform/actions/runs/51509788659): successful. The job completed Node PDS authentication tests, installed the pinned Python dependencies, and completed the Python prediction/pipeline tests.\n- Docker CLI is not installed in the current execution environment, so an image build and container startup could not be performed here.\n- Node.js 22.16.0 and Python 3.13.5 are available locally; the GitHub workflow tests with Node.js 20 and Python 3.11.\n\n## Corrective changes

### Docker data persistence

The Compose service now sets:

- `DATA_DIR=/app/local-data`
- `PYTHON_EXECUTABLE=/opt/pds-venv/bin/python`

This aligns the Node application with the mounted local data volume and explicitly selects the Python interpreter installed in the Docker virtual environment.

### Aggregate report accuracy

Removed the fields `median_description_words` and `median_assignments` because the available report did not contain measured values for them. The report now avoids presenting unsupported statistics.

## Required release verification

The following must be completed from the final ZIP, not from an already configured development folder:

1. Extract the ZIP to a new folder.
2. Run the setup script on the target operating system.
3. Configure local credentials using the environment template.
4. Run all six notebooks and the pipeline.
5. Run the Python and Node test suites.
6. Start the server and verify the main dashboard.
7. Verify Admin, Analyst, invalid credentials, and unauthorised routes.
8. Submit a test prediction and confirm the model limitation warning is visible.
9. Build and run the Docker Compose service; restart it and confirm data persistence.
10. Capture screenshots and a screen recording showing the exact commands and results.

Do not change any pending item to PASS until the test has been executed and its evidence retained.
