# Prudent Monitoring: Technical Documentation

## 1. Technology Stack and Architectural Decisions

### Stack
- **Application Framework:** Next.js 15 (App Router) with React 19 and TypeScript (strict mode). Chosen for fast full-stack iteration, server-rendered portals, typed API route handlers, and direct deployment on Vercel.
- **Styling & UI:** Tailwind CSS v4, `Plus Jakarta Sans` with `tabular-nums` for aligned numeric readability, and Lucide React icons with uniform stroke weight.
- **Database, Authentication & Storage:** Supabase (PostgreSQL 15+, Supabase Auth, Row-Level Security, and a private `monitoring-evidence` Storage bucket).
- **Validation, Charts & Testing:** Zod for server-side input validation, Recharts for historical commodity price charts, and Vitest for unit tests.

### Core Architecture
- **Role-Based Portals & Middleware:** `src/middleware.ts` refreshes Supabase auth sessions on each request, blocks unauthenticated access to portal and transaction routes, and redirects signed-in users to their respective portal (`/prudent`, `/investor`, or `/investee`).
- **Database-Enforced Data Ownership:** All 12 PostgreSQL tables enable Row-Level Security (`supabase/migrations/001_initial_schema.sql`). Helper functions (`current_user_role()`, `current_user_org_id()`, and `can_view_transaction()`) enforce three boundaries directly inside the database:
  - Investor A can only read transactions assigned to Investor A (`investor_org_id`).
  - Investees can only read transactions belonging to their business (`investee_org_id`) and can read the identity of assigned investors, but cannot write monitoring records or revoke investor access.
  - Monitoring reports in `draft` status (and their attached evidence files) are completely hidden from investors and investees at the RLS layer.
- **Read vs. Write Client Separation:** All `GET` routes and Server Component loaders query Supabase through the user-scoped SSR client so PostgreSQL RLS is enforced on every read. Admin-only mutation routes (`POST`, `PATCH`) verify `profile.role === "prudent_admin"` on the server before writing via the server admin client, avoiding cookie-refresh edge cases while keeping direct client writes blocked by RLS.
- **Dynamic Calculations (No Hardcoding):** `src/lib/metrics.ts` and `src/lib/market-metrics.ts` compute principal repaid, outstanding exposure, procurement progress, shortfall percentages, margins, inventory values, and investor rollups dynamically from live database rows. Draft reports are strictly excluded.
- **Traceable State Machine & Auditability:** Monitoring reports start as `draft`. Clicking **Verify & Publish** transitions a report to `published`, records `verified_by`, `verified_at`, and `published_at`, evaluates deviation thresholds to trigger automated `risk_alerts`, and writes an immutable entry to the append-only `audit_logs` table. Published records are never overwritten; corrections create linked amendments (`parent_report_id` and `amendment_reason`).
- **Private Evidence Storage:** Inspection documents and photographs upload to a private Supabase Storage bucket. Downloads pass through `GET /api/evidence/[fileId]/download`, which checks RLS access via the user-scoped client before issuing a 60-second signed URL.

---

## 2. External Data Sources and Integrations

All external requests execute server-side in `src/lib/market-data.ts` with short timeouts (`5s` to `6s`) and graceful fallback to PostgreSQL-cached snapshots (`commodity_prices` and `commodity_price_history`).

| Data Feed | Role | Endpoint | Unit & Conversion | Attribution & Fallback |
| :--- | :--- | :--- | :--- | :--- |
| Yahoo Finance (`ZS=F`) | Primary live Soybeans futures | `query1.finance.yahoo.com/v8/finance/chart/ZS=F?range=3mo&interval=1d` | US cents/bushel converted to `USD/MT` (`cents / 100 * 36.7437`) | Daily 3-month series stored in `commodity_price_history`. |
| FRED / IMF (`PSOYBUSDM`) | Fallback live Soybeans benchmark | `fred.stlouisfed.org/graph/fredgraph.csv?id=PSOYBUSDM` | `USD/MT` directly | Public CSV, no API key required; last 24 observations cached. |
| ExchangeRate-API | Primary live `USD/NGN` FX rate | `open.er-api.com/v6/latest/USD` | `NGN` per `1 USD` | No API key required. |
| Fawazahmed0 Currency API | Fallback live `USD/NGN` FX rate | `cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json` | `NGN` per `1 USD` | Community CDN snapshot; no API key required. |
| Sesame & Lithium Benchmarks | Reference market pricing | Database seed (`commodity_prices`) | `USD/MT` converted dynamically to `NGN/MT` using live FX | Explicitly labeled **Simulated / Reference Data** in the UI. |

### Caching & Resilience
- Cached prices use a 6-hour TTL before automatic background refresh.
- Prudent admins can trigger an on-demand refresh via **Refresh Market Data** (`POST /api/market/refresh`).
- If an external provider is unavailable or rate-limited, the app retains the last cached snapshot without crashing and displays a stale-data indicator when snapshots are older than 12 hours.

---

## 3. AI Tools Used and How They Contributed

Development used Antigravity as an interactive engineering assistant for planning, scaffolding, code generation, test authoring, and debugging.

