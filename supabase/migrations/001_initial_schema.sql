-- Prudent Monitoring: Initial Database Schema and Row-Level Security
-- Run this script once in the Supabase Dashboard SQL Editor.

create extension if not exists pgcrypto;

-- 1. Organizations
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  type text not null check (type in ('prudent', 'investor', 'investee')),
  sector text,
  registration_ref text,
  created_at timestamptz not null default now()
);

-- 2. User Profiles (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('prudent_admin', 'investor', 'investee')),
  organization_id uuid not null references public.organizations(id),
  created_at timestamptz not null default now()
);

-- 3. Transactions (legally owned by investee, managed by Prudent, shared with assigned investor)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  investee_org_id uuid not null references public.organizations(id),
  investor_org_id uuid not null references public.organizations(id),
  commodity_code text not null,
  commodity_name text not null,
  commercial_activity text not null,
  capital_deployed_ngn numeric(18, 2) not null check (capital_deployed_ngn > 0),
  expected_procurement_mt numeric(14, 2) not null check (expected_procurement_mt > 0),
  deviation_threshold_pct numeric(5, 2) not null default 10.00 check (deviation_threshold_pct >= 0),
  procurement_price_ngn_per_mt numeric(18, 2),
  projected_selling_price_ngn_per_mt numeric(18, 2),
  price_alert_threshold_pct numeric(5, 2) default 10.00,
  start_date date not null,
  maturity_date date not null,
  status text not null default 'active' check (status in ('active', 'at_risk', 'completed')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Milestones
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  title text not null,
  description text,
  target_date date not null,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'delayed')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Monitoring Reports (Draft vs Published vs Amended)
create table if not exists public.monitoring_reports (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  report_number text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'amended')),
  observed_procurement_mt numeric(14, 2) not null check (observed_procurement_mt >= 0),
  summary text not null,
  field_observations text not null,
  inspection_date date not null,
  created_by uuid references public.profiles(id),
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  published_at timestamptz,
  parent_report_id uuid references public.monitoring_reports(id),
  amendment_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (transaction_id, report_number)
);

