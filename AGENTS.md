# Cafe Dejavu E-Order — Workspace Rules

## Architecture & Stack
- **Monorepo**:
  - `backend/`: Laravel 13, PHP 8.3, MySQL (`cafe_dejavu`), Laravel Sanctum (`^4.4`), Midtrans (`midtrans/midtrans-php`).
  - `frontend/`: React 19 (`^19.3.1`), Vite 8, Tailwind CSS 3, React Router DOM 7, Axios, Zustand 5, SweetAlert2, `oxlint`.
- When editing files under `backend/`, also follow `backend/AGENTS.md` and its `backend/.agents/skills/`.

## Backend & Database Guardrails
- **Never** run `php artisan migrate:fresh` on a populated local database; `php artisan migrate --seed` is idempotent and safe to re-run.
- Run `php artisan config:clear` after modifying `backend/.env`.
- **Server-side pricing**: Always calculate order totals on the backend from database product prices inside a DB transaction; never trust client-submitted totals.
- **Order access security**: Customer order lookups (`GET /api/orders/{orderNumber}`, `GET /api/orders/{orderNumber}/status`) require the `X-Order-Access-Token` header (stored hashed in the database).
- **Role protection**: Admin endpoints under `/api/admin/*` require both `auth:sanctum` and the `admin` middleware; cashier endpoints under `/api/cashier/*` require `auth:sanctum`.

## Frontend Conventions
- Always use the shared Axios client `api` and `assetUrl()` helper from `frontend/src/api/axios.js` for API calls and storage asset URLs; do not hardcode `localhost:8000` or `/storage/` paths in components.
- Verify frontend changes with `npm run lint` (`oxlint`) and `npm run build` in `frontend/`.
