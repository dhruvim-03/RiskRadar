# RiskRadar Documentation

RiskRadar is a portfolio-ready fraud scoring and analyst workflow platform. It combines Java 17 / Spring Boot 3, Python 3.11 / FastAPI, XGBoost with SHAP explanations, React 18 / TypeScript, and PostgreSQL 15.

## Architecture

```text
Browser ──> React/Nginx ── /api ──> Spring Boot ──> PostgreSQL
                                         │
                                         └── private Docker network + API key ──> FastAPI/XGBoost
```

The browser reaches the backend through the Nginx `/api` proxy. Compose does not publish the backend, ML service, or database ports to the host. The ML service requires its shared internal API key on scoring, training, status, and model-info routes. Health is the only public ML route; its OpenAPI docs are disabled.

## Features

- Leakage-conscious account velocity features use only transactions strictly before the transaction being scored.
- Each score includes the probability, risk tier, model version, and top signed SHAP contributions.
- Analysts can investigate transactions, filter history, and record confirmed-fraud feedback.
- PSI monitoring reports feature drift against configured thresholds.
- Administrators can trigger retraining, poll job status, and activate new models. Completed retrains update the backend model registry; model artifacts persist in a named Docker volume.
- Public registration always creates an Analyst. An Administrator is provisioned at startup from private deployment configuration.

## Docker Compose demo

Requirements: Docker Desktop / Docker Engine with Compose v2, and PowerShell or a compatible shell.

1. Copy the environment template and generate three distinct random values (database password, JWT secret, ML service key) plus a unique Administrator password. For example, run `python -c "import secrets; print(secrets.token_urlsafe(48))"` four times and paste the generated strings into `.env`.

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `BOOTSTRAP_ADMIN_USERNAME` and `BOOTSTRAP_ADMIN_PASSWORD` in `.env`. Set `CORS_ALLOWED_ORIGINS` to the site's origin if it differs from `http://localhost:5173`. Keep `.env` private; it is ignored by Git.

2. Build and start the stack:

   ```powershell
   docker compose up --build
   ```

3. Open [http://localhost:5173](http://localhost:5173). Register a least-privilege Analyst or sign in using the bootstrap Administrator account. Only the frontend is published to the host.

To shut down while preserving database and model artifacts, run `docker compose down`. To deliberately reset demo state, run `docker compose down -v` (this deletes the named database and model volumes).

For a public portfolio URL, use the [deployment guide](DEPLOYMENT.md). The Vercel frontend needs a public Spring API URL at build time, and the backend must allow the exact frontend origin.

### Public hosting boundary

Compose binds the frontend to `127.0.0.1` by default. For a public resume demo, put a TLS reverse proxy in front of this port, use HTTPS, set `CORS_ALLOWED_ORIGINS` to the public site origin, configure host-level firewall rules, and store secrets in the host's secret manager. Do not expose ports 5432, 8000, or 8080 publicly. The included Compose setup is a secure local/demo baseline; it does not itself provide TLS termination, backups, centralized logging, or an external secret manager.

## Local development without Docker

The `local` Spring profile uses an in-memory H2 database and seeds disposable demo accounts (`analyst1` and `admin1`, password `StrongPass123!`). This profile is for local development only.

1. Start the ML service in one terminal:

   ```powershell
   cd ml-service
   $env:INTERNAL_API_KEY = "local-only-ml-key-change-this-before-deploying-123456789"
   python -m pip install -r requirements.txt
   uvicorn app.main:app --port 8000 --reload
   ```

2. Start the backend in a second terminal:

   ```powershell
   cd backend
   mvn -Dspring-boot.run.profiles=local spring-boot:run
   ```

3. Start the UI in a third terminal:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

4. (Optional) Stream sample transactions from another terminal:

   ```powershell
   cd ml-service
   python training/simulate_transactions.py --count 25 --delay 0.5 --fraud-ratio 0.20
   ```

   For a Compose run, point the simulator through the published frontend proxy and use an account you created in the UI:

   ```powershell
   $env:DEMO_API_BASE_URL = "http://localhost:5173/api"
   $env:DEMO_USERNAME = "your-analyst-username"
   $env:DEMO_PASSWORD = "your-analyst-password"
   python training/simulate_transactions.py --count 25 --delay 0.5 --fraud-ratio 0.20
   ```

The simulator authenticates using the local demo Analyst account. Keep the ML service key in the ML service environment; Spring's local profile is already configured with the matching local-only value.

## API outline

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an Analyst account |
| POST | `/api/auth/login` | Public | Get a JWT |
| POST | `/api/transactions` | Analyst | Score and store a transaction |
| GET | `/api/transactions` | Analyst | Search and paginate transaction history |
| GET | `/api/transactions/{id}` | Analyst | Retrieve transaction and score details |
| PATCH | `/api/transactions/{id}/feedback` | Analyst | Record fraud feedback |
| GET | `/api/dashboard/summary` | Analyst | Dashboard totals and risk distribution |
| GET / POST | `/api/drift/metrics`, `/api/drift/compute` | Analyst | Read or compute drift metrics |
| GET | `/api/model/versions` | Analyst | Inspect registered versions |
| POST | `/api/model/retrain` | Admin | Start a retraining job |
| GET | `/api/model/jobs/{jobId}` | Admin | Poll status and sync a completed version |

## Verification

Run the verification suites before publishing changes:

```powershell
cd frontend; npm ci; npm run build
cd ../backend; mvn test
cd ../ml-service; python -m pip install -r requirements.txt; python -m pytest tests/ -v
```

The frontend build checks TypeScript and Vite packaging. Backend and ML tests cover transaction validation/workflows, role boundaries, score request validation, internal-key enforcement, and model behavior.