-- 6. Supporting Evidence Files
create table if not exists public.evidence_files (
  id uuid primary key default gen_random_uuid(),
  monitoring_report_id uuid not null references public.monitoring_reports(id) on delete cascade,
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  file_name text not null,
  file_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  storage_path text not null,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 7. Principal Repayments
create table if not exists public.repayments (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  amount_ngn numeric(18, 2) not null check (amount_ngn > 0),
  repayment_date date not null,
  payment_reference text not null,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 8. Risk Alerts
create table if not exists public.risk_alerts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  source_report_id uuid references public.monitoring_reports(id) on delete set null,
  alert_type text not null check (alert_type in ('procurement_shortfall', 'price_movement', 'milestone_delay', 'manual')),
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  title text not null,
  description text not null,
  metric_expected numeric(14, 2),
  metric_actual numeric(14, 2),
  deviation_pct numeric(6, 2),
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  is_automated boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 9. Recommendations
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  risk_alert_id uuid references public.risk_alerts(id) on delete set null,
  title text not null,
  action_plan text not null,
  priority text not null default 'standard' check (priority in ('standard', 'urgent')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'completed')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 10. Audit Logs (append-only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  transaction_id uuid references public.transactions(id) on delete set null,
  action text not null,
  actor_id uuid references public.profiles(id),
  actor_role text not null,
  summary text not null,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);

-- 11. Cached Commodity Prices
create table if not exists public.commodity_prices (
  commodity_code text primary key,
  commodity_name text not null,
  price_usd_per_mt numeric(14, 2) not null,
  price_ngn_per_mt numeric(18, 2) not null,
  fx_rate_usd_ngn numeric(12, 4) not null,
  unit text not null default 'per metric tonne',
  source_name text not null,
  is_simulated boolean not null default false,
  fetched_at timestamptz not null default now()
);

-- 12. Commodity Price History
create table if not exists public.commodity_price_history (
  id uuid primary key default gen_random_uuid(),
  commodity_code text not null references public.commodity_prices(commodity_code) on delete cascade,
  price_date date not null,
  price_usd_per_mt numeric(14, 2) not null,
  price_ngn_per_mt numeric(18, 2) not null,
  source_name text not null,
  is_simulated boolean not null default false,
  unique (commodity_code, price_date)
);

-- Indexes for common queries
create index if not exists idx_transactions_investor_org on public.transactions(investor_org_id);
create index if not exists idx_transactions_investee_org on public.transactions(investee_org_id);
create index if not exists idx_monitoring_reports_tx_status on public.monitoring_reports(transaction_id, status);
create index if not exists idx_repayments_tx on public.repayments(transaction_id);
create index if not exists idx_risk_alerts_tx on public.risk_alerts(transaction_id);
create index if not exists idx_recommendations_tx on public.recommendations(transaction_id);
create index if not exists idx_audit_logs_tx on public.audit_logs(transaction_id);
create index if not exists idx_price_history_code_date on public.commodity_price_history(commodity_code, price_date);

-- Helper functions for Row-Level Security
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.current_user_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.can_view_transaction(tx_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.transactions t
    where t.id = tx_id
      and (
        public.current_user_role() = 'prudent_admin'
        or (public.current_user_role() = 'investor' and t.investor_org_id = public.current_user_org_id())
        or (public.current_user_role() = 'investee' and t.investee_org_id = public.current_user_org_id())
      )
  );
$$;

-- Enable Row-Level Security on all 12 tables
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.milestones enable row level security;
alter table public.monitoring_reports enable row level security;
alter table public.evidence_files enable row level security;
alter table public.repayments enable row level security;
alter table public.risk_alerts enable row level security;
alter table public.recommendations enable row level security;
alter table public.audit_logs enable row level security;
alter table public.commodity_prices enable row level security;
alter table public.commodity_price_history enable row level security;

-- Drop existing policies before recreating for idempotency
drop policy if exists organizations_select on public.organizations;
drop policy if exists organizations_admin_write on public.organizations;
drop policy if exists profiles_select on public.profiles;
drop policy if exists transactions_select on public.transactions;
drop policy if exists transactions_admin_insert on public.transactions;
drop policy if exists transactions_admin_update on public.transactions;
drop policy if exists transactions_admin_delete on public.transactions;
drop policy if exists milestones_select on public.milestones;
drop policy if exists milestones_admin_write on public.milestones;
drop policy if exists monitoring_reports_select on public.monitoring_reports;
drop policy if exists monitoring_reports_admin_insert on public.monitoring_reports;
drop policy if exists monitoring_reports_admin_update on public.monitoring_reports;
drop policy if exists monitoring_reports_admin_delete on public.monitoring_reports;
drop policy if exists evidence_files_select on public.evidence_files;
drop policy if exists evidence_files_admin_write on public.evidence_files;
drop policy if exists repayments_select on public.repayments;
drop policy if exists repayments_admin_write on public.repayments;
drop policy if exists risk_alerts_select on public.risk_alerts;
drop policy if exists risk_alerts_admin_write on public.risk_alerts;
drop policy if exists recommendations_select on public.recommendations;
drop policy if exists recommendations_admin_write on public.recommendations;
drop policy if exists audit_logs_select on public.audit_logs;
drop policy if exists audit_logs_admin_insert on public.audit_logs;
drop policy if exists commodity_prices_select on public.commodity_prices;
drop policy if exists commodity_prices_admin_write on public.commodity_prices;
drop policy if exists commodity_price_history_select on public.commodity_price_history;
drop policy if exists commodity_price_history_admin_write on public.commodity_price_history;

-- Organizations policies
create policy organizations_select on public.organizations
  for select to authenticated
  using (
    public.current_user_role() = 'prudent_admin'
    or id = public.current_user_org_id()
    or type = 'prudent'
    or exists (
      select 1
      from public.transactions t
      where (
        public.current_user_role() = 'investor'
        and t.investor_org_id = public.current_user_org_id()
        and t.investee_org_id = organizations.id
      )
      or (
        public.current_user_role() = 'investee'
        and t.investee_org_id = public.current_user_org_id()
        and t.investor_org_id = organizations.id
      )
    )
  );

create policy organizations_admin_write on public.organizations
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

-- Profiles policies
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    public.current_user_role() = 'prudent_admin'
    or id = auth.uid()
    or organization_id = public.current_user_org_id()
  );

-- Transactions policies
create policy transactions_select on public.transactions
  for select to authenticated
  using (public.can_view_transaction(id));

create policy transactions_admin_insert on public.transactions
  for insert to authenticated
  with check (public.current_user_role() = 'prudent_admin');

create policy transactions_admin_update on public.transactions
  for update to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

create policy transactions_admin_delete on public.transactions
  for delete to authenticated
  using (public.current_user_role() = 'prudent_admin');

-- Milestones policies
create policy milestones_select on public.milestones
  for select to authenticated
  using (public.can_view_transaction(transaction_id));

create policy milestones_admin_write on public.milestones
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

-- Monitoring Reports policies (drafts strictly hidden from investors and investees)
create policy monitoring_reports_select on public.monitoring_reports
  for select to authenticated
  using (
    public.current_user_role() = 'prudent_admin'
    or (
      public.can_view_transaction(transaction_id)
      and status in ('published', 'amended')
    )
  );

create policy monitoring_reports_admin_insert on public.monitoring_reports
  for insert to authenticated
  with check (public.current_user_role() = 'prudent_admin');

create policy monitoring_reports_admin_update on public.monitoring_reports
  for update to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

create policy monitoring_reports_admin_delete on public.monitoring_reports
  for delete to authenticated
  using (public.current_user_role() = 'prudent_admin');

-- Evidence Files policies (only linked to published/amended reports for non-admins)
create policy evidence_files_select on public.evidence_files
  for select to authenticated
  using (
    public.current_user_role() = 'prudent_admin'
    or (
      public.can_view_transaction(transaction_id)
      and exists (
        select 1
        from public.monitoring_reports r
        where r.id = evidence_files.monitoring_report_id
          and r.status in ('published', 'amended')
      )
    )
  );

create policy evidence_files_admin_write on public.evidence_files
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

-- Repayments policies
create policy repayments_select on public.repayments
  for select to authenticated
  using (public.can_view_transaction(transaction_id));

create policy repayments_admin_write on public.repayments
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

-- Risk Alerts policies
create policy risk_alerts_select on public.risk_alerts
  for select to authenticated
  using (public.can_view_transaction(transaction_id));

create policy risk_alerts_admin_write on public.risk_alerts
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

-- Recommendations policies
create policy recommendations_select on public.recommendations
  for select to authenticated
  using (public.can_view_transaction(transaction_id));

create policy recommendations_admin_write on public.recommendations
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

-- Audit Logs policies (append-only: no update or delete policy)
create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using (
    public.current_user_role() = 'prudent_admin'
    or (transaction_id is not null and public.can_view_transaction(transaction_id))
  );

create policy audit_logs_admin_insert on public.audit_logs
  for insert to authenticated
  with check (public.current_user_role() = 'prudent_admin');

-- Commodity Prices policies
create policy commodity_prices_select on public.commodity_prices
  for select to authenticated
  using (true);

create policy commodity_prices_admin_write on public.commodity_prices
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

create policy commodity_price_history_select on public.commodity_price_history
  for select to authenticated
  using (true);

create policy commodity_price_history_admin_write on public.commodity_price_history
  for all to authenticated
  using (public.current_user_role() = 'prudent_admin')
  with check (public.current_user_role() = 'prudent_admin');

-- Private Storage Bucket for Monitoring Evidence
insert into storage.buckets (id, name, public)
values ('monitoring-evidence', 'monitoring-evidence', false)
on conflict (id) do nothing;

drop policy if exists evidence_storage_admin_select on storage.objects;
drop policy if exists evidence_storage_admin_insert on storage.objects;
drop policy if exists evidence_storage_admin_delete on storage.objects;

create policy evidence_storage_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'monitoring-evidence' and public.current_user_role() = 'prudent_admin');

create policy evidence_storage_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'monitoring-evidence' and public.current_user_role() = 'prudent_admin');

create policy evidence_storage_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'monitoring-evidence' and public.current_user_role() = 'prudent_admin');
