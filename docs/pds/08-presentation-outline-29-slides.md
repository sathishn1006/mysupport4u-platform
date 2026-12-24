# Programming for Data Science: 29-Slide Presentation Outline

**Project working title:** MySupport4U Task Outcome Analytics and Role-Based Analytics Dashboard  
**Status:** Outline only. Replace placeholders with verified screenshots, notebook outputs and approved dataset evidence. Lecturer approval of the revised scope and data source is still pending.

## Section 1: Context and research framing

1. **Title** - Project title, course, student details as required by the university template.
2. **Agenda** - Problem, data, method, implementation, results, limitations and conclusion.
3. **Project background** - What MySupport4U is and why task-history analytics was explored.
4. **Problem statement** - Fragmented task records and limited visibility into historical outcomes.
5. **Aim and objectives** - State the approved aim and measurable objectives.
6. **Research questions** - What outcomes are recorded? Which request-time fields can be analysed? Does a model outperform a simple baseline?
7. **Scope and approval status** - Clearly show the original proposal scope and revised task-analytics scope. Include lecturer approval evidence only if received.

## Section 2: Dataset and preparation

8. **Data provenance** - Approved source, owner permission, extraction date, period and file format. Do not expose confidential records.
9. **Dataset profile** - Insert freshly generated row counts, status distribution and class counts.
10. **Data quality** - Missing values, duplicate handling, malformed lines and timestamp checks.
11. **Target definition** - Explain Completed = 1 and unsuccessful terminal outcomes = 0, including information lost by combining partial and failed.
12. **Feature design** - Explain request-time fields and why post-submission assignment/execution fields are excluded from prediction.
13. **Exploratory analysis** - Insert actual charts from notebook 03 and explain only observed patterns.

## Section 3: Method and modelling

14. **End-to-end methodology** - Show the six notebook stages and reproducible pipeline.
15. **Preprocessing** - Explain numeric imputation/scaling and categorical imputation/encoding.
16. **Train/test design** - Stratified holdout split, random seed and training-only cross-validation.
17. **Baseline model** - Explain why a majority-class baseline is needed.
18. **Candidate models** - Logistic Regression, Random Forest and HistGradientBoosting; describe the role of each.
19. **Evaluation metrics** - Accuracy, balanced accuracy, precision, recall, F1, ROC-AUC and confusion matrix.
20. **Results comparison** - Insert fresh outputs from the revised pipeline. Never reuse historical metrics without labelling them as historical.
21. **Explainability and error analysis** - Permutation importance, confusion matrix, false positives/negatives and uncertainty.

## Section 4: Application and verification

22. **System architecture** - Insert the Mermaid architecture diagram from the technical design document.
23. **Data flow and storage** - Distinguish the offline JSONL pipeline from the live Google Sheets ledger.
24. **Dashboard and roles** - Insert verified Admin and Analyst screenshots; redact identifiers and private information.
25. **API and security** - Explain protected routes, validation, environment-based credentials and privacy controls.
26. **Testing and reproducibility** - Insert current passing CI run, local tests and clean-install evidence. Do not claim pending checks passed.
27. **Demonstration** - Show installation, pipeline, dashboard login, role restrictions and a sample prediction with the warning visible.

## Section 5: Discussion and close

28. **Limitations, ethics and future work** - Small/imbalanced sample, weak predictive evidence, privacy, GDPR, human oversight and next steps.
29. **Conclusion and references** - Summarise verified contributions, answer the approved research questions, list technical references and invite questions.

## Presenter preparation checklist

- [ ] Obtain lecturer approval of the changed scope and dataset before finalising slides.
- [ ] Regenerate all tables and metrics from the approved dataset using the revised pipeline.
- [ ] Execute notebooks 01-06 in order and save outputs.
- [ ] Capture dashboard screenshots from the actual tested build.
- [ ] Replace every placeholder with genuine evidence or remove the claim.
- [ ] Rehearse a clear explanation of the model's limitations and why it is not operationally reliable.
- [ ] Confirm the required presentation duration and university formatting rules.