- **Architecture & Research:** Compared free commodity and FX endpoints, structured the 12-table PostgreSQL schema with RLS helper functions, and designed the institutional color palette and typographic hierarchy.
- **Implementation:** Scaffolded the Next.js App Router portals, Zod validation schemas, API route handlers for the 8-step workflow, market data caching layer, Recharts visualization, and centralized plain-English error translator (`src/lib/errors.ts`).
- **Verification & Refinement:** Generated Vitest unit tests, the idempotent seed script, the live RLS verification script (`scripts/verify-rls.ts`), and the live market API verification script (`scripts/verify-market.ts`). Iterated on visual design feedback (replacing monospace dotted-zero digits with `Plus Jakarta Sans` `tabular-nums`, removing harsh black, and unifying button and card tones).

All architectural decisions, live database setup, security checks, and visual standards were reviewed and directed by the candidate throughout each phase.

---

## 4. Actual Working Hours Spent

Total estimated active working time: **8.0 hours** (within the expected 8 to 12 hour assessment commitment).

| Phase | Activity | Hours |
| :--- | :--- | :--- |
| Phase 1 | Brief analysis, external API research, schema/RLS design, brand direction | 1.0 |
| Phase 2 | Next.js scaffold, Supabase schema/RLS migration, seed script, live RLS verification | 1.5 |
| Phase 3 | Auth middleware, login page, 3 role portals, 13 API routes, 8-step transaction workspace | 2.5 |
| UI Polish | Institutional navy palette unification, tabular sans typography, card/button simplification | 1.0 |
| Phase 4 | Live commodity/FX APIs, caching, margin/exposure engine, Recharts chart, price alerts | 1.0 |
| Phase 5 & 6 | Plain-English error translator, admin write fix, unit tests, production build, documentation | 1.0 |
| **Total** | | **8.0** |

---

## 5. Key Technical Decisions and Trade-Offs

1. **Supabase RLS + Server Admin Write Path:**
   - Enforcing RLS on all reads ensures cross-tenant isolation and draft hiding cannot be bypassed by URL tampering or API queries. Performing admin-only mutations through the server admin client after verifying `profile.role === "prudent_admin"` avoids subtle SSR cookie/JWT forwarding failures on writes while preserving strict RLS enforcement for all direct client access.
2. **Undocumented Yahoo Finance Primary + Official FRED Fallback:**
   - Free exchange-grade agricultural APIs with API keys often have tight limits or paid gates for futures. Pairing Yahoo Finance (`ZS=F`) for daily granularity with FRED (`PSOYBUSDM`) CSV as an automatic fallback and PostgreSQL caching gives both fresh daily data and resilient uptime without key friction.
3. **Explicit Simulated Reference Data for Sesame and Lithium:**
   - Reliable free real-time feeds do not exist for Nigerian export-grade white sesame or lithium ore. Rather than disguising static numbers as live, both are clearly tagged **Simulated / Reference Data** while still updating their `NGN/MT` conversion from live `USD/NGN` FX.
4. **Pure TypeScript Metrics Engine:**
   - Placing exposure, shortfall, and margin formulas in pure functions (`src/lib/metrics.ts`, `src/lib/market-metrics.ts`) makes them straightforward to unit test with Vitest and easy to extend during a live technical review.
5. **Centralized Plain-English Error Translation:**
   - `toFriendlyError()` intercepts all database, auth, and network errors and returns short plain English so users never see raw SQL or RLS policy internals.

---

## 6. Known Limitations and Incomplete Features

- **User Provisioning UI:** Demo accounts are seeded via `scripts/seed.ts`. Creating new login accounts through the UI (invite/password-reset email flows) is not yet built.
- **No Automated Email/SMS Notifications:** Risk alerts and published reports appear immediately inside the portals, but outbound email/WhatsApp/SMS alerts are not integrated.
- **Single Currency Reporting:** Transactions and repayments are recorded in `NGN`, with `USD` shown on commodity market intelligence cards and charts. Multi-currency facilities are out of scope for this MVP.
- **Market Pricing Coverage:** Only Soybeans uses live external commodity pricing; Sesame and Lithium rely on clearly labeled simulated reference benchmarks.
- **Automated E2E Browser Suite:** Core math, error handling, live RLS isolation, and live API fetches are tested via Vitest and verification scripts. Full Playwright end-to-end UI tests are not yet added.
- **Evidence Preview:** Uploaded evidence files download via signed URLs; inline PDF/image lightbox previews are not included.

---

## 7. Additional Work Required for Production Readiness

- **Identity & Access Governance:** Add invite-based user onboarding, password reset, MFA for Prudent admins, and fine-grained internal roles (for example, Field Inspector vs. Reviewer/Approver for two-person verification).
- **Commercial Market Data Feeds:** Replace unofficial Yahoo Finance and simulated Sesame/Lithium benchmarks with licensed commodity feeds (for example, Refinitiv, Bloomberg, S&P Global Platts, or local exchange feeds such as AFEX).
- **Scheduled Background Jobs:** Move market price refreshes and stale-data/milestone-delay checks to a scheduled cron worker with structured alerting and retry policies.
- **Notifications & Webhooks:** Send email/SMS notifications to investors and investees when reports are published, risk alerts trigger, or repayments post.
- **Compliance & Security Hardening:** Add rate limiting on API routes, Content Security Policy (CSP) headers, centralized error monitoring (for example, Sentry), encrypted backups, audit log export (CSV/PDF), and full CI/CD with automated Playwright E2E and RLS regression tests.
- **Credential Rotation:** Rotate Supabase service-role secrets periodically and manage all environment secrets strictly through Vercel/vault secret stores.
