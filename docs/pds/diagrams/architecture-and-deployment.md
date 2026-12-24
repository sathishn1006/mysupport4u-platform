# Architecture and Deployment Diagrams

## System architecture
```mermaid
flowchart LR
  Browser[Browser] -->|HTTPS in hosted setup / HTTP localhost| Node[MySupport4U Node.js server]
  Node --> Auth[PDS role authentication]
  Auth --> Summary[Aggregate summary API]
  Auth --> Predict[Prediction API]
  Summary --> Report[analysis_report.json]
  Predict --> Py[Python predict.py]
  Py --> Model[task_success_model.joblib]
  Pipeline[pipeline.py] --> Ledger[Approved task history JSONL]
  Pipeline --> Clean[Cleaned and engineered dataset]
  Pipeline --> Models[Model comparison and evaluation]
  Models --> Report
  Models --> Model
  subgraph Local or container filesystem
    Ledger
    Clean
    Report
    Model
  end
```

## Deployment diagram
```mermaid
flowchart TB
  User[Admin / Analyst] --> Browser[Web browser]
  Browser -->|Port 4173| App[Node.js service]
  App -->|Spawn configured Python| Runtime[Python virtual environment]
  Runtime --> Artifact[Local trained model]
  App --> Data[Persistent local-data volume]
  Docker[Docker Compose] -. builds and runs .-> App
  Docker -. mounts .-> Artifact
  Docker -. mounts .-> Data
```

## Trust boundaries
- Browser-to-server boundary: PDS credentials are sent through HTTP Basic authentication; hosted deployment must use HTTPS.
- Role boundary: PDS credentials are scoped to PDS page assets and PDS API routes.
- Filesystem boundary: raw task history, client profiles, model output and environment secrets stay local/private and must not be committed.
- Model boundary: prediction output is experimental and advisory only.
