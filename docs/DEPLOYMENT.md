# Free portfolio demo deployment

This setup gives the React app a public Vercel URL, with Spring Boot and FastAPI as separate Render Docker web services and PostgreSQL on Supabase Free. It is for a portfolio demo; free services may sleep, pause, restart, lose local files, or reach plan limits. It is not an always-on production setup.

## Free-tier constraints to plan around

- Render Free web services sleep after 15 minutes without inbound traffic and take about a minute to wake. Each Free web service has 512 MB RAM and 0.1 CPU; the FastAPI/XGBoost/SHAP service may exceed that memory limit, so a free deployment is not guaranteed to stay healthy. Free service files are ephemeral and cannot receive private-network traffic, so FastAPI needs a public URL; its scoring and admin routes remain protected by `ML_SERVICE_INTERNAL_KEY`. Render's free instance hours are shared across services in the workspace. See [Render's free-instance limits](https://render.com/docs/free) and [compute plans](https://render.com/docs/compute-plans).
- Supabase Free has a 500 MB database allowance and can pause after a week of low activity. Use the **Session pooler** for the Render-to-Supabase connection: it is IPv4-reachable and supports prepared statements. See [Supabase connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres), [Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), and [Free plan limits](https://supabase.com/pricing).
- Vercel Hobby is free for personal projects, subject to its plan limits. See [Vercel Hobby](https://vercel.com/docs/plans/hobby).
- Because Render can cold-start Spring and then FastAPI, first use may take a few minutes. The frontend API timeout is configurable; set `VITE_API_TIMEOUT_MS=240000` and backend `ML_SERVICE_TIMEOUT=180` for this demo setup.

## 1. Push the repository

Push the project to the GitHub repository connected to your Vercel and Render accounts. Do not commit `.env`, database credentials, JWT keys, or the ML service key.

## 2. Create the Supabase database

Create a Supabase Free project, then open **Connect** and select **Session pooler**. Record the supplied host, username, database password, and database name. Use the actual values from the dashboard; do not construct the pooler hostname yourself.

Set Spring's database variables as follows:

```text
DB_URL=jdbc:postgresql://<SESSION_POOLER_HOST>:5432/postgres?sslmode=require
DB_USERNAME=postgres.<PROJECT_REF>
DB_PASSWORD=<SUPABASE_DATABASE_PASSWORD>
```

Use the username shown by Supabase if it differs from that pattern. Percent-encode reserved characters in the password if you put it into a URL; with the separate `DB_PASSWORD` variable, store the raw password there. Spring's JPA startup creates/updates the application tables.

## 3. Create the FastAPI Render service

In Render, create a **Web Service** from the GitHub repo, set **Root Directory** to `ml-service`, and select the Docker runtime/Dockerfile. Use a public Free web service (Render Free doesn't offer private services). Set its health-check path to `/health` and configure:

| Environment variable | Value |
|---|---|
| `PORT` | `10000` (Render's default web-service port) |
| `INTERNAL_API_KEY` | A newly generated random secret |
| `MODEL_DIR` | `/app/models` |
| `ACTIVE_MODEL_VERSION` | `v2` |

Wait for the service to deploy and copy its public HTTPS origin, for example `https://<ml-service>.onrender.com`. The ML `/health` route is public, but `/score`, `/train`, `/train/status/...`, and `/model/info` require the internal key. Never put that key in a Vite variable or browser code.

## 4. Create the Spring Boot Render service

Create a second Render **Web Service** for the same GitHub repository. Set **Root Directory** to `backend`, choose the Docker runtime, and set health-check path `/health`. The backend now honors Render's injected `PORT` value.

Set these variables in the Render dashboard:

| Environment variable | Value |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `docker` |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Supabase Session pooler values from step 2 |
| `ML_SERVICE_BASE_URL` | Public HTTPS origin copied from the FastAPI Render service |
| `ML_SERVICE_INTERNAL_KEY` | Exactly the same secret configured on FastAPI |
| `ML_SERVICE_TIMEOUT` | `180` |
| `JWT_SECRET` | Fresh random string, at least 32 characters; keep only in Render secrets |
| `JWT_EXPIRATION_MS` | `3600000` |
| `BOOTSTRAP_ADMIN_USERNAME` | A unique private admin username |
| `BOOTSTRAP_ADMIN_PASSWORD` | A strong private admin password |
| `CORS_ALLOWED_ORIGINS` | The exact Vercel production origin, filled in after step 5 |
| `DEMO_ANALYST_ENABLED` | `true` |
| `DEMO_ANALYST_USERNAME` | A public demo username, e.g. `demo-analyst` |
| `DEMO_ANALYST_PASSWORD` | A new 12–72 character demo-only password |

The configured demo user is always assigned the Analyst role. The backend hashes the password in PostgreSQL and recreates/resets this account at startup. Choose a username that is not already used by an Admin account; startup fails closed if it collides with a non-Analyst account.

## 5. Deploy the React frontend on Vercel

Import the GitHub repo into Vercel and set **Root Directory** to `frontend`. Use build command `npm run build` and output directory `dist`. Add these Vercel environment variables for Production:

| Environment variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://<spring-service>.onrender.com/api` |
| `VITE_API_TIMEOUT_MS` | `240000` |
| `VITE_DEMO_ANALYST_USERNAME` | Same demo username as the Spring service |
| `VITE_DEMO_ANALYST_PASSWORD` | Same demo password as the Spring service |

The `VITE_DEMO_ANALYST_PASSWORD` is intentionally public: Vite embeds it in the shipped frontend so the login screen can offer a one-click demo. Use only a shared Analyst account with non-sensitive disposable data. Never put `JWT_SECRET`, database credentials, or `ML_SERVICE_INTERNAL_KEY` in Vercel.

Deploy, copy the production origin (such as `https://<project>.vercel.app`), put it into Spring's `CORS_ALLOWED_ORIGINS`, and redeploy Spring. Rebuild Vercel after changing any `VITE_` value. Do not use `*` for CORS.

## 6. Health checks and smoke test

- Frontend: `GET https://<project>.vercel.app/health` returns static `{"status":"UP"}`.
- Spring: `GET https://<spring-service>.onrender.com/health` checks its PostgreSQL connection and returns 503 if that check fails.
- FastAPI: `GET https://<ml-service>.onrender.com/health` checks that the model and SHAP explainer loaded.
- PostgreSQL: check the Supabase project health in its dashboard. In local Compose, the `postgres` container uses `pg_isready` as its Docker health check.

Then open the Vercel link and click **Continue as demo Analyst**. Submit a disposable transaction and confirm its detail page loads. A public demo account is shared; periodically clear demo data if needed.

## Local Docker Compose notes

Compose remains useful for local end-to-end tests. It binds the frontend to loopback and does not create a public link. The optional load-test override under `metrics_check/docker-compose.metrics.yml` publishes backend and ML ports to loopback only.
