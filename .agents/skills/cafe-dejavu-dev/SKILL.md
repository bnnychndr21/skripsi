---
name: cafe-dejavu-dev
description: >-
  Use this skill when setting up, running, debugging, or verifying the Cafe Dejavu
  full-stack application (Laravel 13 backend + React/Vite frontend), including
  database seeding, dev servers, linting, tests, and API endpoint checks.
---

# Cafe Dejavu Development & Verification Runbook

## 1. Local Servers
- **Backend** (`http://localhost:8000`):
  ```bash
  cd backend && php artisan serve
  ```
- **Frontend** (Vite dev server):
  ```bash
  cd frontend && npm run dev
  ```

## 2. Database & Environment Setup
- Database name: `cafe_dejavu` (MySQL).
- After editing `backend/.env` (e.g., `DB_DATABASE`, `DB_PASSWORD`, Midtrans keys):
  ```bash
  cd backend && php artisan config:clear
  ```
- Safe schema & staff seeder (idempotent — avoid `migrate:fresh` if keeping data):
  ```bash
  cd backend && php artisan migrate --seed
  ```
- Ensure public storage symlink exists for product/payment images:
  ```bash
  cd backend && php artisan storage:link
  ```
- Default seeded staff accounts (customers do not log in):
  - Admin: `admindejavu@gmail.com` / `password`
  - Kasir: `kasirdejavu@gmail.com` / `password`

## 3. Verification Commands
- **Backend tests**:
  ```bash
  cd backend && php artisan test
  ```
- **Frontend lint & production build**:
  ```bash
  cd frontend && npm run lint && npm run build
  ```

## 4. API Route Groups (`backend/routes/api.php`)
- **Public Customer**: `/api/categories`, `/api/products`, `/api/products/{id}`, `/api/payment-methods`, `POST /api/orders`, `GET /api/orders/{orderNumber}` (+ `/status` with `X-Order-Access-Token`), `POST /api/payments`
- **Midtrans**: `POST /api/midtrans/token`, `POST /api/midtrans/callback`
- **Auth**: `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `POST /api/auth/logout` (`auth:sanctum`)
- **Cashier** (`auth:sanctum`): `/api/cashier/orders` (list, show, `PATCH .../status`, `PATCH .../payment-status`)
- **Admin** (`auth:sanctum` + `admin`): `/api/admin/dashboard`, `products`, `categories`, `payment-methods`, `orders`, `/api/admin/reports/sales`, `/api/admin/reports/sales/export`
