# Prudent Monitoring

Transaction Monitoring and Portfolio Intelligence Platform built for the Ark Capital Product Engineering Technical Assessment.

Prudent Monitoring enables an independent monitoring team to record commercial transactions on behalf of investees, collect and verify field inspection evidence, publish verified monitoring reports, manage automated risk alerts and recommendations, track principal repayments, and share scoped portfolio data with authorized investors under strict Row-Level Security (RLS).

## Key Features

- **Three Dedicated Role-Based Portals:**
  - **Prudent Management (`/prudent`):** Create investee/investor profiles and transactions, define milestones and thresholds, record draft monitoring reports, upload evidence files to private storage, verify and publish reports, record traceable amendments, log principal repayments, manage risk alerts and recommendations, refresh live market pricing, and inspect the global append-only audit trail.
  - **Investor Portal (`/investor`):** View only transactions contractually assigned to the investor account, with dynamic portfolio rollups, verified monitoring reports, evidence downloads, relevant commodity market prices, risk alerts, and Prudent recommendations.
  - **Investee Portal (`/investee`):** Read-only view of the business's own transactions, obligations, milestones, verified reports, risks, recommendations, and an **Authorized Investor Access** panel explaining that access cannot be unilaterally revoked while obligations remain active.
- **Draft vs. Verified/Published Isolation:** Draft monitoring reports are visually distinct (dashed border, ochre accent bar, `Draft (Unverified)` badge) and are hidden from Investor and Investee portals at the PostgreSQL RLS layer. Drafts never affect procurement or exposure calculations.
- **Dynamic Financial & Operational Calculations:** Outstanding principal, procurement progress, shortfall percentages, and investor portfolio rollups are calculated dynamically from database records.
- **Automated Risk Alerts:** Automatically triggers `procurement_shortfall` alerts when verified procurement falls below the transaction's deviation threshold, and `price_movement` alerts when prevailing market prices drop below the projected selling price threshold.
- **Live Commodity Pricing & FX:** Integrates live CBOT Soybeans futures (`ZS=F`) via Yahoo Finance (with FRED `PSOYBUSDM` fallback) and live `USD/NGN` FX via ExchangeRate-API (with Fawazahmed0 Currency API fallback). Sesame and Lithium are supplemented with realistic benchmarks explicitly labeled `Simulated / Reference Data`.
- **Append-Only Audit Trail:** Logs transaction creation, draft reports, verifications/publications, amendments, evidence uploads, alerts, recommendations, milestone changes, and repayments.
- **Plain-English Error Handling:** All API and authentication errors are translated into short, plain English messages before reaching the UI.

## Technology Stack

- **Frontend & API:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Lucide React, Recharts
- **Validation & Testing:** Zod, Vitest
- **Database, Auth & Storage:** Supabase (PostgreSQL, Auth, Row-Level Security, private Storage bucket)
- **Hosting:** Vercel

## Local Setup

### Prerequisites

- Node.js 20 or newer (tested on Node.js 24)
- A Supabase project

### Installation Steps

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create the database schema and RLS policies in your Supabase project:
   - Open your Supabase Dashboard **SQL Editor** -> **New Query**.
   - Paste the entire contents of `supabase/migrations/001_initial_schema.sql` and click **Run**.
3. Create `.env.local` in the project root by copying `.env.example` and filling in your Supabase values:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_publishable_or_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_secret_or_service_role_key
   ```
4. Seed the database with the required fictional transactions and demo accounts:
   ```bash
   npm run seed
   ```
5. Verify Row-Level Security isolation against the live database:
   ```bash
   npm run verify:rls
   ```
6. Optionally refresh live commodity pricing and FX rates immediately:
   ```bash
   npx tsx scripts/verify-market.ts
   ```
7. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Test Credentials (Demo Accounts)

All demo accounts use the password: **`PrudentDemo2026!`**

The login page (`/login`) also includes one-click **Fill** buttons for each role.

| Role | Email | Organization | Notes |
| :--- | :--- | :--- | :--- |
| Prudent Admin | `admin@prudentmonitoring.com` | Prudent Monitoring Ltd | Full operational access, sees drafts |
| Investor A | `investor.a@arkdemo.com` | Investor A | Sees Alpha & Horizon (₦130,000,000 exposure) |
| Investor B | `investor.b@arkdemo.com` | Investor B | Sees Meridian only (₦50,000,000 exposure) |
| Investee | `ops@alphacommodities.com` | Alpha Commodities | Read-only own record (Sesame, 20% shortfall) |
| Investee | `ops@horizontrading.com` | Horizon Trading | Read-only own record (Soybeans) |
| Investee | `ops@meridianminerals.com` | Meridian Minerals | Read-only own record (Lithium) |

## Seeded Sample Data Verification

| Transaction | Investee | Investor | Commodity | Deployed | Repaid | Outstanding | Expected / Verified MT |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TXN-2026-001` | Alpha Commodities | Investor A | Sesame | ₦100,000,000 | ₦20,000,000 | ₦80,000,000 | 100 / 80 MT (20% shortfall, alert triggered) |
| `TXN-2026-002` | Horizon Trading | Investor A | Soybeans | ₦50,000,000 | ₦0 | ₦50,000,000 | 120 / 115 MT (4.17% variance) |
| `TXN-2026-003` | Meridian Minerals | Investor B | Lithium | ₦60,000,000 | ₦10,000,000 | ₦50,000,000 | 15 / 14.5 MT (3.33% variance) |

- **Investor A initial total outstanding exposure:** `₦130,000,000`
- **Investor B initial total outstanding exposure:** `₦50,000,000`
- Alpha Commodities also includes one seeded unverified draft report (`MR-ALPHA-002-DRAFT`, 96 MT). Confirm that Investor A and Alpha Commodities never see it, and that it does not change the verified 80 MT / 20% shortfall calculation.

## Available Scripts

- `npm run dev`: Start local development server
- `npm run build`: Build production bundle
- `npm run start`: Start production server
- `npm run typecheck`: Run TypeScript strict check
- `npm test`: Run Vitest unit tests (dynamic metrics, market exposure, plain-English error mapping)
- `npm run seed`: Seed organizations, users, transactions, reports, alerts, and baseline prices (idempotent)
- `npm run verify:rls`: Verify cross-tenant and draft isolation against live Supabase

## Deploying to Vercel

1. Push this repository to GitHub (confirm `.env.local` is not committed).
2. Import the repository into Vercel.
3. Add these environment variables in Vercel **Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy. All routes, middleware, and live market pricing endpoints run cleanly on Vercel.
