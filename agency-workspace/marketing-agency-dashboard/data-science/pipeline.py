"""Reproducible analytics pipeline for real MySupport4U task history."""
from __future__ import annotations
import json, os, re
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, roc_auc_score, confusion_matrix
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance
import joblib

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
SEED = 42
DASH = Path(__file__).resolve().parents[1]
DEFAULT_LOG = DASH / "data" / "tasks.jsonl"
SUCCESS = {"completed"}
FAILURE = {"failed", "partially completed", "blocked"}

def read_jsonl(path: Path) -> list[dict]:
    rows=[]
    if not path.exists(): return rows
    for line in path.read_text(encoding="utf-8").splitlines():
        try:
            item=json.loads(line)
            if isinstance(item,dict) and item.get("id"): rows.append(item)
        except json.JSONDecodeError:
            continue
    return rows

def load_tasks() -> pd.DataFrame:
    path=Path(os.environ.get("MYSUPPORT4U_TASKS_JSONL", str(DEFAULT_LOG)))
    rows=read_jsonl(path)
    if not rows:
        raise SystemExit(f"No real task snapshots found at {path}. Export actual task history or set MYSUPPORT4U_TASKS_JSONL.")
    latest={}
    for row in rows:
        latest[str(row["id"])]=row
    records=[]
    for t in latest.values():
        status=str(t.get("status") or t.get("executionStatus") or "").strip().lower()
        label = 1 if status in SUCCESS else (0 if status in FAILURE else None)
        assignments=t.get("assignments") if isinstance(t.get("assignments"),list) else []
        desc=str(t.get("description") or t.get("title") or "")
        priority=str(t.get("priority") or "unknown").lower()
        created=t.get("createdAt") or t.get("created_at")
        records.append({
            "task_id":str(t["id"]), "created_at":created or "",
            "status":status, "label_success":label,
            "description_chars":len(desc), "description_words":len(desc.split()),
            "assignment_count":len(assignments),
            "employee_count":len({str(a.get("employeeSlug") or a.get("employeeName") or "") for a in assignments if isinstance(a,dict)}),
            "priority":priority,
            "requires_approval":int(bool(t.get("requiresApproval"))),
            "has_client_context":int(bool(t.get("clientProfileId") or t.get("clientContext"))),
            "specialist_count":len(t.get("specialistResults") or []),
            "retry_count":int(t.get("retryCount") or 0)
        })
    df=pd.DataFrame(records).drop_duplicates("task_id",keep="last")
    df["created_at"]=pd.to_datetime(df["created_at"],errors="coerce",utc=True)
    return df

def train_if_ready(df: pd.DataFrame) -> dict:
    labelled=df[df.label_success.notna()].copy()
    counts=labelled.label_success.value_counts().to_dict()
    report={"labelled_tasks":int(len(labelled)),"class_counts":{str(k):int(v) for k,v in counts.items()},"trained":False}
    if len(labelled)<30 or len(counts)<2 or min(counts.values())<5:
        report["reason"]="Insufficient real labelled history: need at least 30 labelled tasks and at least 5 examples in each outcome class. No model was trained."
        return report
    features=["description_chars","description_words","assignment_count","employee_count","priority","requires_approval","has_client_context"]
    X=labelled[features]
    y=labelled.label_success.astype(int)
    numeric=["description_chars","description_words","assignment_count","employee_count","requires_approval","has_client_context"]
    categorical=["priority"]
    prep=ColumnTransformer([
      ("num",Pipeline([("impute",SimpleImputer(strategy="median")),("scale",StandardScaler())]),numeric),
      ("cat",Pipeline([("impute",SimpleImputer(strategy="most_frequent")),("onehot",OneHotEncoder(handle_unknown="ignore"))]),categorical)
    ])
    models={
      "Logistic Regression":LogisticRegression(max_iter=1000,class_weight="balanced",random_state=SEED),
      "Random Forest":RandomForestClassifier(n_estimators=200,min_samples_leaf=2,class_weight="balanced",random_state=SEED),
      "HistGradientBoosting":HistGradientBoostingClassifier(max_iter=120,random_state=SEED)
    }
    Xtr,Xte,ytr,yte=train_test_split(X,y,test_size=.25,random_state=SEED,stratify=y)
    results={}
    fitted={}
    for name,est in models.items():
        pipe=Pipeline([("prep",prep),("model",est)])
        pipe.fit(Xtr,ytr)
        pred=pipe.predict(Xte)
        p,r,f,_=precision_recall_fscore_support(yte,pred,average="binary",zero_division=0)
        auc=float(roc_auc_score(yte,pipe.predict_proba(Xte)[:,1])) if len(set(yte))==2 and hasattr(pipe,"predict_proba") else None
        results[name]={"accuracy":float(accuracy_score(yte,pred)),"precision":float(p),"recall":float(r),"f1":float(f),"roc_auc":auc,"confusion_matrix":confusion_matrix(yte,pred).tolist()}
        fitted[name]=pipe
    best=max(results,key=lambda n:results[n]["f1"])
    OUT.mkdir(parents=True,exist_ok=True)
    joblib.dump(fitted[best],OUT/"task_success_model.joblib")
    report.update({"trained":True,"target":"1=Completed, 0=Failed/Partially completed/Blocked","features":features,"test_rows":int(len(yte)),"models":results,"selected_model_by_f1":best})
    try:
        imp=permutation_importance(fitted[best],Xte,yte,n_repeats=10,random_state=SEED,scoring="f1")
        report["permutation_importance"]={f:float(v) for f,v in zip(features,imp.importances_mean)}
    except Exception as exc:
        report["permutation_importance_error"]=str(exc)
    return report

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    df=load_tasks()
    df.to_csv(OUT/"task_analytics_dataset.csv",index=False)
    summary={"total_unique_tasks":int(len(df)),"status_counts":{str(k):int(v) for k,v in df.status.value_counts(dropna=False).items()},"missing_created_at":int(df.created_at.isna().sum()),"median_description_words":float(df.description_words.median()),"median_assignments":float(df.assignment_count.median())}
    result={"dataset_summary":summary,"model_evaluation":train_if_ready(df)}
    (OUT/"analysis_report.json").write_text(json.dumps(result,indent=2,default=str),encoding="utf-8")
    print(json.dumps(result,indent=2,default=str))
if __name__=="__main__": main()
