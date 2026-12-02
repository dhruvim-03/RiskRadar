# Public Demo Deployment

This guide describes a split deployment: the React app on Vercel, with Spring Boot, FastAPI, and PostgreSQL hosted as separate services. It produces a public frontend URL while keeping the ML service private. It is a demo deployment recipe; review hosting costs, sleep limits, data retention, and security settings for the plan you choose.

## Before you start

- Push the repository to a Git provider that Vercel and your backend host can access.
- Use a managed PostgreSQL instance or another persistent PostgreSQL host. Do not use H2 for a public deployment.
- The checked-in `vercel.json` provides client-side route fallback. It does not proxy API calls. The browser calls Spring directly using the Vite build variable below.
- The included Docker Compose file is intended for local use: its frontend port binds to `127.0.0.1`. It is not itself a public hosting service.

## 1. Deploy PostgreSQL and FastAPI

Create a PostgreSQL database and note its host, port, database name, username, and password.

Create a [private service](https://render.com/docs/private-services) from the repository's `ml-service` directory and `Dockerfile`. Configure:

| Variable | Value |
|---|---|
| `PORT` | `8000` |
| `INTERNAL_API_KEY` | A new random secret; use the same value on Spring Boot |
| `MODEL_DIR` | `/app/models` |
| `ACTIVE_MODEL_VERSION` | `v1` |

Use the private service's internal address for Spring Boot. Do not expose the ML service publicly. If your host has an ephemeral filesystem, retrained model artifacts may be lost after a replacement or redeploy unless you configure persistent storage.

## 2. Deploy Spring Boot

Create a [public Docker web service](https://render.com/docs/web-services) from the repository's `backend` directory and `Dockerfile`. Configure the service to listen on the host's assigned HTTP port. For a Render web service using its default port, set `SERVER_PORT=10000`; Render web services must bind to `0.0.0.0` on the configured port.

Set the following environment variables in the host dashboard. Do not commit secret values to this repository.

| Variable | Value |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `docker` |
| `SERVER_PORT` | The public host's assigned port (for Render's default, `10000`) |
| `DB_URL` | `jdbc:postgresql://<database-host>:<port>/<database-name>` |
| `DB_USERNAME` / `DB_PASSWORD` | Managed database credentials |
| `ML_SERVICE_BASE_URL` | Private ML service URL, including port 8000 |
| `ML_SERVICE_INTERNAL_KEY` | Same random secret configured on FastAPI |
| `JWT_SECRET` | New random secret of at least 32 characters |
| `JWT_EXPIRATION_MS` | `3600000` or your chosen token lifetime in milliseconds |
| `BOOTSTRAP_ADMIN_USERNAME` | A unique admin username |
| `BOOTSTRAP_ADMIN_PASSWORD` | A strong, unique admin password |
| `CORS_ALLOWED_ORIGINS` | The exact deployed frontend origin, e.g. `https://<your-site>.vercel.app` |

Configure `/health` as the service health-check path. The backend Docker image runs Spring Boot; the platform must forward public HTTPS traffic to the port configured by `SERVER_PORT`.

## 3. Deploy the frontend on Vercel

Import the repository into Vercel and set the project root directory to `frontend`. Keep the Vite build command (`npm run build`) and output directory (`dist`). Add this **build-time** [environment variable](https://vercel.com/docs/environment-variables):

```text
VITE_API_BASE_URL=https://<your-backend-host>/api
```

Deploy the frontend, then copy its production origin into the backend's `CORS_ALLOWED_ORIGINS` and redeploy the backend. The Vite value is embedded when the frontend is built, so redeploy the frontend after changing it. The API base URL is public configuration; never put database credentials, JWT signing secrets, or the ML service key in a `VITE_` variable.

If you use a custom domain, set `CORS_ALLOWED_ORIGINS` to that exact `https://` origin. Preview URLs are separate origins and will not be allowed unless you explicitly configure them.

## 4. Verify the live app

1. Open the Vercel URL and register an Analyst account.
2. Sign in and submit one transaction; confirm it appears in the feed and opens its detail view.
3. Sign in with the bootstrap admin to inspect model management.
4. Confirm the backend health route responds at `https://<your-backend-host>/health`.
5. Check browser developer tools for CORS failures and inspect host logs if any service fails health checks.

The application is a portfolio demo, not a validated fraud prevention service. The checked-in fallback training data is synthetic when no real `creditcard.csv` is present, and the current deployment setup does not include TLS for self-hosted Compose; use a managed HTTPS host or configure a TLS reverse proxy.
