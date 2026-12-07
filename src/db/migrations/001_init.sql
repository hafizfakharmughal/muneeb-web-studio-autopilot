-- Phase 0: core schema. Lead state machine + tasks + reports + approvals.
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  place_id text unique not null,
  name text not null,
  phone text,
  address text,
  category text,
  hours jsonb,
  rating numeric,
  review_count int,
  map_link text,
  score int default 0,
  state text not null default 'found',
  do_not_contact boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists lead_state_history (
  id bigserial primary key,
  lead_id uuid not null references leads(id) on delete cascade,
  from_state text,
  to_state text not null,
  actor text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  agent text not null,
  input jsonb not null default '{}',
  status text not null default 'queued',
  attempts int not null default 0,
  max_attempts int not null default 3,
  max_model_calls int not null default 20,
  model_calls int not null default 0,
  deadline timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  agent text not null,
  summary text not null,
  result jsonb not null default '{}',
  attempts int not null default 0,
  time_taken_ms int,
  links jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table if not exists approvals (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  kind text not null,
  item_ref text,
  status text not null default 'pending',
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  direction text not null,
  channel text not null default 'whatsapp',
  body text not null,
  dry_run boolean not null default true,
  status text not null default 'queued',
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into settings(key,value) values ('DRY_RUN','true'::jsonb) on conflict (key) do nothing;
