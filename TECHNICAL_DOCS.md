# Prudent Monitoring: Technical Documentation

- **Live Application:** https://prudent-monitoring-two.vercel.app
- **Source Repository:** https://github.com/gozi-rim/PRUDENT

## 1. Technology Stack and Architectural Decisions

### Stack
- **Application Framework:** Next.js 15 (App Router) with React 19 and TypeScript (strict mode). Chosen for fast full-stack iteration, server-rendered portals, typed API route handlers, and direct deployment on Vercel.
- **Styling, Brand Assets & UI:** Tailwind CSS v4, `Plus Jakarta Sans` with `tabular-nums` for aligned numeric readability, Lucide React icons with uniform stroke weight, a restrained Deep Institutional Navy palette (`#0F2942`), custom geometric SVG brand logo (`src/components/brand-logo.tsx`) and matching favicon (`src/app/icon.svg`), custom transparent architectural SVG hero visuals (`public/hero/`), and minimal CSS motion utilities respecting `prefers-reduced-motion`.
- **Database, Authentication & Storage:** Supabase (PostgreSQL 15+, Supabase Auth, Row-Level Security, and a private `monitoring-evidence` Storage bucket).
- **Validation, Charts & Testing:** Zod for server-side input validation, Recharts for historical commodity price charts, and Vitest for unit tests.

### Core Architecture
- **Public Landing Page & Split-Screen Auth:** `/` serves a public institutional landing page outlining the three-party contractual model, verification workflow, role-scoped portals, and market data integration, paired with cycling transparent editorial visuals (`HeroVisualCycle`). `/login` provides a split-screen Sign In and Create Account experience (`/login?mode=signup`) backed by `POST /api/auth/signup` for Investor and Investee registration.
- **Role-Based Portals & Middleware:** `src/middleware.ts` refreshes Supabase auth sessions on each request, protects `/prudent`, `/investor`, `/investee`, and `/transactions`, and redirects already signed-in users away from `/login` to their respective portal.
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
| Sesame & Lithium Benchmarks | Reference market pricing | Database seed (`commodity_prices`) | `USD/MT` converted dynamically to `NGN/MT` using live FX | Explicitly labeled **Simulated** in the UI. |

### Caching & Resilience
- Cached prices use a 6-hour TTL before automatic background refresh.
- Prudent admins can trigger an on-demand refresh via **Refresh Market Data** (`POST /api/market/refresh`).
- If an external provider is unavailable or rate-limited, the app retains the last cached snapshot without crashing and displays a stale-data indicator when snapshots are older than 12 hours.

---

## 3. AI Tools Used and How They Contributed

Development used Antigravity as an interactive engineering assistant for planning, scaffolding, code generation, test authoring, and debugging.

- **Architecture & Research:** Compared free commodity and FX endpoints, structured the 12-table PostgreSQL schema with RLS helper functions, and designed the institutional color palette and typographic hierarchy.
- **Implementation:** Scaffolded the Next.js App Router portals, Zod validation schemas, API route handlers for the 8-step workflow, self-service Investor/Investee signup (`POST /api/auth/signup`), market data caching layer, Recharts visualization, and centralized plain-English error translator (`src/lib/errors.ts`).
- **Verification & Refinement:** Generated Vitest unit tests, the idempotent seed script, live RLS (`scripts/verify-rls.ts`) and market (`scripts/verify-market.ts`) verification scripts, and ran a live signup smoke test against Vercel. Iterated on visual design feedback: replaced monospace dotted-zero digits with `Plus Jakarta Sans` `tabular-nums`, removed harsh black and bright accent button colors, created a custom geometric SVG logo and favicon, removed generic forward arrows and market badge clutter, built transparent cycling editorial hero visuals, and added minimal transitions.

I reviewed and directed all architectural decisions, live database setup, security checks, and visual standards throughout each phase.

---

## 4. Actual Working Hours Spent

Total active working time: **9.0 hours** (within the expected 8 to 12 hour assessment commitment).

| Phase | Activity | Hours |
| :--- | :--- | :--- |
| Phase 1 | Brief analysis, external API research, schema/RLS design, brand direction | 1.0 |
| Phase 2 | Next.js scaffold, Supabase schema/RLS migration, seed script, live RLS verification | 1.5 |
| Phase 3 | Auth middleware, login page, 3 role portals, 13 API routes, 8-step transaction workspace | 2.5 |
| UI Polish | Institutional navy palette unification, tabular sans typography, card/button simplification | 1.0 |
| Phase 4 | Live commodity/FX APIs, caching, margin/exposure engine, Recharts chart, price alerts | 1.0 |
| Phase 5 & 6 | Plain-English error translator, admin write fix, unit tests, production build, Vercel deploy | 1.0 |
| Brand & Landing | Public landing page, split-screen Sign In/Sign Up, custom SVG logo/favicon, hero visuals, motion | 1.0 |
| **Total** | | **9.0** |

