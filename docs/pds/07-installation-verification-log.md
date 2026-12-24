# Installation and Verification Log

**Project:** MySupport4U PDS Extension  
**Branch:** `pds-final-project-integration`  
**Purpose:** Record actual checks and distinguish verified results from pending release evidence.

## Checks performed

| Check | Result | Evidence / notes |
|---|---|---|
| Local data-science unit tests | PASS | `python -m pytest -q /mnt/data/mysupport4u_pds_work/tests` — 3 passed. |
| Repository installation scripts reviewed | REVIEWED | `setup.sh`, `run.sh`, `setup.bat`, and `run.bat` were inspected. They have not yet been executed on a clean Windows/macOS/Linux machine. |
| Docker Compose persistence configuration | CORRECTED | Set `DATA_DIR=/app/local-data` and `PYTHON_EXECUTABLE=/opt/pds-venv/bin/python`; mounted output directory remains persistent. |
| Aggregate report fields | CORRECTED | Removed unsupported zero-valued median fields from the committed aggregate report. |
| Node PDS auth and route tests | CI EVIDENCE EXISTS | A prior GitHub Actions run passed. This does not certify later changes or a full browser test. |
| Full local application startup | NOT VERIFIED | Must be run from the final extracted ZIP. |
| Admin and Analyst browser login | NOT VERIFIED | Must test both roles and unauthorised access in a browser. |
| Prediction endpoint end-to-end | NOT VERIFIED | Requires local model artefact and running Node/Python integration. |
| Docker image build and container startup | NOT VERIFIED | Run `docker compose build` and `docker compose up` on a machine with Docker. |
| Clean-machine installation | NOT VERIFIED | Requires a separate computer or fresh virtual machine and screenshots. |
| Hosted PDS deployment | NOT COMPLETED | Academic branch has not been merged or deployed. |

## Corrective changes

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
