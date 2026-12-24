# Data Science Design and Methodology

## 1. Research question
Can request-level attributes from the available MySupport4U task history provide a useful exploratory estimate of whether a task will be completed?

This is a predictive exploration, not a causal study and not a measurement of employee quality.

## 2. Data source and preparation
The source is task execution history exported from MySupport4U. The pipeline reads JSONL task snapshots, retains the latest snapshot per task identifier and ignores malformed JSON lines. It derives the target from final status and parses timestamps for descriptive checks.

Current validated snapshot:
- Unique labelled tasks: 39
- Completed: 30
- Partially completed: 5
- Failed: 4
- Positive class: 30
- Negative class: 9
- Held-out test rows: 10

The dataset is small and imbalanced. It is not representative evidence of all future tasks.

## 3. Feature engineering
The pipeline uses request-level length, word count, assignment count, employee count, priority, approval requirement and client-context presence. The target label is derived from the terminal status. Identifiers, names and the target itself are excluded from model predictors.

## 4. Modelling
The pipeline compares:
1. Logistic Regression with class balancing.
2. Random Forest with class balancing.
3. HistGradientBoosting.

The training/test split is stratified and uses random seed 42. The selected estimator is currently chosen by F1 score. The pipeline writes the fitted estimator with joblib.

## 5. Exploratory evaluation results
| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Logistic Regression | 0.80 | 1.00 | 0.75 | 0.857 | 0.75 |
| Random Forest | 0.70 | 0.857 | 0.75 | 0.800 | 0.75 |
| HistGradientBoosting | 0.80 | 0.80 | 1.00 | 0.889 | 0.50 |

HistGradientBoosting has the highest observed F1 in this split. However, its confusion matrix is [[0, 2], [0, 8]] (negative class first), meaning it predicted every test example as completed. Its ROC-AUC is 0.50. Permutation importance values were 0.0 for all seven features.

## 6. Interpretation and limitations
The high F1 must not be presented alone. The class imbalance, small holdout, all-positive prediction behaviour, chance-level ROC-AUC and zero permutation importances show that the model has not demonstrated useful discrimination. A larger, more representative dataset and repeated/nested validation are needed before any operational use. The current estimator is a teaching/demo artifact only.

## 7. Ethical use
Do not use these estimates to rank staff, assess individual performance, determine employment outcomes or automatically make business decisions. The output must be interpreted alongside human review and the limitations above.
