# PDS Demonstration and Evidence Capture Plan

Use this checklist while recording the actual application. Do not use mock screenshots or simulated results as proof of completed functionality.

## A. Hosted application
1. Open https://mysupport4u-platform.onrender.com/pds-dashboard.html.
2. Capture the Admin authentication prompt and successful Admin dashboard access.
3. Capture the Analyst authentication and successful Analyst dashboard access.
4. Verify that an unauthenticated request is rejected.
5. Capture dataset evaluation and clearly identify the 39-row historical model dataset.
6. Capture Task History and clearly identify the six-record live Google Sheets ledger as a separate source.
7. Capture CSV export and verify that the downloaded content contains only intended, privacy-safe fields.
8. Capture the dashboard's limitations notice and model metrics.

## B. Local reproducibility
1. Extract the final ZIP into a new folder or clean virtual machine.
2. Follow only the submitted INSTALL guide.
3. Record OS version, Python version, Node version and Docker version if used.
4. Run setup scripts and capture successful dependency installation.
5. Configure local credentials using a private `.env` file; never show secret values in screenshots.
6. Add the permission-cleared dataset to the documented location.
7. Run the pipeline from the documented command.
8. Execute notebooks 01-06 from top to bottom and save outputs.
9. Run Python and Node tests; capture complete test output and exit code.
10. Start the application and verify Admin and Analyst access locally.
11. Compare local metrics with the report; explain any differences caused by dataset versioning.

## C. Presentation recording sequence
1. State the project problem and approved scope.
2. Explain dataset origin, permission, size, target and limitations.
3. Demonstrate data acquisition, cleaning, EDA and feature engineering.
4. Explain the baseline and model comparison.
5. Explain why the current model result is exploratory and why ROC-AUC / feature importance matter.
6. Demonstrate Admin and Analyst dashboards.
7. Show the local installation and test run.
8. Explain privacy, responsible use, limitations and future improvements.

## D. Evidence file naming

Use descriptive names and include dates:
- `01_hosted_admin_login.png`
- `02_hosted_admin_dashboard.png`
- `03_hosted_analyst_dashboard.png`
- `04_dataset_provenance.png`
- `05_eda_status_distribution.png`
- `06_eda_task_volume.png`
- `07_model_comparison.png`
- `08_confusion_matrix.png`
- `09_test_results.png`
- `10_clean_install_setup.png`
- `11_local_application.png`
- `12_csv_export_validation.png`

## E. Final quality gate

The project is not ready for final submission until:
- lecturer approval for the revised scope and dataset is attached;
- all notebooks have executed with meaningful outputs;
- data provenance, licence/permission and privacy review are complete;
- baseline and validation are defensible for the available sample;
- the report metrics match a reproducible run;
- required diagrams, UI evidence, installation evidence and tests are included;
- the 29-slide deck exists in PPTX and PDF;
- the screen recording and complete ZIP have been checked.
