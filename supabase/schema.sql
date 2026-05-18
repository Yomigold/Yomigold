-- Ledgr SGD — Supabase Schema
-- Run this in your Supabase SQL editor to set up all tables.

-- ─── transactions ───────────────────────────────────────────
create table if not exists transactions (
  ref            text primary key unique,
  item           text,
  seller_ref     text,
  buyer_ref      text,
  collected      numeric,
  seller_payout  numeric,
  margin         numeric,
  notes          text,
  status         text default 'pending_pickup',
  date           text,
  created_at     timestamptz default now()
);

alter table transactions enable row level security;
create policy "allow_all_transactions" on transactions for all using (true) with check (true);

-- ─── pickups ────────────────────────────────────────────────
create table if not exists pickups (
  ref             text primary key unique,
  txn_ref         text,
  item            text,
  buyer_ref       text,
  status          text default 'pending',
  date            text,
  completed_date  text,
  created_at      timestamptz default now()
);

alter table pickups enable row level security;
create policy "allow_all_pickups" on pickups for all using (true) with check (true);

-- ─── sellers ────────────────────────────────────────────────
create table if not exists sellers (
  ref         text primary key unique,
  name        text,
  phone       text,
  area        text,
  notes       text,
  date        text,
  created_at  timestamptz default now()
);

alter table sellers enable row level security;
create policy "allow_all_sellers" on sellers for all using (true) with check (true);

-- ─── buyers ─────────────────────────────────────────────────
create table if not exists buyers (
  ref          text primary key unique,
  name         text,
  phone        text,
  area         text,
  outstanding  numeric default 0,
  date         text,
  created_at   timestamptz default now()
);

alter table buyers enable row level security;
create policy "allow_all_buyers" on buyers for all using (true) with check (true);

-- ─── expenses ───────────────────────────────────────────────
create table if not exists expenses (
  ref          text primary key unique,
  category     text,
  description  text,
  amount       numeric,
  date         text,
  created_at   timestamptz default now()
);

alter table expenses enable row level security;
create policy "allow_all_expenses" on expenses for all using (true) with check (true);

-- ─── settings ───────────────────────────────────────────────
create table if not exists settings (
  key    text primary key,
  value  text
);

alter table settings enable row level security;
create policy "allow_all_settings" on settings for all using (true) with check (true);

-- Seed cash_on_hand
insert into settings (key, value) values ('cash_on_hand', '0')
on conflict (key) do nothing;
