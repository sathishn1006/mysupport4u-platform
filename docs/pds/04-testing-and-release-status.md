# Testing, Release Status and Evidence Register

## 1. Automated checks
A GitHub Actions workflow was added at `.github/workflows/pds-integration-checks.yml`. It runs:
- Node.js PDS role authentication tests.
- Python data-science prediction/pipeline tests with pinned dependencies.

**Recorded CI evidence:** GitHub Actions run [51508944796](https://github.com/sathishn1006/mysupport4u-platform/actions/runs/51508944796) completed successfully on the PDS development branch.

This proves that the configured CI steps passed for that commit. It does not prove that the full integrated server, browser flows, Docker image or clean-machine install works.

## 2. Verification matrix
| Area | Current evidence | Status |
|---|---|---|
| PDS role helper | Node test suite in CI | Passed in CI |
| Prediction validation | pytest suite in CI | Passed in CI |
| Pipeline tests | pytest suite in CI | Passed in CI |
| Integrated Node + Python runtime | Not yet executed end-to-end | Pending |
| Admin browser flow | Not yet manually tested | Pending |
| Analyst prediction browser flow | Not yet manually tested | Pending |
| Docker build and compose startup | Not yet executed | Pending |
| Windows setup scripts | Not yet tested on Windows | Pending |
| macOS/Linux setup scripts | Not yet tested on clean host | Pending |
| Clean-machine installation from final ZIP | No evidence yet | Pending |
| Hosted HTTPS demo | Not deployed/verified | Pending |
| Screen recording and Google Drive link | Must be created by project owner | Pending |

## 3. Release gate
Do not label the final project submission-ready until all pending items that are mandatory in the course guidelines have evidence. Keep production Render and the main Git branch unchanged until a separate deployment review and explicit approval.

## 4. Evidence to capture during final validation
- OS version, Node and Python versions.
- ZIP extraction and setup script execution.
- Dependency installation logs.
- Notebook execution from top to bottom and HTML exports.
- Pipeline report and generated model artifact.
- Passing test outputs.
- Admin login and Admin page screenshot.
- Analyst login and a successful prediction screenshot.
- Invalid login and missing-model error screenshots.
- Docker build and container startup.
- Browser mobile-width screenshot.
- Final Git commit and hosted URL only after deployment is approved.
