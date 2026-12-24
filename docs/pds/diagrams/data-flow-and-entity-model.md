# Data Flow and Entity Model

## Data processing flow
```mermaid
flowchart TD
  A[Task history JSONL] --> B[Parse valid task snapshots]
  B --> C[Deduplicate by task ID]
  C --> D[Derive terminal status label]
  D --> E[Engineer request-level features]
  E --> F{At least 30 labelled tasks and 5 in each class?}
  F -->|No| G[Write data summary; skip model training]
  F -->|Yes| H[Stratified train/test split, seed 42]
  H --> I[Fit Logistic Regression]
  H --> J[Fit Random Forest]
  H --> K[Fit HistGradientBoosting]
  I --> L[Compare metrics]
  J --> L
  K --> L
  L --> M[Select by F1; save evaluation report]
  L --> N[Save selected estimator]
  N --> O[Prediction API]
```

## Logical entity relationship
The current module is file-based rather than a relational database. This diagram documents the logical entities represented in the source records and derived artifacts; it does not claim that a SQL database has been implemented.

```mermaid
erDiagram
  TASK ||--o{ TASK_SNAPSHOT : has
  TASK ||--o| TASK_ANALYTICS : derives
  TASK_ANALYTICS }o--|| MODEL_RUN : evaluated_by
  MODEL_RUN ||--o| TRAINED_MODEL : selects
  TASK {
    string task_id
  }
  TASK_SNAPSHOT {
    string task_id
    datetime created_at
    string status
    string description
    string priority
    int retry_count
  }
  TASK_ANALYTICS {
    string task_id
    int label_success
    int description_chars
    int description_words
    int assignment_count
    int employee_count
    string priority
    boolean requires_approval
    boolean has_client_context
  }
  MODEL_RUN {
    string model_name
    float accuracy
    float precision
    float recall
    float f1
    float roc_auc
  }
  TRAINED_MODEL {
    string artifact_path
    string estimator_type
  }
```

## API sequence
```mermaid
sequenceDiagram
  actor Analyst
  participant UI as PDS Dashboard
  participant API as Node.js API
  participant Auth as PDS Auth
  participant Py as predict.py
  participant M as Trained Model
  Analyst->>UI: Submit task description and metadata
  UI->>API: POST /api/pds/predict
  API->>Auth: Validate Admin or Analyst credentials
  Auth-->>API: Role allowed
  API->>Py: Spawn Python with JSON input
  Py->>M: Load and score validated features
  M-->>Py: Class and probability
  Py-->>API: JSON prediction
  API-->>UI: Prediction and limitations
  UI-->>Analyst: Display experimental estimate
```

## Use-case diagram
```mermaid
flowchart LR
  Admin([Admin]) --> Review[Review dataset summary and model metrics]
  Analyst([Analyst]) --> Estimate[Submit task details for experimental estimate]
  Maintainer([Project maintainer]) --> Prepare[Prepare approved data and run pipeline]
  Maintainer --> Configure[Configure accounts and environment]
  Maintainer --> Verify[Run tests and installation checks]
```

## Activity diagram
```mermaid
flowchart TD
  Start([Start]) --> Auth{PDS login valid?}
  Auth -->|No| Deny[Return 401]
  Auth -->|Yes| Role{Role}
  Role -->|Admin| AdminView[Show aggregate and model review]
  Role -->|Analyst| Form[Show task estimate form]
  Form --> Validate{Inputs valid?}
  Validate -->|No| Error[Show validation error]
  Validate -->|Yes| Exists{Model artifact available?}
  Exists -->|No| NoModel[Show model unavailable]
  Exists -->|Yes| Score[Run Python prediction]
  Score --> Display[Show estimate and caveat]
  AdminView --> End([End])
  Deny --> End
  Error --> End
  NoModel --> End
  Display --> End
```

## Component diagram
```mermaid
flowchart TB
  subgraph Web[Presentation layer]
    AdminUI[Admin dashboard section]
    AnalystUI[Analyst dashboard section]
  end
  subgraph Server[Application layer]
    Routes[Node HTTP routes]
    RoleAuth[PDS authentication module]
    Spawn[Python process adapter]
  end
  subgraph DS[Data science layer]
    Ingest[Ingestion and cleaning]
    Features[Feature engineering]
    Train[Training and evaluation]
    Predict[Prediction adapter]
  end
  subgraph Files[File artifacts]
    Ledger[(Task JSONL)]
    Report[(Aggregate report JSON)]
    Model[(Joblib model)]
  end
  AdminUI --> Routes
  AnalystUI --> Routes
  Routes --> RoleAuth
  Routes --> Spawn
  Spawn --> Predict
  Ledger --> Ingest --> Features --> Train
  Train --> Report
  Train --> Model
  Predict --> Model
  Routes --> Report
```

## Class/module responsibility view
```mermaid
classDiagram
  class PDSAuth {
    +pdsRoleForRequest(request, env)
    +pdsRoleAllowed(request, allowedRoles, env)
  }
  class Pipeline {
    +read_jsonl(path)
    +load_tasks()
    +train_if_ready(dataframe)
    +main()
  }
  class Predictor {
    +predict(payload, model_path)
    +main()
  }
  class NodeServer {
    +handle(request, response)
    +GET_summary()
    +POST_predict()
  }
  NodeServer --> PDSAuth
  NodeServer --> Predictor : spawns Python process
  Pipeline ..> Predictor : writes model artifact
```

## API contract summary
| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/api/pds/summary` | Admin or Analyst | Return aggregate report |
| POST | `/api/pds/predict` | Admin or Analyst | Validate and score a proposed task |
| GET | `/api/pds/tasks` | Admin or Analyst | Legacy private task-list endpoint; not used by current UI |

The task-list endpoint is not used by the dashboard and must remain protected. Reassess whether it is needed before final release.
