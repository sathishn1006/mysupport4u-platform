# Installation and Verification Log

**Project:** MySupport4U PDS Extension  
**Branch:** `pds/academic-compliance-pack`  
**Purpose:** Record actual checks and distinguish verified results from pending release evidence.

## Verified automated checks

| Check | Result | Evidence / notes |
|---|---|---|
| PDS role authentication tests | PASS | GitHub Actions run [51618087565](https://github.com/sathishn1006/mysupport4u-platform/actions/runs/51618087565). |
| Python dependency installation | PASS | Pinned requirements installed on Python 3.11 in the same workflow. |
| Python prediction and pipeline tests | PASS | Same workflow; the test import-path issue was corrected before this successful run. |
| Privacy-filtered source archive build | PASS | Same workflow; archive artifact uploaded. |
| Repository no-dashes text check | PASS | GitHub Actions run [51618087472](https://github.com/sathishn1006/mysupport4u-platform/actions/runs/51618087472). |
| Pipeline execution on lecturer-approved source | NOT VERIFIED | The approved dataset and its provenance must be confirmed. |
| Six notebook execution on approved data | NOT VERIFIED | Notebook files exist; fresh executed outputs and HTML exports are not yet evidenced. |
| Clean-machine installation from final ZIP | NOT VERIFIED | Requires a separate clean environment and captured evidence. |
| Full local application startup | NOT VERIFIED | Must be run from the final extracted ZIP. |
| Admin and Analyst browser login | NOT VERIFIED | Must test both roles and unauthorised access in a browser. |
| Prediction endpoint end-to-end | NOT VERIFIED | Requires a model generated from the approved dataset and a running Node/Python integration. |
| Docker image build and container startup | NOT VERIFIED | Run `docker compose build` and `docker compose up` on a machine with Docker. |
| Hosted PDS deployment | NOT COMPLETED | Academic branch has not been merged or deployed. |

## CI details

- Successful PDS integration workflow: run 51618087565, commit `bb36782751f54f69b7d7d8bd74621f6a1b3ae550`.
- Successful repository text check: run 51618087472, same commit.
- CI tests run Node PDS authentication checks, install pinned Python dependencies, run prediction/pipeline tests, and build/upload a privacy-filtered source archive.
- CI uses Node.js 20 and Python 3.11.
- The CI archive is a source package only. It is not proof of a clean installation, successful browser demonstration, or model quality.

## Corrective changes

### Test import path
The new pipeline test module now adds the data-science directory to Python's import path before importing the pipeline. This resolved the earlier CI collection error.

### Leakage control
The revised pipeline excludes assignment count and employee count from model predictors because these may be generated after task submission. Specialist results, retry counts and final status are also excluded as predictors. Assignment and employee counts remain available for descriptive analysis.

### Archive hygiene
The CI source archive excludes environment files, private task exports, trained model artifacts, generated task-level CSV datasets, Python bytecode caches and pytest caches.

## Required release verification

The following must be completed from the final ZIP, not from an already configured development folder:

1. Extract the ZIP to a new folder.
2. Run the setup script on the target operating system.
3. Configure local credentials using the environment template.
4. Obtain approval for the scope and dataset, then run the pipeline against that exact source.
5. Execute all six notebooks and save outputs.
6. Run the Python and Node test suites.
7. Start the server and verify the PDS summary endpoint.
8. Verify Admin, Analyst, invalid credentials and unauthorised routes.
9. Submit a test prediction and confirm the model limitation warning is visible.
10. Build and run the Docker Compose service; restart it and confirm data persistence.
11. Capture screenshots and a screen recording showing the exact commands and results.
12. Rebuild the ZIP and verify that no secrets or unintended raw data are included.

Do not change any pending item to PASS until the test has been executed and its evidence retained.
