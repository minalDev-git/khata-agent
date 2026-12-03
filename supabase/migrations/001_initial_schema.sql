-- Khata Agent: Supabase / Postgres schema

create table shops (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null unique references auth.users(id) on delete cascade,
  name       text not null,
  owner_name text,
  phone      text,
  created_at timestamptz not null default now()
);

create table customers (
  id         uuid primary key default gen_random_uuid(),
  shop_id    uuid not null references shops(id) on delete cascade,
  name       text not null,
  phone      text,            -- stored as 92XXXXXXXXXX so wa.me links work
  notes      text,
  created_at timestamptz not null default now(),
  unique (shop_id, name),
  unique (shop_id, id)
);
create index customers_shop_idx on customers (shop_id);

create table ledger_photos (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  storage_path text not null,
  processing_status text not null default 'pending'
    check (processing_status in ('pending', 'processed', 'failed')),
  created_at timestamptz not null default now()
);

-- One row per ledger line. Positive amounts only; "kind" decides the direction.
create table ledger_entries (
  id           uuid primary key default gen_random_uuid(),
  shop_id      uuid not null references shops(id) on delete cascade,
  customer_id  uuid not null,
  foreign key (shop_id, customer_id) references customers (shop_id, id) on delete cascade,
  kind         text not null check (kind in ('credit_given', 'payment_received')),
  amount       numeric(12,2) not null check (amount > 0),
  description  text,
  entry_date   date not null default current_date,
  source       text not null default 'text' check (source in ('text', 'voice', 'photo', 'manual')), --helps identify how a transaction was recorded
  confidence   numeric(3,2) check (confidence between 0 and 1),  -- allows the AI to indicate how confident it is in extracting the transaction when reading photo/voice
  needs_review boolean not null default false,                   -- lets the agent flag uncertain records for owner approval
  photo_id uuid references ledger_photos(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index ledger_customer_date_idx on ledger_entries (customer_id, entry_date);
create index ledger_review_idx on ledger_entries (shop_id) where needs_review;

-- Reminders the agent drafts and the owner sends (inbound = customer replies pasted back).
create table messages (
  id          uuid primary key default gen_random_uuid(),
  shop_id     uuid not null references shops(id) on delete cascade,
  customer_id uuid not null,
  foreign key (shop_id, customer_id) references customers (shop_id, id) on delete cascade,
  direction   text not null check (direction in ('outbound', 'inbound')),
  body        text not null,
  tone        text check (tone in ('gentle', 'firm', 'final')),
  language    text check (language in ('urdu', 'roman_urdu', 'english')),
  status      text not null default 'draft' check (status in ('draft', 'sent', 'received')),
  created_at  timestamptz not null default now(),
  sent_at     timestamptz
);
create index messages_customer_idx on messages (customer_id, created_at desc);
create index messages_sent_idx on messages (shop_id, sent_at) where status = 'sent';

-- "Friday ko de dunga" becomes a row here; open promises past their date flip to 'broken'.
create table promises (
  id                uuid primary key default gen_random_uuid(),
  shop_id           uuid not null references shops(id) on delete cascade,
  customer_id       uuid not null,
  foreign key (shop_id, customer_id) references customers (shop_id, id) on delete cascade,
  promised_amount   numeric(12,2),
  promised_date     date not null,
  status            text not null default 'open' check (status in ('open', 'kept', 'broken', 'cancelled')),
  source_message_id uuid references messages(id) on delete set null,
  created_at        timestamptz not null default now(),
  resolved_at       timestamptz
);
create index promises_customer_idx on promises (customer_id, status);

-- Agent trace: every run and every tool call, shown in the UI so judges can see the agent working.
create table agent_runs (
  id         uuid primary key default gen_random_uuid(),
  shop_id    uuid not null references shops(id) on delete cascade,
  input_kind text not null default 'text' check (input_kind in ('text', 'voice', 'photo')),
  input_text text,
  reply      text,
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  error text,
  created_at timestamptz not null default now()
);

create table agent_steps (
  id         uuid primary key default gen_random_uuid(),
  run_id     uuid not null references agent_runs(id) on delete cascade,
  step_no    int not null,
  tool_name  text not null,
  args       jsonb,
  result     jsonb,
  created_at timestamptz not null default now()
);
create index agent_steps_run_idx on agent_steps (run_id, step_no);

-- Per-customer running balance. Overdue age and risk are computed in code (FIFO), not here.
create or replace view customer_balances
with (security_invoker = true)
as
select
  c.id as customer_id,
  c.shop_id,
  c.name,
  c.phone,
  coalesce(
    sum(e.amount) filter (where e.kind = 'credit_given'),
    0
  ) as total_credit,
  coalesce(
    sum(e.amount) filter (where e.kind = 'payment_received'),
    0
  ) as total_paid,
  coalesce(
    sum(
      case
        when e.kind = 'credit_given' then e.amount
        else -e.amount
      end
    ),
    0
  ) as balance,
  max(e.entry_date) filter (
    where e.kind = 'payment_received'
  ) as last_payment_date
from customers c
left join ledger_entries e
  on e.customer_id = c.id
  and e.shop_id = c.shop_id
group by c.id;

-- Lock the tables to the service-role key (the Node backend).
alter table shops          enable row level security;
alter table customers      enable row level security;
alter table ledger_entries enable row level security;
alter table ledger_photos enable row level security;
alter table messages       enable row level security;
alter table promises       enable row level security;
alter table agent_runs     enable row level security;
alter table agent_steps    enable row level security;

-- =========================================
-- Ledger entries POLICIES
-- =========================================

create policy "Owners can access their ledger entries"
on ledger_entries
for all
to authenticated
using (
  exists (
    select 1
    from shops
    where shops.id = ledger_entries.shop_id
      and shops.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from shops
    where shops.id = ledger_entries.shop_id
      and shops.owner_id = auth.uid()
  )
);
-- =========================================
-- Shops POLICIES
-- =========================================

create policy "Owners can access their shops"
on shops
for all
to authenticated
using (
  owner_id = auth.uid()
)
with check (
  owner_id = auth.uid()
);

-- =========================================
-- Customer POLICIES
-- =========================================

create policy "Owners can access their customers"
on customers
for all
to authenticated
using (
  exists (
    select 1
    from shops
    where shops.id = customers.shop_id
      and shops.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from shops
    where shops.id = customers.shop_id
      and shops.owner_id = auth.uid()
  )
);
-- =========================================
-- Message POLICIES
-- =========================================

create policy "Owners can access their messages"
on messages
for all
to authenticated
using (
  exists (
    select 1
    from shops
    where shops.id = messages.shop_id
      and shops.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from shops
    where shops.id = messages.shop_id
      and shops.owner_id = auth.uid()
  )
);
-- =========================================
-- Promises POLICIES
-- =========================================

create policy "Owners can access their promises"
on promises
for all
to authenticated
using (
  exists (
    select 1
    from shops
    where shops.id = promises.shop_id
      and shops.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from shops
    where shops.id = promises.shop_id
      and shops.owner_id = auth.uid()
  )
);
-- =========================================
-- Ledger Photos POLICIES
-- =========================================

create policy "Owners can access their ledger photos"
on ledger_photos
for all
to authenticated
using (
  exists (
    select 1
    from shops
    where shops.id = ledger_photos.shop_id
      and shops.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from shops
    where shops.id = ledger_photos.shop_id
      and shops.owner_id = auth.uid()
  )
);
-- =========================================
-- Agents Runs POLICIES
-- =========================================

create policy "Owners can access their agent runs"
on agent_runs
for all
to authenticated
using (
  exists (
    select 1
    from shops
    where shops.id = agent_runs.shop_id
      and shops.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from shops
    where shops.id = agent_runs.shop_id
      and shops.owner_id = auth.uid()
  )
);
-- =========================================
-- Agents Steps POLICIES
-- =========================================

create policy "Owners can access their agent steps"
on agent_steps
for all
to authenticated
using (
  exists (
    select 1
    from agent_runs
    join shops on shops.id = agent_runs.shop_id
    where agent_runs.id = agent_steps.run_id
      and shops.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from agent_runs
    join shops on shops.id = agent_runs.shop_id
    where agent_runs.id = agent_steps.run_id
      and shops.owner_id = auth.uid()
  )
);