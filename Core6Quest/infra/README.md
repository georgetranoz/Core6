# Core6 Quest — Phase 2 Cloud Run & Firebase Hosting Infrastructure

- **GCP Project:** `core6-quest` (`558273259761`)
- **Primary Region:** `australia-southeast1` (Sydney)
- **Live Website Domain (Gate E4):** `https://quest.core6rpg.com` -> Firebase Hosting (`core6-quest.web.app`)
- **Cloud Run Service:** `core6-quest-api`

## Scale-to-Zero Guardrails
The backend container (`Core6Quest/Dockerfile`) binds `0.0.0.0:${PORT:-8080}`, serves both the HTTP/REST + WebSocket (`/ws`) engine and the built PWA (`SERVE_CLIENT=1`), and is tuned for zero idle billing:

- `--min-instances=0` (scales to 0 when idle -> `$0` idle compute)
- `--max-instances=3`
- `--cpu-throttling` (request-only CPU billing)
- `--concurrency=80`
- `--memory=512Mi`, `--cpu=1`, `--port=8080`, `--timeout=300`
- `--allow-unauthenticated` (guest playtest + API CORS allowlist via `CORS_ORIGIN`)

## Required GCP APIs (Enable After Linking Billing Account)
- `run.googleapis.com`
- `cloudbuild.googleapis.com`
- `artifactregistry.googleapis.com`

## Firebase Hosting & WebSocket Note
Firebase Hosting rewrites support HTTP requests to Cloud Run, whereas real-time WebSocket (`/ws`) connections connect directly to the Cloud Run HTTPS/WSS URL (configured via `VITE_API_BASE_URL` when hosting the PWA on `quest.core6rpg.com/play/` or served directly from the Cloud Run service root).
