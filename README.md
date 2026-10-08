# Vaa Nanba Restaurant POS ("Good Food • Happy People")

A production-grade, multi-terminal Restaurant Point of Sale (POS) system built with React 19, TypeScript, Vite, Tailwind CSS, Express, and Supabase PostgreSQL.

---

## 1. Production Architecture Overview

- **Single Source of Truth**: Supabase PostgreSQL accessed strictly through the Express server via `@supabase/supabase-js` using the `SUPABASE_SERVICE_ROLE_KEY`.
- **Zero Browser Direct Database Access**: The browser talks solely to the Express API with Bearer JWT tokens. Database keys are never exposed in client bundles.
- **No Ephemeral Data Loss**: All business data resides in PostgreSQL. Container restarts or Render redeployments never wipe data.
- **Granular Concurrency & Versioning**: Optimistic concurrency control using row-level `version` numbers. Concurrent updates return HTTP 409 conflict and automatically reconcile.
- **Sub-Second Multi-Terminal Real-Time Sync**: A single authenticated Server-Sent Events (SSE) `/api/events` stream with a 25-second heartbeat pushes granular mutations (`{ resource, id, action, version, row }`) instantly across waiter, kitchen, cashier, and admin screens.
- **Strict 0% Tax Policy**: Single setting `tax_enabled=false, tax_percent=0`. All bills, thermal receipts, reports, and WhatsApp e-bills compute with 0% tax and zero GST lines.

---

## 2. Default Roles & Credentials

Log in using an Employee ID and password. The system verifies credentials against bcrypt hashes and issues a signed JWT:

| Role | Employee Name | Employee ID | Target Dashboard |
| :--- | :--- | :--- | :--- |
| **Waiter** | Vikram Waiter | `EMP-101` | `/waiter` |
| **Kitchen Chef** | Chef Anand | `EMP-201` | `/kitchen` |
| **Cashier** | Riya Cashier | `EMP-301` | `/billing` |
| **Admin Manager** | Admin Manager | `EMP-401` | `/admin` |

---

## 3. Render Web Service Deployment Setup

### Step A: Configure Render Environment Variables
In your Render Dashboard (**Web Service -> Environment**), add the following environment variables:

| Variable | Description | Example / Recommended Value |
| :--- | :--- | :--- |
| `SUPABASE_URL` | Supabase Project URL | `https://xyzproject.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role secret key | `eyJhbGciOiJIUzI1NiIsIn...` |
| `JWT_SECRET` | Secret key for signing auth tokens | Any secure 32+ character string |
| `NODE_ENV` | Runtime environment | `production` |
| `ALLOW_DEMO_RESET` | Guard for admin demo reset | `false` (default) |

### Step B: Build & Start Commands
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/healthz`

---

## 4. Supabase Database Setup & Schema Migration

1. Open your **Supabase Dashboard -> SQL Editor**.
2. Copy and paste the contents of `supabase/schema.sql`.
3. Click **Run**.
   - This migration is 100% idempotent and non-destructive.
   - Preserves all existing rows.
   - Adds `version`, `updated_at`, `deleted_at` columns and triggers.
   - Enables Row Level Security (RLS) on all 13 tables with **zero public policies** (securing your database completely against public internet access).

---

## 5. Idempotent Data Seeding (`npm run seed`)

To populate initial starter data (4 default employees, starter menu dishes, and 12 restaurant tables):

```bash
npm run seed
```

- **Safety Guarantee**: The seed script checks each table first. It inserts **only** into empty tables and skips any table that already contains records. It never overwrites or deletes existing restaurant data.

---

## 6. Automated Test Suite

Run the production test suite:

```bash
npm test
```

Verifies:
1. Optimistic concurrency & versioning (HTTP 409 conflict detection).
2. Event and delta merge logic (higher version wins, soft-delete removes row).
3. Server-side bill math (strictly zero tax).
4. Role-Based Access Control (RBAC 403 enforcement).
5. Idempotent seeding policy (never overwrites existing rows).
