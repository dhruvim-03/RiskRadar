<div align="center">

# 📡 RiskRadar

### AI-Powered Fraud Detection & Monitoring

**Score every transaction in real time. Understand every decision. Catch model drift before it costs you.**

<br/>

![Java](https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![Python](https://img.shields.io/badge/Python-ML_Service-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-ML_Service-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Vite-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-Model-EC6B23?style=for-the-badge)
![SHAP](https://img.shields.io/badge/SHAP-Explainable_AI-8A2BE2?style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

<br/>

[✨ Features](#-features) •
[🏗️ Architecture](#️-system-architecture) •
[🔄 Flows](#-flow-diagrams) •
[🚀 Quick Start](#-quick-start) •
[📚 API](#-api-reference) •
[🧪 Testing](#-testing) •
[🗺️ Roadmap](#️-roadmap)

</div>


## 🌐 Overview

**RiskRadar** is a full-stack, real-time transaction fraud detection platform. It ingests financial transactions, scores each one with a trained machine-learning model, **explains why** a transaction was flagged using SHAP, stores the results, and continuously **monitors whether incoming data is drifting** away from what the model was trained on. Everything is surfaced through an analyst dashboard with a built-in AI assistant.

It is built as three cooperating services plus a database:

| Service | Role |
|---|---|
| ⚛️ **React Frontend** | Analyst & admin dashboard. Talks *only* to the backend. |
| ☕ **Spring Boot Backend** | Single source of truth: auth, persistence, business logic, feature engineering, drift job, ML orchestration, assistant endpoint. |
| 🐍 **FastAPI ML Service** | Scoring service that loads an XGBoost model and SHAP explainer; no database access. Docker Compose keeps it private; the documented free split-service deployment exposes it publicly and protects non-health routes with a shared API key. |
| 🐘 **PostgreSQL** | Stores users, transactions, scores, drift metrics, and model versions. |

> **In one sentence:** RiskRadar combines a transaction scoring pipeline with explainability, drift tracking, and model lifecycle tooling.

### What kind of project is this?

RiskRadar is a **student-built fraud analytics platform and portfolio demonstration**. It has not been demonstrated to detect fraud across real banking systems. Its offline evaluation uses **one public dataset**, and its live dashboard contains a **demonstration sample**. See [Design Decisions & Known Limitations](#️-design-decisions--known-limitations) for the full list of boundaries.

### Live Demo

| Service | URL |
|---|---|
| Frontend (Vercel) | https://risk-radar-flame.vercel.app |
| Spring Boot API (Render) | https://riskradar-api-dj83.onrender.com (health: `/health`) |
| FastAPI ML service (Render) | https://riskradar-ml.onrender.com (health: `/health`) |
| Database | Supabase managed PostgreSQL (no public application URL) |

Free services sleep when idle, so the **first load can take 2–3 minutes**. Register a new account on the login page to explore the dashboard. See the [deployment guide](docs/DEPLOYMENT.md) for the full setup.

---

## 💡 Why RiskRadar?

Manual fraud review doesn't scale, and naive ML fraud models **silently fail in production** when no one is watching them. RiskRadar addresses this with four principles:

- 🎯 **Imbalance-aware:** **PR-AUC** is the primary metric, because only **0.17%** of the training dataset is fraud and plain accuracy would be misleading.
- 🔒 **Leakage-aware:** velocity and rolling features are computed from transactions with an **earlier** timestamp, and the split is chronological. Remaining edge cases are documented honestly in the limitations table.
- 🔍 **Explainable by default:** every score ships with the top five SHAP feature contributions. Explainability is mandatory, not optional.
- 📉 **Drift-aware:** a scheduled job compares live feature distributions against the training-time reference using the **Population Stability Index (PSI)** and records breach alerts, while refusing to publish a PSI number on a tiny sample.

---

## ✨ Features

### 🧑‍💼 For Analysts

- 🔐 **JWT authentication** with role-based access control
- ⚡ **Real-time scoring:** submit a transaction, get a fraud probability and risk tier
- 📋 **Transaction explorer:** server-side pagination; filters for risk tier, date range and search (`transactionRef` / `accountId`) kept in the URL so views survive a refresh
- 🧠 **Per-transaction explanations:** SHAP top-contributor bar chart (red pushes toward fraud, green toward legitimate)
- ✅ **Analyst feedback:** mark a reviewed transaction as confirmed fraud or legitimate
- 📊 **Dashboard:** KPI cards, score distribution, risk-tier donut, transactions-over-time chart, highest-risk table, recent activity feed and a drift overview, with CSV and PNG export
- 📉 **Drift monitoring:** PSI heatmap and per-feature trend with a visible 0.20 threshold, plus an explicit "Not enough data yet" state
- 🤖 **RiskRadar Assistant:** a floating, context-aware chat widget that explains pages, risk tiers, model metrics and SHAP output
- 🧭 **Guided tour:** a first-run spotlight tour, relaunchable at any time

### 🛠️ For Admins

Everything an analyst can do, plus:

- 🗂️ **Model registry:** PR-AUC, precision and recall per version, the active version highlighted, and a comparison chart
- ➕ **Register a model version** and mark it active
- 🔁 **One-click model retraining** with a confirmation dialog and live job-status polling

### 🎨 Product Polish

- 🌗 Light / dark mode with a persistent toggle
- 📱 Responsive down to 360px (sidebar collapses to a drawer)
- 🩺 Live system-status pill driven by the backend's `/health` endpoint, with a "waking up" state for free-tier cold starts
- ♿ Accessible: keyboard navigation, chart `aria-label`s, WCAG-AA contrast, risk tier always shown as text plus color
- 💀 Skeleton loaders, retry-capable error states and actionable empty states on every page
- 🕒 Timestamps stored as UTC instants and shown in the viewer's local time

---

## 🏗️ System Architecture

The browser talks only to the Spring Boot API. In the documented hosted topology, traffic flows Vercel → Render Spring Boot API → Render FastAPI ML service, and Spring Boot connects to Supabase PostgreSQL.

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8','fontFamily':'Inter, sans-serif'}}}%%
flowchart TB
    U(["👤 Analyst / Admin<br/>(Browser)"])

    subgraph FE["⚛️ FRONTEND — React 18 + Vite + TypeScript"]
        direction TB
        FE1["Pages: Login · Register · Dashboard<br/>Transactions · Detail · Drift · Admin"]
        FE2["Axios client + JWT interceptors<br/>ProtectedRoute (role guard)<br/>Assistant widget · Guided tour"]
    end

    subgraph BE["☕ BACKEND — Spring Boot 3 (Java 17) · PUBLIC"]
        direction TB
        BE1["Controllers<br/>Auth · Transaction · Dashboard · Drift · Model · Assistant · Health"]
        BE2["Services<br/>FeatureEngineering · MlClient · DriftMonitoring · Model · Assistant"]
        BE3["Repositories (Spring Data JPA)"]
        BE4["Security: JWT filter · BCrypt · @PreAuthorize"]
        BE1 --> BE2 --> BE3
        BE4 -.protects.-> BE1
    end

    subgraph ML["🐍 ML SERVICE — FastAPI · SERVER-TO-SERVER"]
        direction TB
        ML1["/score · /train · /model/info · /health"]
        ML2["XGBoost model + SHAP TreeExplainer<br/>(loaded in memory at startup)"]
        ML1 --> ML2
    end

    DB[("🐘 Supabase PostgreSQL<br/>users · transactions · fraud_scores<br/>drift_metrics · model_versions")]
    ART[["📦 Model Artifacts<br/>ml-service/models/v{n}/"]]
    LLM{{"🤖 LLM Provider<br/>(Groq or Gemini)"}}

    U ==>|"HTTPS"| FE
    FE ==>|"REST/JSON + JWT"| BE
    BE ==>|"REST/JSON + internal API key"| ML
    BE3 ==>|"JDBC"| DB
    ML2 ==>|"reads / writes"| ART
    ML -.->|"training job status<br/>(polled by backend)"| BE
    BE -.->|"assistant requests<br/>(key stays server-side)"| LLM

    classDef fe fill:#0B1220,stroke:#3B82F6,stroke-width:4px,color:#E2E8F0
    classDef be fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    classDef ml fill:#0B1220,stroke:#F59E0B,stroke-width:4px,color:#E2E8F0
    classDef store fill:#131C2E,stroke:#A78BFA,stroke-width:4px,color:#E2E8F0
    class FE,FE1,FE2 fe
    class BE,BE1,BE2,BE3,BE4 be
    class ML,ML1,ML2 ml
    class DB,ART,LLM store
```

### Architectural Principles

| Principle | How it's enforced |
|---|---|
| **Single source of truth** | Only Spring Boot reads and writes PostgreSQL. |
| **ML is pure computation** | The Python service is stateless per request and never touches the database. |
| **ML service access** | Docker Compose keeps port `8000` private locally. In the split Render deployment, FastAPI has a public URL and protects scoring and admin routes with the shared internal API key (`X-Internal-Api-Key`). |
| **One translation point** | DTOs with Jackson `@JsonProperty` convert Python `snake_case` to Java/JSON `camelCase`; the frontend never sees `snake_case` from the ML service. |
| **Feature parity (by design)** | Training and live scoring use the same feature definitions. The live backend calculates account-history features from stored transactions; see the limitations table for how training differs. |
| **Secrets stay server-side** | The LLM key lives only in backend environment variables, never in the frontend bundle. |

### Why separate services?

Java handles the application workflow and database operations. Python handles machine learning, because XGBoost, SHAP, pandas and scikit-learn live in its ecosystem. React handles the browser. The split lets each service evolve independently, at the cost of network latency and extra deployment complexity.

---

## 🔄 Flow Diagrams

### ⚡ Scoring a transaction

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8','actorBkg':'#0B1220','actorBorder':'#3B82F6','signalColor':'#94A3B8','noteBkgColor':'#131C2E','noteTextColor':'#E2E8F0'}}}%%
sequenceDiagram
    autonumber
    actor A as Analyst
    participant FE as React Frontend
    participant BE as Spring Boot API
    participant DB as PostgreSQL
    participant ML as FastAPI ML Service

    A->>FE: Fill in transaction form
    FE->>BE: POST /api/transactions with JWT
    BE->>BE: Validate request and reject duplicate transactionRef
    BE->>DB: Read earlier transactions for the account
    BE->>BE: Compute velocity features (strictly earlier timestamps)
    BE->>ML: POST /score with internal API key
    ML->>ML: Build feature vector, run XGBoost, run SHAP
    ML-->>BE: fraud probability and top 5 SHAP features
    BE->>BE: Map probability to LOW / MEDIUM / HIGH
    BE->>DB: Save transaction and fraud score in one DB transaction
    BE-->>FE: riskTier, shapTopFeatures, modelVersion, scoredAt
    FE-->>A: Show result and refresh the list
```

### 🔍 Analyst review loop

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#22C55E','lineColor':'#94A3B8'}}}%%
flowchart LR
    A["📋 Transactions list<br/>filter by tier, date, search"] --> B["🔎 Open transaction detail"]
    B --> C["🧠 Read SHAP explanation<br/>top 5 contributors"]
    C --> D{"Analyst decision"}
    D -->|"Looks fraudulent"| E["PATCH feedback<br/>isConfirmedFraud = true"]
    D -->|"Looks legitimate"| F["PATCH feedback<br/>isConfirmedFraud = false"]
    D -->|"Unsure"| G["Leave unreviewed<br/>(null)"]
    E --> H[("🐘 fraud_scores row updated")]
    F --> H

    classDef step fill:#0B1220,stroke:#3B82F6,stroke-width:3px,color:#E2E8F0
    classDef decide fill:#0B1220,stroke:#F59E0B,stroke-width:3px,color:#E2E8F0
    classDef store fill:#131C2E,stroke:#A78BFA,stroke-width:3px,color:#E2E8F0
    class A,B,C,E,F,G step
    class D decide
    class H store
```

### 📉 Scheduled drift monitoring

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#F59E0B','lineColor':'#94A3B8'}}}%%
flowchart TB
    S["⏰ @Scheduled job<br/>default: every 4 hours"] --> M["📘 Read active model's<br/>feature list and importances"]
    M --> F["Pick top N features<br/>that have a saved reference<br/>(default N = 10)"]
    F --> W["🗃️ Load recent window of values<br/>from PostgreSQL (default 7 days)"]
    W --> Q{"At least 100 valid<br/>observations?"}
    Q -->|"No"| I["Store psi = null<br/>insufficientData = true"]
    Q -->|"Yes"| P["Bin values with the training<br/>percentile cutoffs (10th to 90th)<br/>and compute PSI"]
    P --> T{"PSI ≥ threshold<br/>(default 0.20)?"}
    T -->|"Yes"| B["thresholdBreached = true"]
    T -->|"No"| N["thresholdBreached = false"]
    I --> D[("🐘 drift_metrics")]
    B --> D
    N --> D
    D --> UI["📊 Drift page<br/>heatmap and trend charts"]

    classDef step fill:#0B1220,stroke:#3B82F6,stroke-width:3px,color:#E2E8F0
    classDef decide fill:#0B1220,stroke:#F59E0B,stroke-width:3px,color:#E2E8F0
    classDef store fill:#131C2E,stroke:#A78BFA,stroke-width:3px,color:#E2E8F0
    class S,M,F,W,P,I,B,N,UI step
    class Q,T decide
    class D store
```

### 🔁 Model retraining and registry

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8','actorBkg':'#0B1220','actorBorder':'#3B82F6','signalColor':'#94A3B8'}}}%%
sequenceDiagram
    autonumber
    actor AD as Admin
    participant FE as Admin page
    participant BE as Spring Boot API
    participant ML as FastAPI ML Service
    participant DB as PostgreSQL

    AD->>FE: Click Retrain and confirm
    FE->>BE: POST /api/model/retrain (ADMIN only)
    BE->>ML: Start background training job
    ML-->>BE: jobId and status STARTED
    BE-->>FE: 202 Accepted
    loop Poll job status
        FE->>BE: Job status request
        BE->>ML: Ask for status
        ML-->>BE: STARTED / TRAINING / COMPLETED / FAILED
    end
    ML->>ML: Save model.joblib, shap_explainer.pkl, metadata.json
    BE->>DB: Register new version with metrics and activate it
    FE->>BE: GET /api/model/versions
    BE-->>FE: Updated registry
```

### 🤖 Assistant request path

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#A78BFA','lineColor':'#94A3B8'}}}%%
flowchart LR
    Q["💬 User question<br/>+ last 10 messages<br/>+ route, role, transaction context"] --> W["⚛️ Assistant widget"]
    W --> E["☕ POST /api/assistant/chat<br/>JWT required"]
    E --> V{"Valid, within<br/>rate limit?"}
    V -->|"No"| R["400 / 429 response"]
    V -->|"Yes"| K{"LLM provider<br/>configured and reachable?"}
    K -->|"Yes"| L["🤖 Groq or Gemini<br/>glossary + page guide prompt"]
    K -->|"No"| FB["📚 Built-in FAQ fallback"]
    L --> A["reply + source: llm"]
    FB --> A2["reply + source: fallback"]

    classDef step fill:#0B1220,stroke:#3B82F6,stroke-width:3px,color:#E2E8F0
    classDef decide fill:#0B1220,stroke:#F59E0B,stroke-width:3px,color:#E2E8F0
    classDef ext fill:#131C2E,stroke:#A78BFA,stroke-width:3px,color:#E2E8F0
    class Q,W,E,R,A,A2 step
    class V,K decide
    class L,FB ext
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Java 17 · Spring Boot 3.x · Spring Web · Spring Security · Spring Data JPA (Hibernate) · Lombok |
| **Auth** | JWT (`jjwt`) · BCrypt password hashing · role-based `@PreAuthorize` |
| **Database** | PostgreSQL (Supabase) · JSONB columns for SHAP output and raw features |
| **ML Service** | Python · FastAPI · Pydantic · scikit-learn · XGBoost · SHAP · pandas · joblib |
| **Frontend** | React 18 · Vite · TypeScript · React Router · Axios |
| **UI / Styling** | Tailwind CSS · lucide-react · Recharts · react-markdown (assistant replies) |
| **Typography** | Inter (UI) · JetBrains Mono (IDs, refs, versions) |
| **Assistant** | Groq or Gemini through a server-side provider interface, with a built-in FAQ fallback |
| **Build tools** | Maven · pip / venv · npm |
| **Containers** | Docker · Docker Compose |
| **CI** | GitHub Actions |
| **Hosting** | Vercel (frontend) · Render (backend, ML service) · Supabase (database) |
| **Testing** | JUnit 5 · Mockito · Testcontainers · pytest |

---

## 📊 The Dataset

RiskRadar's model is trained and evaluated on the public **ULB credit-card fraud dataset** (`Time`, `Amount`, `V1`–`V28`, `Class`), which is **not** included in this repository. `V1`–`V28` are anonymized PCA components, so individual components cannot be given real-world meanings such as merchant location or device type.

| Metric | Value |
|---|---|
| Total transactions | 284,807 |
| Non-fraud | 284,315 |
| Fraud | 492 |
| Fraud rate | ≈ 0.173% |
| Training rows (first 80% by time) | 227,845 |
| Test rows (final 20% by time) | 56,962 |
| Fraud cases in the test set | 75 (≈ 0.132%) |

A model that predicted "not fraud" for every transaction would score about **99.83% accuracy** on this data while catching nothing, which is why accuracy is not used as a headline metric.

If the CSV is not available, the training script falls back to **5,000 synthetic rows at a configured 3% fraud rate**. Those rows are not the ULB dataset and must never be described as such.

---

## 🧠 Machine Learning Pipeline

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8'}}}%%
flowchart TB
    A[("📁 data/creditcard.csv<br/>or 5,000-row synthetic fallback<br/>(configured 3% fraud)")] --> B["🧹 Preprocessing"]
    B --> C["⚙️ Feature engineering<br/>(feature_engineering.py)"]
    C --> D["⏳ Chronological split<br/>first 80% train · last 20% test<br/>(no shuffling across time)"]
    D --> E["📈 Baseline: Logistic Regression"]
    D --> F["🚀 XGBoost<br/>scale_pos_weight for class imbalance"]
    E --> G["📏 Evaluation"]
    F --> G
    G --> H["PR-AUC (primary) · Precision · Recall<br/>at operating threshold 0.30"]
    F --> I["🔍 Fit SHAP TreeExplainer"]
    F --> R["📐 Save per-feature reference<br/>percentiles for PSI drift"]
    H --> J["💾 Serialize<br/>model.joblib + shap_explainer.pkl<br/>+ metadata.json"]
    I --> J
    R --> J
    J --> K["🗂️ models/v{n}/ + model_versions row"]
    K --> L["⚡ FastAPI /score<br/>(model held in memory)"]

    classDef data fill:#131C2E,stroke:#A78BFA,stroke-width:4px,color:#E2E8F0
    classDef step fill:#0B1220,stroke:#3B82F6,stroke-width:4px,color:#E2E8F0
    classDef prod fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    class A,K data
    class B,C,D,E,G,H,I,J,R step
    class F,L prod
```

### Features (34 in model v2)

Six engineered features plus the 28 PCA components:

| Feature | Meaning |
|---|---|
| `amount_log` | `log(1 + amount)`, which compresses the skewed amount distribution |
| `hour_of_day` | Hour extracted from the transaction time |
| `tx_count_last_1h_per_account` | Account's transaction count in the previous hour |
| `tx_count_last_24h_per_account` | Account's transaction count in the previous 24 hours |
| `avg_amount_last_24h_per_account` | Account's average amount over the previous 24 hours |
| `time_since_last_tx_per_account` | Seconds since the account's previous transaction |
| `v1` – `v28` | Anonymized PCA components |

Velocity features summarize recent behavior: a sudden burst of transactions on one account can be informative, but it is a signal for the model, not proof of fraud.

### 🔒 Leakage Prevention

- The train/test split is **chronological**: rows are sorted by time, the first 80% train the model and the final 20% test it, which mirrors real deployment (learn from the past, score the future).
- Count and average features use **only transactions earlier than the current one**.
- The Java backend computes the same history from PostgreSQL with strict `TimeLessThan` queries.
- Tests check that adding a *future* transaction never changes a previously computed feature (`FeatureEngineeringServiceTest` in Java, `test_feature_engineering.py` in Python).

> **Known edge case:** in the Python `time_since_last_tx_per_account` calculation, two transactions with an **identical timestamp** can produce a value of `0`, while the Java backend's strict rule would use the previous strictly earlier transaction. The existing tests do not cover timestamp ties. This is listed in the limitations table below.

### 🎯 Why PR-AUC and Not Accuracy?

Fraud is extremely rare, so accuracy alone can hide poor fraud detection. **Precision-Recall AUC** is the primary ranking metric, reported alongside precision and recall at the saved operating threshold.

### 🏷️ Risk Tiers

| Tier | Probability range | Badge |
|---|---|---|
| **LOW** | `< 0.30` | 🟢 |
| **MEDIUM** | `0.30 – 0.70` | 🟠 |
| **HIGH** | `> 0.70` | 🔴 |

A probability is a **model estimate**, not a confirmed fraud decision. Note that the training metrics below are measured at the **0.30 operating threshold**, which is different from the `> 0.70` rule for the HIGH tier, so precision and recall at 0.30 must never be quoted as HIGH-tier precision or recall.

### 📏 Model Evaluation (v2)

Results saved in `ml-service/models/v2/metadata.json`:

| Metric | Value |
|---|---|
| Model | XGBoost v2 |
| **PR-AUC** | **0.78062** |
| Precision (threshold 0.30) | 0.31892 |
| Recall (threshold 0.30) | 0.78667 |
| Baseline: Logistic Regression PR-AUC | 0.63393 |
| PR-AUC gain over the baseline | +0.14669 |
| Features | 34 |
| Training / test rows | 227,845 / 56,962 |

In plain words: at the saved threshold the model catches about **79%** of fraud in the test period, and roughly **1 in 3** flagged transactions is truly fraud, so false positives remain an important limitation.

PR-AUC is calculated as the trapezoidal area under the precision-recall curve. The test period holds only 75 fraud cases, so the estimate carries real uncertainty, and there is no separate validation split.

### 🔍 Explainability with SHAP

The ML service uses a SHAP **TreeExplainer** and returns the **five features with the largest absolute contribution** for each scored transaction.

- Contributions are in the model's **raw log-odds** space, not percentage points of probability.
- A **positive** contribution moves the score toward fraud; a **negative** one moves it away.
- SHAP explains the *model's behavior*. It does not establish that a feature *caused* fraud.

---

## 📉 Drift Monitoring

Models degrade silently when live data stops resembling training data. RiskRadar tracks this with the **Population Stability Index (PSI)**.

```
PSI = Σ ( actual% − expected% ) × ln( actual% / expected% )
```

| PSI value | Interpretation |
|---|---|
| `< 0.10` | 🟢 Stable |
| `0.10 – 0.20` | 🟡 Moderate shift, watch closely |
| `≥ 0.20` | 🔴 **Breach**: significant drift, `thresholdBreached = true` |

**Methodology**

1. At training time, the 10th through 90th percentile cutoffs of each feature are saved as a reference. The nine cutoffs define ten bins.
2. A `@Scheduled` job in Spring Boot runs on a configurable cron, reads the recent window of values from PostgreSQL, counts them in the reference bins and computes PSI (empty observed bins use a small epsilon).
3. The job monitors the **active model's own features**, choosing the top N by saved feature importance.
4. If a feature has too few valid observations, PSI is stored as `null` with an `insufficientData` flag, so a tiny sample never shows up as a meaningful score.
5. The Drift page shows a heatmap and per-feature trend with a threshold line.

**Default configuration** (all overridable through environment variables):

| Setting | Default |
|---|---|
| Schedule (`DRIFT_CRON`) | `0 0 */4 * * *` (every 4 hours) |
| Window (`DRIFT_WINDOW_DAYS`) | 7 days |
| PSI threshold (`DRIFT_PSI_THRESHOLD`) | 0.20 |
| Minimum valid observations | 100 |
| Maximum monitored features | 10 |

Drift is computed as a **batch job**, deliberately *not* per request, so it adds zero latency to the scoring path.

**Honest notes**

- PSI measures *input* distribution change. It does not directly measure whether fraud-detection precision or recall has fallen.
- The calculation assumes equal expected bin proportions, which can be inaccurate for discrete features with many repeated values (for example, a count feature that is mostly zero).
- Demo drift rows are **opt-in** (`DEMO_DRIFT_SEED_ENABLED`, off by default) and are marked `is_demo`, so they can never be mistaken for real measurements.

---

## 🧩 Backend Structure

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#22C55E','lineColor':'#94A3B8'}}}%%
flowchart TB
    C["🎮 Controllers<br/>Auth · Transaction · Dashboard · Drift<br/>Model · Assistant · Health"] --> S["⚙️ Services<br/>Auth · Transaction · FeatureEngineering · MlClient<br/>Dashboard · DriftMonitoring · Model · Assistant"]
    S --> R["🗃️ Repositories<br/>User · Transaction · FraudScore<br/>DriftMetric · ModelVersion"]
    R --> E["🧱 Entities<br/>User · Transaction · FraudScore<br/>DriftMetric · ModelVersion"]
    E --> DB[("🐘 PostgreSQL")]
    S --> ML["🐍 ML Service (via MlClient)"]
    S --> LLM["🤖 LLM Provider (assistant)"]
    SEC["🔐 Security<br/>JwtAuthFilter · JwtUtil · SecurityConfig"] -.-> C
    EX["🚨 GlobalExceptionHandler"] -.-> C

    classDef layer fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    classDef ext fill:#131C2E,stroke:#A78BFA,stroke-width:4px,color:#E2E8F0
    classDef cross fill:#0B1220,stroke:#F59E0B,stroke-width:4px,color:#E2E8F0
    class C,S,R,E layer
    class DB,ML,LLM ext
    class SEC,EX cross
```

- **Controllers** receive HTTP requests and return responses (for example `TransactionController`).
- **Services** hold the business logic. `TransactionService` runs the scoring sequence inside one `@Transactional` unit: it checks for a duplicate reference, calculates historical features, calls the ML service, saves the transaction, derives the risk tier and saves the score and explanation.
- **Repositories** (Spring Data JPA) read and write the database.
- **Validation:** `jakarta.validation` on every request DTO (`@NotNull`, `@Positive`, …).
- **Errors:** one `@ControllerAdvice` returns a consistent JSON error shape.
- **ML failures:** `MlClient` (a `WebClient`, blocking by design) wraps timeouts and 5xx responses in `MlServiceException`, surfaced as `502`.
- **Timestamps** are `Instant` values (UTC) end to end.

### 🗄️ Database Schema

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#A78BFA','lineColor':'#94A3B8'}}}%%
erDiagram
    USERS {
        bigint id PK
        text username UK
        text password_hash
        text role
        timestamptz created_at
    }
    TRANSACTIONS {
        bigint id PK
        text transaction_ref UK
        text account_id
        numeric amount
        text merchant_category
        timestamptz transaction_time
        jsonb raw_features
        timestamptz created_at
    }
    FRAUD_SCORES {
        bigint id PK
        bigint transaction_id FK
        numeric fraud_probability
        text risk_tier
        text model_version
        jsonb shap_features
        boolean is_confirmed_fraud
        timestamptz scored_at
    }
    DRIFT_METRICS {
        bigint id PK
        text feature_name
        timestamptz window_start
        timestamptz window_end
        numeric drift_score
        boolean threshold_breached
        int sample_count
        boolean insufficient_data
        boolean is_demo
        numeric psi_threshold
        timestamptz computed_at
    }
    MODEL_VERSIONS {
        bigint id PK
        text version UK
        timestamptz trained_at
        numeric pr_auc
        numeric precision_at_threshold
        numeric recall_at_threshold
        text artifact_path
        boolean is_active
    }
    TRANSACTIONS ||--o| FRAUD_SCORES : "scored as"
```

`is_confirmed_fraud` is nullable: `null` means not reviewed, `true` confirmed fraud, `false` marked legitimate. Saving feedback does **not** automatically retrain the model.

---

## 📚 API Reference

All endpoints use **camelCase JSON**. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Service, database and ML-service health |
| `POST` | `/api/auth/register` | — | Create an account (role defaults to `ANALYST`) |
| `POST` | `/api/auth/login` | — | Authenticate and receive a JWT |
| `POST` | `/api/transactions` | Analyst / Admin | Submit a transaction and get a real-time score |
| `GET` | `/api/transactions` | Analyst / Admin | Paginated, filterable transaction list |
| `GET` | `/api/transactions/{id}` | Analyst / Admin | Full transaction detail |
| `GET` | `/api/transactions/{id}/explanation` | Analyst / Admin | SHAP explanation only |
| `PATCH` | `/api/transactions/{id}/feedback` | Analyst / Admin | Record analyst feedback |
| `GET` | `/api/dashboard/summary` | Analyst / Admin | Aggregate dashboard statistics |
| `GET` | `/api/drift/metrics` | Analyst / Admin | Drift history (optionally by `feature`) |
| `GET` | `/api/model/versions` | Analyst / Admin | All model versions with metrics |
| `POST` | `/api/model/versions/register` | **Admin** | Register a model version and optionally activate it |
| `POST` | `/api/model/retrain` | **Admin** | Trigger model retraining |
| `POST` | `/api/assistant/chat` | Analyst / Admin | Ask the contextual assistant |

<details>
<summary><b>🔐 POST /api/auth/register</b></summary>

**Request**
```json
{ "username": "YOUR_USERNAME", "password": "YOUR_PASSWORD" }
```
**Response `201`**
```json
{ "id": 1, "username": "YOUR_USERNAME", "role": "ANALYST" }
```
**Errors:** `400` validation · `409` username taken

Admin accounts are not created through this endpoint. The first administrator is provisioned at startup from `BOOTSTRAP_ADMIN_USERNAME` and `BOOTSTRAP_ADMIN_PASSWORD` (with the `docker` Spring profile active).
</details>

<details>
<summary><b>🔑 POST /api/auth/login</b></summary>

**Request**
```json
{ "username": "YOUR_USERNAME", "password": "YOUR_PASSWORD" }
```
**Response `200`**
```json
{ "token": "eyJhbGciOi...", "role": "ANALYST" }
```
**Errors:** `401` bad credentials
</details>

<details>
<summary><b>⚡ POST /api/transactions</b></summary>

**Request**
```json
{
  "transactionRef": "TXN-2026-000123",
  "accountId": "ACC-88213",
  "amount": 4599.00,
  "merchantCategory": "electronics",
  "transactionTime": "2026-12-16T14:32:00Z",
  "rawFeatures": { "v1": -1.23, "v2": 0.44 }
}
```
Any `v1`–`v28` value that is not supplied defaults to `0`, so submissions without the PCA components are **not** comparable to complete dataset rows.

**Response `201`** (values illustrative)
```json
{
  "transactionId": 501,
  "fraudProbability": 0.87,
  "riskTier": "HIGH",
  "shapTopFeatures": [
    { "feature": "v14", "value": -5.1, "contribution": 1.42 },
    { "feature": "hour_of_day", "value": 3, "contribution": 0.47 }
  ],
  "modelVersion": "v2",
  "scoredAt": "2026-12-16T14:32:01Z"
}
```
**Errors:** `400` validation · `409` duplicate `transactionRef` · `502` ML service unreachable
</details>

<details>
<summary><b>📋 GET /api/transactions?riskTier=HIGH&page=0&size=20</b></summary>

Optional query parameters: `riskTier`, `startDate`, `endDate`, `search`, `page`, `size`.

**Response `200`**
```json
{
  "content": [
    {
      "transactionId": 501,
      "transactionRef": "TXN-2026-000123",
      "accountId": "ACC-88213",
      "amount": 4599.00,
      "riskTier": "HIGH",
      "fraudProbability": 0.87,
      "transactionTime": "2026-12-16T14:32:00Z"
    }
  ],
  "totalElements": 1,
  "totalPages": 1,
  "pageNumber": 0,
  "pageSize": 20
}
```
</details>

<details>
<summary><b>✅ PATCH /api/transactions/{id}/feedback</b></summary>

Records whether an analyst judged the transaction to be fraud (`true`) or legitimate (`false`). The value is stored on the transaction's fraud score.
</details>

<details>
<summary><b>📊 GET /api/dashboard/summary</b></summary>

**Response `200`**
```json
{
  "totalTransactions": 214,
  "flaggedRate": 0.079,
  "scoreDistribution": [
    { "bucket": "0.0-0.2", "count": 190 },
    { "bucket": "0.8-1.0", "count": 17 }
  ],
  "activeModelVersion": "v2",
  "avgFraudProbability": 0.0762
}
```
`flaggedRate` is the share of transactions the **model flagged**, not the real fraud rate.
</details>

<details>
<summary><b>📉 GET /api/drift/metrics?feature=amount_log</b></summary>

**Response `200`**
```json
[
  {
    "featureName": "amount_log",
    "windowStart": "2026-12-10T00:00:00Z",
    "windowEnd": "2026-12-17T00:00:00Z",
    "driftScore": 0.08,
    "thresholdBreached": false
  }
]
```
Each row also carries its sample count and an insufficient-data flag; `driftScore` is `null` when the window had too few observations.
</details>

<details>
<summary><b>🔁 POST /api/model/retrain &nbsp;·&nbsp; 🗂️ GET /api/model/versions</b></summary>

**Retrain — Response `202`**
```json
{ "jobId": "retrain-2026-12-17-01", "status": "STARTED" }
```
Job states: `STARTED` → `TRAINING` → `COMPLETED` or `FAILED`.
**Errors:** `403` non-admin

**Versions — Response `200`**
```json
[
  {
    "version": "v2",
    "trainedAt": "2026-12-14T10:17:30Z",
    "prAuc": 0.78062,
    "precision": 0.31892,
    "recall": 0.78667,
    "active": true
  }
]
```
</details>

<details>
<summary><b>🤖 POST /api/assistant/chat</b></summary>

**Request**
```json
{
  "message": "What is PR-AUC?",
  "history": [],
  "context": { "route": "/dashboard", "role": "ANALYST" }
}
```
`message` is limited to 1,500 characters and `history` to the last 10 turns. On a transaction page, `context` can also carry that transaction's risk tier, probability and SHAP features.

**Response `200`**
```json
{ "reply": "PR-AUC summarizes ...", "source": "llm" }
```
`source` is `llm` when the provider answered and `fallback` when the built-in FAQ answered. Requests are rate limited per user (`429` when exceeded).
</details>

<details>
<summary><b>🚨 Global error shape</b></summary>

```json
{
  "timestamp": "2026-12-17T14:32:00Z",
  "status": 400,
  "error": "VALIDATION_ERROR",
  "message": "amount must be positive",
  "path": "/api/transactions"
}
```
</details>

---

## 🎨 Frontend & Design System

RiskRadar's UI follows a **clean fintech/risk-tooling aesthetic**: a calm neutral base, one confident accent color, and color used *functionally* (risk tiers) rather than decoratively.

### Color Tokens

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--background` | `#F8FAFC` | `#0B1220` | Page background |
| `--surface` | `#FFFFFF` | `#131C2E` | Cards, tables |
| `--primary` | `#2563EB` | `#3B82F6` | Actions, links, active nav |
| `--text` | `#0F172A` | `#E2E8F0` | Body text |
| `--muted` | `#64748B` | `#94A3B8` | Secondary text |
| `--border` | `#E2E8F0` | `#1E293B` | Dividers |
| `--risk-low` | `#16A34A` | `#22C55E` | LOW badge |
| `--risk-medium` | `#D97706` | `#F59E0B` | MEDIUM badge |
| `--risk-high` | `#DC2626` | `#EF4444` | HIGH badge |

**Type:** Inter for UI · JetBrains Mono for IDs, refs and model versions · **Motion:** subtle fades, with `prefers-reduced-motion` respected.

### Pages

| Page | Route | Access | Highlights |
|---|---|---|---|
| **Login** | `/login` | Public | Split-screen layout, show/hide password, cold-start "waking up" message |
| **Register** | `/register` | Public | Live validation |
| **Dashboard** | `/dashboard` | Analyst + Admin | KPI cards, score distribution, tier donut, volume over time, highest-risk table, recent activity, drift overview, CSV/PNG export |
| **Transactions** | `/transactions` | Analyst + Admin | Risk chips, date range, debounced search, probability bars, pagination, row drawer, submit-transaction modal |
| **Transaction Detail** | `/transactions/:id` | Analyst + Admin | Risk gauge, SHAP bar chart, analyst feedback, copy reference |
| **Drift Monitoring** | `/drift` | Analyst + Admin | Heatmap, per-feature trend with 0.20 threshold, "Understanding drift" guide |
| **Administration** | `/admin` | **Admin only** | Model registry, version comparison chart, register-version modal, retrain with confirmation |

### 🤖 Assistant & Guided Tour

- A floating button (bottom-right) opens a chat panel; `Ctrl/Cmd + K` opens it and `Esc` closes it.
- It knows the current route, the user's role and, on a transaction page, that transaction's risk tier and SHAP features.
- Replies render Markdown and offer copy, regenerate and clear; history is kept per user in `sessionStorage`.
- The widget is lazy-loaded so it does not slow the first page load.
- The guided tour highlights page elements through `data-tour` attributes and remembers, per user, whether it has been shown.

---

## 📁 Project Structure

```
Risk-Radar/
├── backend/
│   ├── src/main/java/com/frauddetect/
│   │   ├── config/            # SecurityConfig, WebClientConfig
│   │   ├── controller/        # Auth, Transaction, Dashboard, Drift, Model, Assistant, Health
│   │   ├── service/           # Business logic, FeatureEngineering, MlClient, DriftMonitoring, Assistant
│   │   ├── repository/        # Spring Data JPA repositories
│   │   ├── entity/            # User, Transaction, FraudScore, DriftMetric, ModelVersion
│   │   ├── dto/               # request/ and response/ DTOs
│   │   ├── security/          # JwtAuthFilter, JwtUtil
│   │   ├── exception/         # GlobalExceptionHandler + custom exceptions
│   │   └── FraudDetectionApplication.java
│   ├── src/main/resources/    # application.yml, application-docker.yml
│   ├── src/test/java/         # Unit + integration tests
│   ├── pom.xml
│   └── Dockerfile
│
├── ml-service/
│   ├── app/
│   │   ├── main.py                  # FastAPI: /score, /train, /model/info, /health
│   │   ├── feature_engineering.py   # Feature definitions for training + scoring
│   │   ├── model_loader.py          # Loads model, SHAP explainer, metadata
│   │   └── schemas.py               # Pydantic models
│   ├── training/                    # Training and data-simulation scripts
│   ├── models/                      # Versioned artifacts (v1/, v2/, …)
│   ├── tests/
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── pages/             # Login, Register, Dashboard, Transactions, Detail, Drift, Admin
│   │   ├── components/        # ui/ design system, charts, AssistantWidget, GuidedTour, …
│   │   ├── api/               # Axios client + API modules
│   │   ├── context/           # Auth, theme and notification providers
│   │   ├── lib/               # Date/time and export helpers
│   │   └── App.tsx
│   ├── vercel.json
│   ├── package.json
│   └── Dockerfile
│
├── database/
│   ├── init.sql               # Schema for local bootstrap
│   └── migrations/            # Manual SQL migrations for existing databases
├── scripts/                   # seed_demo_transactions.py
├── benchmarks/                # Load-test and profiling scripts + RESULTS.md
├── docs/                      # DEPLOYMENT.md and other guides
├── .github/workflows/ci.yml   # GitHub Actions CI
├── docker-compose.yml
└── .env.example
```

---

## 🚀 Quick Start

### Option A: Docker Compose (recommended)

Prerequisites: Docker and Docker Compose.

```bash
git clone https://github.com/dhruvim-03/RiskRadar.git
cd RiskRadar
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

Open `.env` and fill every blank value with your own secrets. For example, generate strong values with:

```bash
openssl rand -base64 48
```

| Variable | Requirement |
|---|---|
| `POSTGRES_PASSWORD` | A unique strong password |
| `JWT_SECRET` | At least 32 random characters |
| `ML_SERVICE_INTERNAL_KEY` | A random value (must match the ML service's `INTERNAL_API_KEY`) |
| `BOOTSTRAP_ADMIN_USERNAME` / `BOOTSTRAP_ADMIN_PASSWORD` | Your first administrator account |

Then start everything:

```bash
docker compose up --build
```

The frontend is served at **http://localhost:5173** (`FRONTEND_PORT`). The ML service stays private inside the Compose network.

### Option B: Run the services manually

```bash
# 1. ML service
cd ml-service
python -m venv .venv && source .venv/bin/activate     # PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --port 8000

# 2. Backend (set the variables from .env.example in your shell first)
cd backend
mvn spring-boot:run

# 3. Frontend
cd frontend
npm install
npm run dev                                           # set VITE_API_BASE_URL to your backend's /api URL
```

For a database that already holds data, apply the SQL files in `database/migrations/` manually and in order, after taking a backup. New databases are bootstrapped from `database/init.sql`.

### 👤 First Run

1. Open the frontend and **register** an account (it starts as an Analyst).
2. Sign in and land on the Dashboard.
3. Submit a few transactions from the **Transactions** page, or run the seed script below.
4. Sign in as the bootstrap administrator and open **Administration** to review model versions.

### 🌱 Demo Data

`scripts/seed_demo_transactions.py` sends sampled ULB rows through the normal scoring endpoint, so every transaction receives a real model score and SHAP explanation. It needs the dataset CSV on your own machine and reads credentials from environment variables, never from files:

```powershell
$env:BASE_URL = "https://YOUR-BACKEND-URL"
$env:API_USERNAME = "YOUR_USERNAME"
$env:API_PASSWORD = "YOUR_PASSWORD"
python scripts/seed_demo_transactions.py --csv path/to/creditcard.csv --count 200 --fraud-count 15
```

> The script deliberately includes extra fraud rows (about 7.5% by default, against 0.17% in the real dataset). The dashboard's **flagged rate on seeded data is therefore a demo figure, not a real-world fraud rate.**

---

## ☁️ Deployment

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8'}}}%%
flowchart LR
    GH["🐙 GitHub<br/>main branch"] -->|"auto deploy"| V["▲ Vercel<br/>React frontend"]
    GH -->|"auto deploy (Docker)"| R1["🟣 Render<br/>Spring Boot API"]
    GH -->|"auto deploy (Docker)"| R2["🟣 Render<br/>FastAPI ML service"]
    V ==>|"HTTPS + JWT"| R1
    R1 ==>|"HTTPS + internal key"| R2
    R1 ==>|"JDBC (SSL)"| S[("🟢 Supabase<br/>PostgreSQL")]
    UP["⏱️ Uptime pinger<br/>(optional keep-alive)"] -.->|"GET /health"| R1
    UP -.->|"GET /health"| R2

    classDef host fill:#0B1220,stroke:#3B82F6,stroke-width:3px,color:#E2E8F0
    classDef store fill:#131C2E,stroke:#A78BFA,stroke-width:3px,color:#E2E8F0
    class GH,V,R1,R2,UP host
    class S store
```

| Service | Host | Notes |
|---|---|---|
| React frontend | Vercel | Project root `frontend`; set `VITE_API_BASE_URL` to the backend's `/api` URL and redeploy (Vite reads it at build time) |
| Spring Boot API | Render (Docker) | Set `SPRING_PROFILES_ACTIVE=docker`, database and secret variables, and `CORS_ALLOWED_ORIGINS` to the exact frontend origin |
| FastAPI ML service | Render (Docker) | Same `INTERNAL_API_KEY` as the backend's `ML_SERVICE_INTERNAL_KEY` |
| PostgreSQL | Supabase | Use the pooler connection string in JDBC form, with credentials in separate variables |

Free-tier services sleep when idle, so a request can chain two cold starts (backend, then ML service). An external uptime pinger on both `/health` endpoints keeps them warm. The full step-by-step guide is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

> **Model files on free hosting:** a model produced by retraining inside a running container can disappear when the instance restarts. Commit the artifacts you want to serve, or use persistent storage.

---

## 🔐 Environment Variables

Set values in your ignored `.env` file or hosting provider settings. Do not place server secrets in frontend code or Vite variables. Variable names only:

- **Spring Boot:** `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `ML_SERVICE_BASE_URL`, `ML_SERVICE_INTERNAL_KEY`, `ML_SERVICE_TIMEOUT`, `SERVER_PORT`, `SPRING_PROFILES_ACTIVE`, `CORS_ALLOWED_ORIGINS`, `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_PASSWORD`, `DEMO_ANALYST_ENABLED`, `DEMO_ANALYST_USERNAME`, `DEMO_ANALYST_PASSWORD`, `DRIFT_CRON`, `DRIFT_PSI_THRESHOLD`, `DRIFT_WINDOW_DAYS`, `DEMO_DRIFT_SEED_ENABLED`, `ASSISTANT_API_KEY`, `ASSISTANT_MODEL`, `ASSISTANT_PROVIDER`
- **FastAPI:** `MODEL_DIR`, `ACTIVE_MODEL_VERSION`, `PORT`, `INTERNAL_API_KEY`
- **Frontend:** `VITE_API_BASE_URL`, `VITE_API_TIMEOUT_MS`, `VITE_SITE_URL`
- **Docker Compose / PostgreSQL:** `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- **Seed script:** `BASE_URL`, `API_USERNAME`, `API_PASSWORD`

> Anything starting with `VITE_` is written into the public JavaScript bundle. Never put a password, token or API key in one.

---

## 🧪 Testing

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8'}}}%%
flowchart TB
    T["🧪 RiskRadar quality checks"] --> B["☕ Backend<br/>JUnit 5 · Mockito · Testcontainers"]
    T --> M["🐍 ML Service<br/>pytest"]
    T --> F["⚛️ Frontend<br/>TypeScript + Vite build"]
    B --> B1["JwtUtilTest"]
    B --> B2["FeatureEngineeringServiceTest<br/>⭐ no future data used"]
    B --> B3["Transaction service and controller tests<br/>real Postgres, mocked ML call"]
    B --> B4["Assistant tests<br/>validation · rate limiter · fallback"]
    M --> M1["test_feature_engineering<br/>⭐ no future data used"]
    M --> M2["test_score_endpoint<br/>probability in [0,1] · SHAP present · 422 on bad input"]
    F --> F1["tsc type-check"]
    F --> F2["vite production build"]
    CI["⚙️ GitHub Actions ci.yml<br/>runs on pushes and pull requests to main"] -.-> T

    classDef root fill:#0B1220,stroke:#3B82F6,stroke-width:4px,color:#E2E8F0
    classDef grp fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    classDef leaf fill:#131C2E,stroke:#A78BFA,stroke-width:3px,color:#E2E8F0
    class T,CI root
    class B,M,F grp
    class B1,B2,B3,B4,M1,M2,F1,F2 leaf
```

### Running the checks

```bash
# Backend
cd backend && mvn test

# ML service
cd ml-service && python -m pytest tests/ -v

# Frontend (type-check + production build)
cd frontend && npm ci && npm run build
```

### What CI does

The workflow in `.github/workflows/ci.yml` runs the three commands above on every push and pull request to `main`. It does **not** deploy: Vercel and Render redeploy through their own GitHub integrations.

### Honest status

- ML service: 8 tests passed in the last recorded local run.
- Frontend: the build is a compile and bundle check. There is no automated UI test suite yet.
- Code coverage has not been measured, so a test count alone does not establish coverage.

### Edge cases covered

- Duplicate `transactionRef`
- Negative `amount`
- Missing `accountId`
- ML service timeout / 500
- Expired JWT
- Non-admin calling `/api/model/retrain`
- Assistant input validation, rate limiting and no-key fallback

---

## ⚡ Performance Measurements

A local load test against the **FastAPI `/score` endpoint only** (model v2, synthetic requests, 60-second window per level, five warm-up requests each, on a Windows machine with an Intel Core i7-13650HX and about 25 GB RAM). The raw data and method are in `benchmarks/`.

| Concurrent users | p50 | p95 | p99 | Successful req/s | Error rate |
|---|---|---|---|---|---|
| 1 | 14.9 ms | 16.6 ms | 17.5 ms | 66.0 | 0% |
| 10 | 126.6 ms | 146.3 ms | 158.1 ms | 79.9 | 0% |
| 50 | 619.8 ms | 706.9 ms | 767.6 ms | 89.7 | 0% |

Model profiling (median, 500 iterations after 25 warm-ups, excluding HTTP and feature-vector construction):

| Operation | p50 |
|---|---|
| XGBoost `predict_proba` | 3.9 ms |
| SHAP `shap_values` | 4.9 ms |
| Inference + SHAP + response assembly | 9.1 ms |

> **Scope warning:** these numbers bypass Spring Boot and PostgreSQL. They are **not** end-to-end application latency or full-stack throughput. Hosted free-tier latency is also dominated by cold starts.

---

## 🛡️ Security

| Area | Measure |
|---|---|
| **Passwords** | BCrypt hashing, never stored in plain text |
| **Sessions** | Stateless JWT with expiry; expired tokens rejected, and the client returns the user to login |
| **Authorization** | Role-based `@PreAuthorize` on admin endpoints, mirrored by client route guards |
| **Service isolation** | Compose keeps the ML service off host ports; the split free-tier deployment requires a public ML URL and the shared API key on non-health routes |
| **Secrets** | Environment variables only; `.env` is gitignored; the assistant's LLM key lives only on the backend |
| **Input validation** | `jakarta.validation` (backend), Pydantic (ML), form validation (frontend) |
| **Assistant guardrails** | Length and history limits, per-user rate limit, answers limited to RiskRadar and related ML topics, graceful built-in fallback |
| **CORS** | Restricted to the origins listed in `CORS_ALLOWED_ORIGINS` |
| **Database** | Row Level Security enabled on the Supabase tables so the public API exposes nothing; the backend connects as the owner role |

**Production hardening notes:** terminate TLS at a reverse proxy or the hosting platform · set `CORS_ALLOWED_ORIGINS` to the real frontend domain · rotate `JWT_SECRET` and the internal API key per environment · use managed PostgreSQL · keep admin onboarding invite-only.

---

## 🧭 Design Decisions & Known Limitations

| Topic | Decision or limitation |
|---|---|
| **Ground truth on live traffic** | The ULB dataset is used for training and offline evaluation. Live transactions are scored but unlabeled, apart from optional analyst feedback. |
| **Single public dataset** | Results may not generalize to other populations or banks. |
| **Few positive examples** | The test period contains only 75 fraud cases, so metrics carry uncertainty, and there is no separate validation split. |
| **Synthetic account IDs in training** | The public dataset has no account identifiers, so training assigns transactions to 5,000 simulated accounts to build behavioral features. The live backend computes the same features from real stored account history, so the learned patterns are not evidence of real cardholder behavior. |
| **Missing PCA values in manual submissions** | The submit form sends no `v1`–`v28` values, so they default to `0` and the resulting score differs from a complete dataset row. |
| **Timestamp ties in Python** | `time_since_last_tx_per_account` can return `0` for identical timestamps, unlike the Java strict rule. |
| **Two different thresholds** | Saved precision/recall use `≥ 0.30`; the HIGH tier uses `> 0.70`. |
| **Evaluation script scope** | The metrics-check script trains fresh models; it does not evaluate the saved `v2` artifact. |
| **Retraining data fallback** | If no `creditcard.csv` is found, retraining uses 5,000 synthetic rows at a 3% fraud rate. A Git-based deployment does not contain the dataset. |
| **Registry vs loaded model** | An active database registry entry does not by itself prove which model FastAPI has in memory, and the loader can fall back to a bootstrap model if artifacts fail to load. |
| **Retrain status timing** | A job may report `COMPLETED` slightly before the model reload finishes. |
| **PSI assumptions** | Equal expected bin proportions can be inaccurate for discrete or repeated-value features, and PSI does not measure precision or recall directly. |
| **Dashboard data loading** | Some charts are computed in the browser from fetched transaction pages, which will not scale to very large datasets. |
| **Demo dashboard** | The live data is a seeded sample with a deliberately raised fraud share. |
| **Synchronous ML call** | Scoring is a blocking call from the backend, acceptable at this scope; a queue-based design is a next step. |
| **Retraining** | Manual and admin-triggered; automatic scheduling is a future enhancement. |
| **Model versioning** | Simple `models/v{n}/` folders plus an `is_active` flag: one active version at a time, no blue/green. |
| **Open registration** | Anyone can create an Analyst account. A real product would make accounts invite-only. |
| **No upstream payment system** | Transactions are submitted directly through the API to simulate one. |
| **Cold starts** | Free hosting can delay the first request by 2–3 minutes. |
| **Python versions** | The Python version used in CI and in the ML Dockerfile should be kept identical. |

These limitations do not make the project worthless. They define the boundaries of what the evidence supports.

---

## 🗺️ Roadmap

- [x] ✅ Analyst feedback endpoint (`PATCH /api/transactions/{id}/feedback`)
- [x] 🌱 Transaction seeding script for demos
- [x] 🤖 Contextual AI assistant and guided tour
- [x] 📉 Real PSI drift with a minimum-sample guard
- [ ] 🔁 Use analyst feedback labels to evaluate or retrain the model
- [ ] 🧪 Reproducible evaluation script that loads the saved model artifact, with a validation split
- [ ] 💾 Persistent model storage for retrained artifacts
- [ ] ⏱️ Fix identical-timestamp handling in the Python feature code
- [ ] 🧩 Frontend unit and end-to-end tests
- [ ] ⚡ Async scoring through a message queue
- [ ] 🔄 Scheduled automatic retraining
- [ ] 🔔 Alerting (email / Slack) on drift breaches and HIGH-risk spikes
- [ ] 🔀 Blue/green model rollout with shadow scoring
- [ ] 🔑 Invite-only admin onboarding
- [ ] 📈 Week-over-week trend indicators on dashboard cards

---

## 👩‍💻 Author

**Dhruvi Mishra**
Third-year B.Tech Computer Science (AI & ML) · Full-stack developer

[![GitHub](https://img.shields.io/badge/GitHub-dhruvim--03-181717?style=for-the-badge&logo=github)](https://github.com/dhruvim-03/RiskRadar)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/dhruvi-mishra-a86115288)

---

<div align="center">

### 📡 RiskRadar

*Score fast. Explain clearly. Watch the drift.*

⭐ If you found this project useful, consider giving it a star!

</div>
