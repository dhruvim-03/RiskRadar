<div align="center">

# 📡 RiskRadar

### AI-Powered Fraud Detection & Monitoring

**Score every transaction in real time. Understand every decision. Catch model drift before it costs you.**

<br/>

![Java](https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.14-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-ML_Service-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Vite-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-Model-EC6B23?style=for-the-badge)
![SHAP](https://img.shields.io/badge/SHAP-Explainable_AI-8A2BE2?style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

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

**RiskRadar** is a full-stack, real-time transaction fraud detection platform. It ingests financial transactions, scores each one with a trained machine-learning model, **explains why** a transaction was flagged using SHAP, stores the results, and continuously **monitors whether incoming data is drifting** away from what the model was trained on. Everything is surfaced through a polished analyst dashboard.

It is built as three cooperating services plus a database:

| Service | Role |
|---|---|
| ⚛️ **React Frontend** | Analyst & admin dashboard. Talks *only* to the backend. |
| ☕ **Spring Boot Backend** | Single source of truth: auth, persistence, business logic, feature engineering, drift job, ML orchestration. |
| 🐍 **FastAPI ML Service** | Scoring service that loads an XGBoost model and SHAP explainer; no database access. Compose keeps it private, while the documented free split-service deployment exposes it publicly with a shared API key on non-health routes. |
| 🐘 **PostgreSQL** | Stores users, transactions, scores, drift metrics, and model versions. |

> **In one sentence:** RiskRadar combines a transaction scoring pipeline with explainability, drift tracking, and model lifecycle tooling.

### Live URLs

This repository does not contain provisioned production URLs. Set these links after deployment:

- Frontend (Vercel): **Not deployed**
- Spring Boot API (Render): **Not deployed**
- FastAPI ML service (Render): **Not deployed**
- Database: Supabase managed PostgreSQL; no public application URL

See [the deployment guide](docs/DEPLOYMENT.md). Free services may sleep or pause; the first load can take **2–3 minutes**.

---

## 💡 Why RiskRadar?

Manual fraud review doesn't scale, and naive ML fraud models **silently fail in production** when no one is watching them. RiskRadar addresses this with four principles:

- 🎯 **Imbalance-aware:** **PR-AUC** is the primary metric. Dataset prevalence depends on the input file; the built-in fallback generator uses synthetic data at a 3% fraud rate.
- 🔒 **Leakage-safe:** every velocity/rolling feature is computed *strictly* from transactions with an earlier timestamp. This is enforced by automated tests.
- 🔍 **Explainable by default:** every score ships with the top SHAP feature contributions. Explainability is mandatory, not optional.
- 📉 **Drift-aware:** a scheduled job compares live feature distributions against the training-time reference using **Population Stability Index (PSI)** and raises breach alerts.

---

## ✨ Features

### 🧑‍💼 For Analysts

- 🔐 **JWT authentication** with role-based access control
- ⚡ **Real-time scoring** — submit a transaction, get a fraud probability and risk tier instantly
- 📋 **Transaction explorer** — paginated, filterable by risk tier, date range, and search (`transactionRef` / `accountId`)
- 🧠 **Per-transaction explanations** — SHAP top-contributor bar chart (red pushes toward fraud, green toward legitimate)
- 📊 **Dashboard** — total volume, flagged rate, average fraud probability, active model version, score distribution
- 📉 **Drift monitoring** — PSI over time per feature, with a visible 0.2 breach threshold line
- 🤖 **RiskRadar Assistant** — contextual help for dashboard workflows, risk tiers, model metrics, and SHAP explanations

### 🛠️ For Admins

Everything an analyst can do, plus:

- 🔁 **One-click model retraining** with a confirmation dialog and live job-status polling
- 🗂️ **Model version history** — PR-AUC, precision, recall per version, active version highlighted, PR-AUC trend sparkline

### 🎨 Product Polish

- 🌗 Light / dark mode with a persistent toggle
- 📱 Responsive down to 360px (sidebar collapses to a hamburger top bar)
- ♿ Accessible: keyboard navigation, chart `aria-label`s, WCAG-AA contrast, risk tier always shown as text plus color
- 💀 Skeleton loaders, retry-capable error states, and actionable empty states on every page

---

## 🏗️ System Architecture

The browser talks only to the Spring Boot API. For the documented hosted topology, traffic flows Vercel → Render Spring Boot API → Render FastAPI ML service, and Spring Boot connects to Supabase PostgreSQL.

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8','fontFamily':'Inter, sans-serif'}}}%%
flowchart TB
    U(["👤 Analyst / Admin<br/>(Browser)"])

    subgraph FE["⚛️ FRONTEND — React 18 + Vite + TypeScript"]
        direction TB
        FE1["Pages: Login · Register · Dashboard<br/>Transactions · Detail · Drift · Admin"]
        FE2["Axios client + JWT interceptors<br/>ProtectedRoute (role guard)"]
    end

    subgraph BE["☕ BACKEND — Spring Boot 3 (Java 17) · PUBLIC"]
        direction TB
        BE1["Controllers<br/>Auth · Transaction · Dashboard · Drift · Model"]
        BE2["Services<br/>FeatureEngineering · MlClient · DriftMonitoring · Model"]
        BE3["Repositories (Spring Data JPA)"]
        BE4["Security: JWT filter · BCrypt · @PreAuthorize"]
        BE1 --> BE2 --> BE3
        BE4 -.protects.-> BE1
    end

    subgraph ML["🐍 ML SERVICE — FastAPI · SERVER-TO-SERVER"]
        direction TB
        ML1["/score · /train · /model/info"]
        ML2["XGBoost model + SHAP TreeExplainer<br/>(loaded in memory at startup)"]
        ML1 --> ML2
    end

    DB[("🐘 Supabase PostgreSQL<br/>users · transactions · fraud_scores<br/>drift_metrics · model_versions")]
    ART[["📦 Model Artifacts<br/>ml-service/models/v{n}/"]]

    U ==>|"HTTPS"| FE
    FE ==>|"REST/JSON + JWT"| BE
    BE ==>|"REST/JSON + internal API key"| ML
    BE3 ==>|"JDBC"| DB
    ML2 ==>|"reads / writes"| ART
    ML -.->|"registers new version<br/>(callback)"| BE

    classDef fe fill:#0B1220,stroke:#3B82F6,stroke-width:4px,color:#E2E8F0
    classDef be fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    classDef ml fill:#0B1220,stroke:#F59E0B,stroke-width:4px,color:#E2E8F0
    classDef store fill:#131C2E,stroke:#A78BFA,stroke-width:4px,color:#E2E8F0
    class FE,FE1,FE2 fe
    class BE,BE1,BE2,BE3,BE4 be
    class ML,ML1,ML2 ml
    class DB,ART store
```

### Architectural Principles

| Principle | How it's enforced |
|---|---|
| **Single source of truth** | Only Spring Boot reads/writes PostgreSQL. |
| **ML is pure computation** | The Python service is stateless per request and never touches the database. |
| **ML service access** | Docker Compose keeps port `8000` private locally. In the documented split Render deployment, FastAPI has a public service URL and protects scoring/admin routes with the shared internal API key. |
| **One translation point** | The `MlClient` DTO layer converts Python `snake_case` to Java/JSON `camelCase`; the frontend never sees `snake_case`. |
| **Feature parity** | `feature_engineering.py` is shared by training and live scoring to prevent train/serve skew. |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Java 17 · Spring Boot 3.x · Spring Web · Spring Security · Spring Data JPA · Lombok |
| **Auth** | JWT (`jjwt`) · BCrypt password hashing · role-based `@PreAuthorize` |
| **Database** | PostgreSQL 15 · JSONB columns for SHAP output and raw features |
| **ML Service** | Python 3.14 · FastAPI · scikit-learn · XGBoost · SHAP · pandas · joblib |
| **Frontend** | React 18 · Vite · TypeScript · React Router · Axios |
| **UI / Styling** | Tailwind CSS · shadcn/ui · lucide-react · Recharts |
| **Typography** | Inter (UI) · JetBrains Mono (IDs, refs, versions) |
| **Build tools** | Maven · pip / venv · npm |
| **Containers** | Docker · Docker Compose |
| **Testing** | JUnit 5 · Mockito · Testcontainers · pytest · Jest / RTL |

---

## 🧠 Machine Learning Pipeline

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8'}}}%%
flowchart TB
    A[("📁 Optional creditcard.csv<br/>or 5,000-row synthetic fallback<br/>configured at 3% fraud")] --> B["🧹 Preprocessing"]
    B --> C["⚙️ Feature engineering<br/>(shared feature_engineering.py)"]
    C --> D["⏳ Temporal train / test split<br/>(no shuffling across time)"]
    D --> E["📈 Baseline: Logistic Regression"]
    D --> F["🚀 XGBoost<br/>scale_pos_weight = train negatives / positives"]
    E --> G["📏 Evaluation"]
    F --> G
    G --> H["PR-AUC (primary) · Precision · Recall<br/>Confusion matrix"]
    F --> I["🔍 Fit SHAP TreeExplainer"]
    H --> J["💾 Serialize<br/>model.joblib + shap_explainer.pkl"]
    I --> J
    J --> K["🗂️ models/v{n}/ + model_versions row"]
    K --> L["⚡ FastAPI /score<br/>(model held in memory)"]

    classDef data fill:#131C2E,stroke:#A78BFA,stroke-width:4px,color:#E2E8F0
    classDef step fill:#0B1220,stroke:#3B82F6,stroke-width:4px,color:#E2E8F0
    classDef prod fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    class A,K data
    class B,C,D,E,G,H,I,J step
    class F,L prod
```

### Dataset

When `data/creditcard.csv` (or one of the training script's documented relative paths) is available, training reads that CSV, which is expected to use the ULB Credit Card Fraud schema (`Time`, `Amount`, `V1`–`V28`, `Class`). The repository does not include that dataset. Without it, training generates **5,000 synthetic ULB-representative rows at a configured 3% fraud rate**; those rows are not the ULB dataset and should not be described as such.

### Engineered Features

| Feature | Meaning |
|---|---|
| `amount_log` | Log-scaled transaction amount |
| `hour_of_day` | Hour extracted from transaction time |
| `tx_count_last_1h_per_account` | Account's transaction count in the previous hour |
| `tx_count_last_24h_per_account` | Account's transaction count in the previous 24 hours |
| `avg_amount_last_24h_per_account` | Account's average amount over the previous 24 hours |
| `time_since_last_tx_per_account` | Seconds since the account's previous transaction |
| `V1` – `V28` | Raw PCA components |

### 🔒 Leakage Prevention

All rolling and velocity features use **only transactions with a timestamp strictly earlier than the current one**. The train/test split is temporal: rows are sorted by time and divided into the first 80% for training and final 20% for testing. The built-in generator does not create validation rows. The feature calculation has dedicated tests (`FeatureEngineeringServiceTest` in Java and `test_feature_engineering.py` in Python).

### 🎯 Why PR-AUC and Not Accuracy?

Fraud is the minority class in the intended use case, so accuracy alone can hide poor fraud detection. **Precision-Recall AUC** is the primary ranking metric, alongside precision and recall at the chosen operating threshold. Report the prevalence from the exact dataset used: the built-in fallback is synthetic and configured at 3% fraud.

### 🏷️ Risk Tiers

| Tier | Probability range | Badge |
|---|---|---|
| **LOW** | `< 0.3` | 🟢 |
| **MEDIUM** | `0.3 – 0.7` | 🟠 |
| **HIGH** | `> 0.7` | 🔴 |



## 📉 Drift Monitoring

Models degrade silently when live data stops resembling training data. RiskRadar tracks this with the **Population Stability Index (PSI)**.

```
PSI = Σ ( actual% − expected% ) × ln( actual% / expected% )
```

| PSI value | Interpretation |
|---|---|
| `< 0.1` | 🟢 Stable |
| `0.1 – 0.2` | 🟡 Moderate shift, watch closely |
| `> 0.2` | 🔴 **Breach** — significant drift, `threshold_breached = true` |

**Methodology**

1. A reference distribution per feature is saved as JSON at training time.
2. A `@Scheduled` job in Spring Boot runs every N hours, pulling the latest window of engineered features from PostgreSQL.
3. PSI is computed per feature against the reference and written to `drift_metrics`.
4. The Drift page charts PSI over time with a horizontal threshold line at 0.2 and lists all features worst-first.

Drift is computed as a **batch job**, deliberately *not* per request, so it adds zero latency to the scoring path — matching how production systems do it.

---

## 🧩 Backend Structure

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#22C55E','lineColor':'#94A3B8'}}}%%
flowchart TB
    C["🎮 Controllers<br/>Auth · Transaction · Dashboard · Drift · Model"] --> S["⚙️ Services<br/>Auth · Transaction · FeatureEngineering<br/>MlClient · Dashboard · DriftMonitoring · Model"]
    S --> R["🗃️ Repositories<br/>User · Transaction · FraudScore<br/>DriftMetric · ModelVersion"]
    R --> E["🧱 Entities<br/>User · Transaction · FraudScore<br/>DriftMetric · ModelVersion"]
    E --> DB[("🐘 PostgreSQL")]
    S --> ML["🐍 ML Service (via MlClient)"]
    SEC["🔐 Security<br/>JwtAuthFilter · JwtUtil · SecurityConfig"] -.-> C
    EX["🚨 GlobalExceptionHandler"] -.-> C

    classDef layer fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    classDef ext fill:#131C2E,stroke:#A78BFA,stroke-width:4px,color:#E2E8F0
    classDef cross fill:#0B1220,stroke:#F59E0B,stroke-width:4px,color:#E2E8F0
    class C,S,R,E layer
    class DB,ML ext
    class SEC,EX cross
```

- **Validation:** `jakarta.validation` on every request DTO (`@NotNull`, `@Positive`, …)
- **Errors:** one `@ControllerAdvice` returns a consistent JSON error shape
- **ML failures:** `MlClient` wraps timeouts/5xx in `MlServiceException`, surfaced as `502`
- **Logging:** SLF4J at INFO for every request, ERROR for failures (including ML-unreachable)

---

## 📚 API Reference

All endpoints use **camelCase JSON**. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | — | Create a user account |
| `POST` | `/api/auth/login` | — | Authenticate and receive a JWT |
| `POST` | `/api/transactions` | Analyst / Admin | Submit a transaction and get a real-time score |
| `GET` | `/api/transactions` | Analyst / Admin | Paginated, filterable transaction list |
| `GET` | `/api/transactions/{id}` | Analyst / Admin | Full transaction detail |
| `GET` | `/api/transactions/{id}/explanation` | Analyst / Admin | SHAP explanation only |
| `GET` | `/api/dashboard/summary` | Analyst / Admin | Aggregate dashboard statistics |
| `GET` | `/api/drift/metrics` | Analyst / Admin | Drift history (optionally by `feature`) |
| `POST` | `/api/model/retrain` | **Admin** | Trigger model retraining |
| `GET` | `/api/model/versions` | Analyst / Admin | All model versions with metrics |

<details>
<summary><b>🔐 POST /api/auth/register</b></summary>

**Request**
```json
{ "username": "YOUR_USERNAME", "password": "YOUR_PASSWORD", "role": "ANALYST" }
```
**Response `201`**
```json
{ "id": 1, "username": "YOUR_USERNAME", "role": "ANALYST" }
```
**Errors:** `400` validation · `409` username taken
</details>

<details>
<summary><b>🔑 POST /api/auth/login</b></summary>

**Request**
```json
{ "username": "YOUR_USERNAME", "password": "YOUR_PASSWORD" }
```
**Response `200`**
```json
{ "token": "eyJhbGciOi...", "role": "ANALYST", "expiresIn": 3600 }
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
  "transactionTime": "2026-09-17T14:32:00Z",
  "rawFeatures": { "v1": -1.23, "v2": 0.44 }
}
```
**Response `201`**
```json
{
  "transactionId": 501,
  "fraudProbability": 0.87,
  "riskTier": "HIGH",
  "shapTopFeatures": [
    { "feature": "txCountLast1h", "value": 6, "contribution": 0.31 },
    { "feature": "amountLog", "value": 8.43, "contribution": 0.18 }
  ],
  "modelVersion": "v3"
}
```
**Errors:** `400` validation · `409` duplicate `transactionRef` · `502` ML service unreachable
</details>

<details>
<summary><b>📋 GET /api/transactions?riskTier=HIGH&page=0&size=20</b></summary>

**Response `200`**
```json
{
  "content": [
    {
      "transactionId": 501,
      "accountId": "ACC-88213",
      "amount": 4599.00,
      "riskTier": "HIGH",
      "fraudProbability": 0.87,
      "transactionTime": "2026-09-17T14:32:00Z"
    }
  ],
  "totalElements": 1,
  "totalPages": 1
}
```
</details>

<details>
<summary><b>📊 GET /api/dashboard/summary</b></summary>

**Response `200`**
```json
{
  "totalTransactions": 12000,
  "flaggedRate": 0.021,
  "scoreDistribution": [
    { "bucket": "0.0-0.2", "count": 9000 },
    { "bucket": "0.8-1.0", "count": 250 }
  ],
  "activeModelVersion": "v3"
}
```
</details>

<details>
<summary><b>📉 GET /api/drift/metrics?feature=amountLog</b></summary>

**Response `200`**
```json
[
  {
    "featureName": "amountLog",
    "windowStart": "2026-09-10T00:00:00Z",
    "windowEnd": "2026-09-17T00:00:00Z",
    "driftScore": 0.24,
    "thresholdBreached": true
  }
]
```
</details>

<details>
<summary><b>🔁 POST /api/model/retrain &nbsp;·&nbsp; 🗂️ GET /api/model/versions</b></summary>

**Retrain — Response `202`**
```json
{ "jobId": "retrain-2026-09-17-01", "status": "STARTED" }
```
**Errors:** `403` non-admin · `409` retrain already in progress

**Versions — Response `200`**
```json
[
  {
    "version": "v3",
    "trainedAt": "2026-09-15T10:00:00Z",
    "prAuc": 0.91,
    "precision": 0.88,
    "recall": 0.79,
    "isActive": true
  }
]
```
</details>

<details>
<summary><b>🚨 Global error shape</b></summary>

```json
{
  "timestamp": "2026-09-17T14:32:00Z",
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

**Type:** Inter for UI · JetBrains Mono for IDs, refs and model versions · **Spacing:** 8px base unit, 1280px max width, 12px radius · **Motion:** subtle 150ms fades only.

### Pages

| Page | Route | Access | Highlights |
|---|---|---|---|
| **Login** | `/login` | Public | Show/hide password, inline 401 banner |
| **Register** | `/register` | Public | Live validation checkmarks, role segmented control |
| **Dashboard** | `/dashboard` | Analyst + Admin | 4 stat cards, score-distribution chart, recent high-risk panel |
| **Transactions** | `/transactions` | Analyst + Admin | Risk chips, date range, search, inline probability bars, pagination |
| **Transaction Detail** | `/transactions/:id` | Analyst + Admin | Fraud gauge, SHAP bar chart, collapsible raw features |
| **Drift Monitoring** | `/drift` | Analyst + Admin | Feature selector, PSI line chart with 0.2 threshold, worst-first table |
| **Administration** | `/admin` | **Admin only** | Retrain with confirm dialog, job polling, version history + sparkline |


## 📁 Project Structure

```
riskradar/
├── backend/
│   ├── src/main/java/com/frauddetect/
│   │   ├── config/            # SecurityConfig, JwtConfig, WebClientConfig
│   │   ├── controller/        # Auth, Transaction, Dashboard, Drift, Model
│   │   ├── service/           # Business logic, FeatureEngineering, MlClient, DriftMonitoring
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
│   │   ├── main.py                  # FastAPI: /score, /train, /model/info
│   │   ├── feature_engineering.py   # Shared by training + live scoring
│   │   ├── model_loader.py
│   │   └── schemas.py               # Pydantic models
│   ├── training/
│   │   ├── train.py
│   │   └── evaluate.py
│   ├── models/                # Versioned artifacts (v1/, v2/, …)
│   ├── notebooks/eda.ipynb
│   ├── tests/
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── pages/             # Login, Register, Dashboard, Transactions, Detail, Drift, Admin
│   │   ├── components/        # RiskBadge, ShapBarChart, FraudGauge, ProtectedRoute, …
│   │   ├── api/               # Axios client + API modules
│   │   ├── context/           # AuthContext
│   │   └── App.tsx
│   ├── package.json
│   └── Dockerfile
│
├── database/init.sql          # Schema DDL for local bootstrap
├── docs/README.md
├── docker-compose.yml
└── .env.example
```

---

### 👤 First Run

1. Open the frontend and **register** a user (Analyst or Admin).
2. Sign in — you land on the Dashboard.
3. Submit transactions through the API (or a seed/simulation script) to populate scores.
4. As an **Admin**, open **Administration** to review model versions or trigger a retrain.

---

## 🔐 Environment Variables

Set values in your ignored `.env` file or hosting provider settings. Do not place server secrets in frontend code or Vite variables. Variable names only:

- **Spring Boot:** `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `ML_SERVICE_BASE_URL`, `ML_SERVICE_INTERNAL_KEY`, `ML_SERVICE_TIMEOUT`, `SERVER_PORT`, `SPRING_PROFILES_ACTIVE`, `CORS_ALLOWED_ORIGINS`, `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_PASSWORD`, `DEMO_ANALYST_ENABLED`, `DEMO_ANALYST_USERNAME`, `DEMO_ANALYST_PASSWORD`, `ASSISTANT_API_KEY`, `ASSISTANT_MODEL`, `ASSISTANT_PROVIDER`
- **FastAPI:** `MODEL_DIR`, `ACTIVE_MODEL_VERSION`, `PORT`, `INTERNAL_API_KEY`
- **Frontend:** `VITE_API_BASE_URL`, `VITE_API_TIMEOUT_MS`
- **Docker Compose / PostgreSQL:** `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`

---

## 🧪 Testing

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#1E293B','primaryTextColor':'#E2E8F0','primaryBorderColor':'#3B82F6','lineColor':'#94A3B8'}}}%%
flowchart TB
    T["🧪 RiskRadar Test Suite"] --> B["☕ Backend<br/>JUnit 5 · Mockito · Testcontainers"]
    T --> M["🐍 ML Service<br/>pytest"]
    T --> F["⚛️ Frontend<br/>Jest · RTL"]
    B --> B1["JwtUtilTest"]
    B --> B2["FeatureEngineeringServiceTest<br/>⭐ no-leakage proof"]
    B --> B3["TransactionServiceTest"]
    B --> B4["TransactionControllerIT<br/>real Postgres, mocked ML call"]
    B --> B5["API contract tests<br/>happy path + every error status"]
    M --> M1["test_feature_engineering<br/>⭐ no future data used"]
    M --> M2["test_score_endpoint<br/>prob in [0,1] · SHAP non-empty · 422"]
    M --> M3["Model quality regression<br/>PR-AUC above floor"]
    F --> F1["ProtectedRoute redirects"]
    F --> F2["Login form shows 401 error"]

    classDef root fill:#0B1220,stroke:#3B82F6,stroke-width:4px,color:#E2E8F0
    classDef grp fill:#0B1220,stroke:#22C55E,stroke-width:4px,color:#E2E8F0
    classDef leaf fill:#131C2E,stroke:#A78BFA,stroke-width:3px,color:#E2E8F0
    class T root
    class B,M,F grp
    class B1,B2,B3,B4,B5,M1,M2,M3,F1,F2 leaf
```

### Running the tests

```bash
# Backend
cd backend && mvn test

# ML service
cd ml-service && pytest

# Frontend
cd frontend && npm test
```

### Edge Cases Covered

- Duplicate `transactionRef`
- Negative `amount`
- Missing `accountId`
- ML service timeout / 500
- Expired JWT
- Non-admin calling `/api/model/retrain`

### ⭐ The Two Tests That Matter Most

1. **Leakage test** — a feature computed for a transaction at time `T` must never use a transaction with time `> T`.
2. **PR-AUC regression test** — the held-out PR-AUC must stay above a fixed floor (e.g. `0.85`), so a bad retrain fails CI.

---

## 🛡️ Security

| Area | Measure |
|---|---|
| **Passwords** | BCrypt hashing, never stored in plain text |
| **Sessions** | Stateless JWT with expiry; expired tokens rejected |
| **Authorization** | Role-based `@PreAuthorize` on admin endpoints, mirrored by client route guards |
| **Service isolation** | Compose keeps the ML service off host ports; the split free-tier deployment requires a public ML URL and the shared API key on non-health routes |
| **Secrets** | Environment variables only; `.env` gitignored |
| **Input validation** | `jakarta.validation` (backend), Pydantic (ML), form validation (frontend) |
| **CORS** | Restricted to configured origins |

**Production hardening notes:** run behind an Nginx reverse proxy terminating TLS · set `CORS_ALLOWED_ORIGINS` to the real frontend domain · never expose port `8000` · use managed PostgreSQL · rotate `JWT_SECRET` per environment.

---

## 🧭 Design Decisions & Known Limitations

| Topic | Decision |
|---|---|
| **Ground truth on live traffic** | The ULB dataset is used for training and offline evaluation only. Live transactions are scored but unlabeled. |
| **Drift computation** | Scheduled batch job rather than per request, to avoid latency on the scoring path. |
| **Synchronous ML call** | Scoring is a blocking call from the backend — acceptable for MVP scope; a queue-based async design is a next step. |
| **Retraining** | Manual and Admin-triggered; automatic scheduling is a future enhancement. |
| **Model versioning** | Simple `models/v{n}/` folders plus an `is_active` flag — one active version at a time, no blue/green. |
| **Open registration** | The role selector on Register is an intentional **demo simplification**; a real product would make Admin accounts invite-only. |
| **No upstream payment system** | Transactions are submitted directly through the API to simulate one. |

---

## 🗺️ Roadmap

- [ ] ✅ Analyst feedback loop — `is_confirmed_fraud` flag settable via a small `PATCH` endpoint
- [ ] 🌱 Transaction simulation / seeding script for demos
- [ ] ⚡ Async scoring through a message queue
- [ ] 🔄 Scheduled automatic retraining
- [ ] 🔔 Alerting (email / Slack) on drift breaches and HIGH-risk spikes
- [ ] 🔀 Blue/green model rollout with shadow scoring
- [ ] 🔑 Invite-only admin onboarding
- [ ] 📈 Week-over-week trend indicators on dashboard cards

---

## 👩‍💻 Author

**Dhruvi**
Third-year B.Tech CSE (AI) · Full-stack MERN developer

[![GitHub](https://img.shields.io/badge/GitHub-<your--username>-181717?style=for-the-badge&logo=github)](https://github.com/dhruvim-03/RiskRadar)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin)](https://linkedin.com/in/<your-handle>)

---

<div align="center">

### 📡 RiskRadar

*Score fast. Explain clearly. Watch the drift.*

⭐ If you found this project useful, consider giving it a star!

</div>
