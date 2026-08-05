create extension if not exists "pgcrypto";

create table businesses (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  whatsapp_number       text not null unique,
  currency              text not null default 'NGN',
  monthly_fixed_costs   numeric(12,2) not null default 0,
  avg_plates_per_month  integer not null default 1,
  timezone              text not null default 'Africa/Lagos',
  created_at            timestamptz not null default now()
);

create table ingredients (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references businesses(id) on delete cascade,
  name                text not null,
  purchase_unit       text not null,
  purchase_qty        numeric(12,3) not null,
  purchase_price      numeric(12,2) not null,
  base_unit           text not null check (base_unit in ('g','ml','piece')),
  qty_in_base_unit    numeric(14,3) not null,
  cost_per_base_unit  numeric(14,6) not null,
  updated_at          timestamptz not null default now(),
  unique (business_id, name)
);

create table ingredient_price_history (
  id             uuid primary key default gen_random_uuid(),
  ingredient_id  uuid not null references ingredients(id) on delete cascade,
  purchase_price numeric(12,2) not null,
  purchase_qty   numeric(12,3) not null,
  recorded_at    timestamptz not null default now()
);

create table recipes (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references businesses(id) on delete cascade,
  name                text not null,
  yield_plates        integer not null check (yield_plates > 0),
  selling_price       numeric(12,2) not null,
  packaging_cost      numeric(12,2) not null default 0,
  gas_cost_per_batch  numeric(12,2) not null default 0,
  delivery_cost       numeric(12,2) not null default 0,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  unique (business_id, name)
);

create table recipe_ingredients (
  id            uuid primary key default gen_random_uuid(),
  recipe_id     uuid not null references recipes(id) on delete cascade,
  ingredient_id uuid references ingredients(id) on delete restrict,
  quantity      numeric(14,3),          -- in ingredient.base_unit, per batch
  fixed_cost    numeric(12,2),          -- when she says "₦1,500 worth of pepper"
  check (quantity is not null or fixed_cost is not null)
);

create table daily_logs (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null references businesses(id) on delete cascade,
  log_date           date not null,
  ad_spend           numeric(12,2) not null default 0,
  messages_received  integer,
  notes              text,
  created_at         timestamptz not null default now(),
  unique (business_id, log_date)
);

create table daily_sales (
  id           uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references daily_logs(id) on delete cascade,
  recipe_id    uuid not null references recipes(id) on delete restrict,
  plates_sold  integer not null check (plates_sold >= 0),
  unique (daily_log_id, recipe_id)
);

create table sessions (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references businesses(id) on delete cascade,
  session_date   date not null,
  current_gate   text not null default 'GATE_1_RECIPE'
                 check (current_gate in
                   ('GATE_1_RECIPE','GATE_2_MARKET','GATE_3_ORDERS',
                    'GATE_4_ADS','DONE')),
  pending        jsonb not null default '{}'::jsonb,  -- data captured out of order
  awaiting       text,                                 -- the clarifying question asked
  updated_at     timestamptz not null default now(),
  unique (business_id, session_date)
);

create table parse_audit (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references businesses(id) on delete cascade,
  gate          text not null,
  raw_transcript text,
  parsed_json   jsonb,
  confidence    text,
  corrected     boolean not null default false,
  created_at    timestamptz not null default now()
);

create table reminder_state (
  business_id     uuid primary key references businesses(id) on delete cascade,
  ladder_step     integer not null default 0,
  last_logged_on  date,
  streak_days     integer not null default 0,
  calls_this_week integer not null default 0,
  updated_at      timestamptz not null default now()
);

create index on daily_logs (business_id, log_date desc);
create index on parse_audit (business_id, created_at desc);
