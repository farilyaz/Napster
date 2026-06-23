create table if not exists public.openrouter_model_snapshots (
    model_id text primary key,
    metadata jsonb not null,
    fetched_at timestamptz not null,
    updated_at timestamptz not null default now()
);

alter table public.openrouter_model_snapshots enable row level security;

revoke all on table public.openrouter_model_snapshots from anon, authenticated;
grant all on table public.openrouter_model_snapshots to service_role;

comment on table public.openrouter_model_snapshots is
    'Last-known-good OpenRouter model metadata used by the server-side proxy after restarts or upstream metadata outages.';
