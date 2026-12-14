# VEYRA — Your Journey, Thoughtfully Planned

VEYRA is an AI-powered travel planning platform designed with a **Premium Minimal** aesthetic to help travellers discover destinations, compare transportation options, generate personalized itineraries, collaborate with a conversational AI travel companion, and manage budgets, expenses, weather, and packing.

> **Current Stage:** Phase 9 — Complete Application Testing, Security Audit, Performance Optimization & Production Deployment (Pytest, Vitest, Playwright, Security Headers, Structured Monitoring, Code Splitting, Docker/Render/Vercel & GitHub Actions CI/CD) + Phases 1–8.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Lucide React, Axios, React Hot Toast, Framer Motion, `@supabase/supabase-js`, `@googlemaps/js-api-loader`
- **Backend:** Python, FastAPI, Pydantic v2, Uvicorn, `httpx`, `supabase-py`, `openai` (Responses API + SSE Streaming), `reportlab`, `python-multipart`
- **Database & Auth:** Supabase (PostgreSQL + Auth + Row Level Security + Private Storage Bucket `veyra-trip-documents`)
- **Maps, Routing, Discovery & Weather:** Google Maps Platform (Maps JS, Places New, Routes v2, Compute Route Matrix) + OpenWeather One Call API

---

## Environment Variables

Copy the example environment files before running the servers (never commit `.env` files):

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

**`backend/.env` (Phase 7 Weather settings)**
```env
WEATHER_PROVIDER=openweather
OPENWEATHER_API_KEY=your-openweather-api-key
WEATHER_REQUEST_TIMEOUT=20
```

---

## Phase 8 Database & Storage Setup (Supabase)

Apply the Phase 8 migration in your Supabase SQL Editor or CLI:
- Migration: `supabase/migrations/202612140004_trip_management.sql`
  - Creates `trips`, `trip_days`, `trip_activities`, `trip_versions`, `trip_expenses`, `trip_packing_items`, `trip_notes`, `trip_attachments`, and `trip_share_links`.
  - Adds optional `trip_id` linkage to `travel_assistant_conversations`.
  - Creates private storage bucket `veyra-trip-documents` with owner-only Storage RLS policies.
- RLS Verification: `supabase/tests/rls_trip_management_tests.sql` (transaction-wrapped test script covering anonymous, User A, User B, owner, revoked, and expired share links).

## Phase 8 Trip Management Endpoints

- `POST /api/v1/trips/save-itinerary` — Idempotent save/update of itinerary, days, activities, and version history
- `GET /api/v1/trips` & `GET /api/v1/trips/{trip_id}` — List trips and retrieve provider-rehydrated saved trip
- `PATCH /api/v1/trips/{trip_id}`, `DELETE /api/v1/trips/{trip_id}`, `POST /api/v1/trips/{trip_id}/duplicate`, `POST /api/v1/trips/{trip_id}/archive`, `POST /api/v1/trips/{trip_id}/restore`
- `GET /api/v1/trips/{trip_id}/versions` — Trip version history
- `/api/v1/trips/{trip_id}/expenses` — Persistent trip-linked expenses
- `/api/v1/trips/{trip_id}/packing` — Persistent trip-linked packing checklist
- `/api/v1/trips/{trip_id}/notes` — Persistent trip notes
- `/api/v1/trips/{trip_id}/attachments` — Private Supabase Storage document upload, signed download, and delete (PDF/JPEG/PNG/WEBP, max 5 MB)
- `/api/v1/trips/{trip_id}/share` & `GET /api/v1/shared/trip/{token}` — SHA-256 hashed, revocable, expiring share links
- `GET /api/v1/trips/{trip_id}/export/pdf` — ReportLab PDF export (user-authored itinerary, budget/expenses, packing, notes; excludes restricted Google Places content)

---

## Phase 9 Production Deployment & Hardening

See [docs/PHASE9_DEPLOYMENT_AND_HARDENING.md](docs/PHASE9_DEPLOYMENT_AND_HARDENING.md) for the complete application audit, Supabase hardening checklist, Vercel (`frontend/vercel.json`) + Render (`backend/Dockerfile`, `backend/render.yaml`) deployment configuration, GitHub Actions CI/CD workflows (`.github/workflows/`), and release/rollback procedure.

---

## Automated Tests

**Backend Tests (Pytest + Coverage + Ruff):**
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v --cov=app --cov-report=term-missing
.\.venv\Scripts\ruff.exe check app tests
```

**Frontend Lint, Typecheck, Vitest & Build:**
```powershell
cd frontend
npm run lint
npm run typecheck
npm run test
npm run build
```

**Frontend E2E Tests (Playwright):**
```powershell
cd frontend
npx playwright install chromium
npm run test:e2e
```