---

## 5. Key Technical Decisions and Trade-Offs

1. **Supabase RLS + Server Admin Write Path:**
   - Enforcing RLS on all reads ensures cross-tenant isolation and draft hiding cannot be bypassed by URL tampering or API queries. Performing admin-only mutations and self-service signup provisioning through the server admin client (after strict validation and role checks) avoids subtle SSR cookie/JWT forwarding failures on writes while preserving strict RLS enforcement for all direct client access.
2. **Undocumented Yahoo Finance Primary + Official FRED Fallback:**
   - Free exchange-grade agricultural APIs with API keys often have tight limits or paid gates for futures. Pairing Yahoo Finance (`ZS=F`) for daily granularity with FRED (`PSOYBUSDM`) CSV as an automatic fallback and PostgreSQL caching gives both fresh daily data and resilient uptime without key friction.
3. **Explicit Simulated Reference Data for Sesame and Lithium:**
   - Reliable free real-time feeds do not exist for Nigerian export-grade white sesame or lithium ore. Rather than disguising static numbers as live, both are clearly tagged **Simulated** while still updating their `NGN/MT` conversion from live `USD/NGN` FX.
4. **Pure TypeScript Metrics Engine:**
   - Placing exposure, shortfall, and margin formulas in pure functions (`src/lib/metrics.ts`, `src/lib/market-metrics.ts`) makes them straightforward to unit test with Vitest and easy to extend during a live technical review.
5. **Centralized Plain-English Error Translation:**
   - `toFriendlyError()` intercepts all database, auth, and network errors and returns short plain English so users never see raw SQL or RLS policy internals.
6. **Custom Architectural SVGs for Hero Visuals:**
   - Bespoke transparent vector illustrations in `public/hero/` keep crisp scaling at any DPI, match the `#0F2942` institutional palette directly, and avoid boxy card clutter or external image dependencies.

---

## 6. Known Limitations and Incomplete Features

- **Admin Provisioning & Password Reset:** Self-service signup (`POST /api/auth/signup`) works end-to-end for `Investor` and `Investee` accounts, but internal `Prudent Admin` invites and email-based password reset flows are not built in the UI.
- **No Automated Email/SMS Notifications:** Risk alerts and published reports appear immediately inside the portals, but outbound email/WhatsApp/SMS alerts are not integrated.
- **Single Currency Reporting:** Transactions and repayments are recorded in `NGN`, with `USD` shown on commodity market intelligence cards and charts. Multi-currency facilities are out of scope for this MVP.
- **Market Pricing Coverage:** Only Soybeans uses live external commodity pricing; Sesame and Lithium rely on clearly labeled simulated reference benchmarks.
- **Automated E2E Browser Suite:** Core math, error handling, live RLS isolation, live API fetches, and live signup are verified via Vitest and verification scripts. Full Playwright end-to-end UI tests are not yet added.
- **Evidence Preview:** Uploaded evidence files download via signed URLs; inline PDF/image lightbox previews are not included.

---

## 7. Additional Work Required for Production Readiness

- **Identity & Access Governance:** Add email verification/invite onboarding, password reset, MFA for Prudent admins, CAPTCHA/rate limiting on public signup, and fine-grained internal roles (for example, Field Inspector vs. Reviewer/Approver for two-person verification).
- **Commercial Market Data Feeds:** Replace unofficial Yahoo Finance and simulated Sesame/Lithium benchmarks with licensed commodity feeds (for example, Refinitiv, Bloomberg, S&P Global Platts, or local exchange feeds such as AFEX).
- **Scheduled Background Jobs:** Move market price refreshes and stale-data/milestone-delay checks to a scheduled cron worker with structured alerting and retry policies.
- **Notifications & Webhooks:** Send email/SMS notifications to investors and investees when reports are published, risk alerts trigger, or repayments post.
- **Compliance & Security Hardening:** Add rate limiting on API routes, Content Security Policy (CSP) headers, centralized error monitoring (for example, Sentry), encrypted backups, audit log export (CSV/PDF), and full CI/CD with automated Playwright E2E and RLS regression tests.
- **Credential Rotation:** Rotate Supabase service-role secrets periodically and manage all environment secrets strictly through Vercel/vault secret stores.
