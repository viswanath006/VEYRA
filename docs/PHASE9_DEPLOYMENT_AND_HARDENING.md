# VEYRA – Phase 9 Production Readiness, Security Audit & Deployment Guide

## 1. Application Audit Summary
- **Frontend (`frontend/src`)**:
  - Added route-based code splitting (`React.lazy` + `Suspense`) in `src/App.tsx` and vendor `manualChunks` (`react-vendor`, `supabase-vendor`, `motion-vendor`, `ui-maps-vendor`) in `vite.config.ts`.
  - Removed backend environment variable name strings from client-facing error messages (`DashboardPage.tsx`, `SavedPlacesPage.tsx`).
  - Added `/privacy` (`PrivacyPolicyPage.tsx`) and `/terms` (`TermsOfServicePage.tsx`) with third-party disclosures (Supabase, Google Maps Platform, OpenAI, OpenWeather), AI usage disclosure, and account/data deletion instructions.
- **Backend (`backend/app`)**:
  - Added `app/core/monitoring.py`: structured JSON logging, `X-Request-ID` tracing, share-token path redaction (`/api/v1/shared/trip/[REDACTED]`), HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` in production), and optional `sentry_sdk` integration (`send_default_pii=False`).
  - Hardened `app/main.py`: disabled `/docs` and `/redoc` by default in `production`, restricted CORS methods and headers, and added startup `validate_production_readiness()` checks.
  - Added `GET /api/v1/ready` in `app/api/routes/health.py` alongside `GET /api/v1/health`.

## 2. Security Audit & Secret Management
- **Secret Boundary**: Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_GOOGLE_MAPS_BROWSER_KEY` (HTTP-referrer restricted), `VITE_API_BASE_URL`, and `VITE_APP_NAME` are exposed to the frontend bundle. `OPENAI_API_KEY`, `GOOGLE_MAPS_SERVER_API_KEY`, `OPENWEATHER_API_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` remain strictly server-side.
- **Database RLS Coverage**: All user tables (`profiles`, `saved_places`, `travel_assistant_conversations`, `travel_assistant_messages`, `travel_assistant_proposals`, `trips`, `trip_days`, `trip_activities`, `trip_versions`, `trip_expenses`, `trip_packing_items`, `trip_notes`, `trip_attachments`, `trip_share_links`) have RLS enabled with owner/parent-ownership policies and SQL test scripts in `supabase/tests/`.
- **Attachment & Share Security**: `trip_validation.py` enforces magic-byte verification and a 5 MB limit for PDF/JPEG/PNG/WEBP uploads into private bucket `veyra-trip-documents`; `trip_sharing_service.py` stores only SHA-256 `token_hash` values.

## 3. Supabase Production Hardening Checklist
1. **Apply Migrations in Order** (Staging first, then Production after backup):
   - `supabase/migrations/202612140001_profile_schema.sql`
   - `supabase/migrations/202612140002_saved_places.sql`
   - `supabase/migrations/202612140003_travel_assistant.sql`
   - `supabase/migrations/202612140004_trip_management.sql`
2. **Verify RLS**: Run all 4 SQL test scripts in `supabase/tests/` inside transactions in Staging.
3. **Storage**: Confirm `veyra-trip-documents` is `private` (`public = false`) and Storage RLS policies are active.
4. **Auth & Email**:
   - Set Production `Site URL` and Redirect URLs (`https://<your-vercel-domain>/auth/callback`, `/reset-password`).
   - Enable email confirmation, configure custom SMTP, review Auth rate limits and OTP expiry, and enable bot/CAPTCHA protection where appropriate.
5. **Database SSL & Backups**: Enforce SSL connections, enable Point-in-Time Recovery / daily backups, and test backup restoration in Staging before Production release.

## 4. Deployment Architecture
- **Frontend (Vercel)**:
  - Root directory: `frontend`, Build command: `npm run build`, Output: `dist`
  - Configuration: `frontend/vercel.json` (SPA fallback rewrites for deep routes `/login`, `/dashboard`, `/my-trips/:tripId`, `/shared/trip/:token` + security headers & CSP).
  - Template: `frontend/.env.production.example`.
- **Backend (Render)**:
  - Container build: `backend/Dockerfile` (Python 3.13-slim, non-root user, `--proxy-headers`, `--timeout-keep-alive 75` for SSE streaming, `HEALTHCHECK` on `/api/v1/health`).
  - Blueprint: `backend/render.yaml`.
  - Template: `backend/.env.production.example`.
- **CI/CD (GitHub Actions)**:
  - `.github/workflows/frontend-ci.yml`
  - `.github/workflows/backend-ci.yml`
  - `.github/workflows/security-scan.yml`
  - `.github/workflows/e2e-tests.yml`
  - `.github/workflows/deploy-staging.yml`
  - `.github/workflows/deploy-production.yml` (enforces `confirm_backup == "yes"` release gate)

## 5. Release & Rollback Procedure
- **Release**: Run CI (`frontend-ci`, `backend-ci`, `security-scan`, `e2e-tests`) -> Deploy to Staging -> Verify live Supabase/Google/OpenAI/OpenWeather/SSE/PDF/Sharing flows -> Confirm Supabase backup -> Apply backward-compatible migrations -> Deploy Backend (`render.yaml`) -> Verify `/api/v1/health` and `/api/v1/ready` -> Deploy Frontend (`vercel.json`) -> Smoke test deep routes & SSE.
- **Rollback**: Re-deploy the previous known-good Vercel deployment and Render container image. Never run destructive down-migrations on production data; use forward-fix migrations or restore from verified Supabase backup.
