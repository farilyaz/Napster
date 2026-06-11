-- Nap hosted proxy pricing registry.
-- Prices are stored in cents per 1M tokens so provider cost can be computed
-- exactly without relying on mutable application constants.

create table if not exists public.model_pricing (
  id uuid primary key default gen_random_uuid(),
  upstream_model text not null,
  service_tier text not null default 'standard',
  context_tier text not null default 'short',
  currency text not null default 'USD',
  input_cost_per_million_cents numeric(14,6) not null,
  cached_input_cost_per_million_cents numeric(14,6) not null,
  output_cost_per_million_cents numeric(14,6) not null,
  reasoning_output_cost_per_million_cents numeric(14,6),
  retail_multiplier numeric(8,4) not null default 1.25,
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  active boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint model_pricing_effective_range_check check (
    effective_to is null or effective_to > effective_from
  ),
  constraint model_pricing_multiplier_check check (retail_multiplier >= 1)
);

create unique index if not exists model_pricing_active_unique
  on public.model_pricing (upstream_model, service_tier, context_tier)
  where active and effective_to is null;

create index if not exists model_pricing_lookup_idx
  on public.model_pricing (upstream_model, service_tier, context_tier, active, effective_from desc);

insert into public.model_pricing (
  upstream_model,
  service_tier,
  context_tier,
  input_cost_per_million_cents,
  cached_input_cost_per_million_cents,
  output_cost_per_million_cents,
  reasoning_output_cost_per_million_cents,
  retail_multiplier,
  effective_from,
  metadata
) values
  (
    'gpt-5.5', 'standard', 'short',
    500.000000, 50.000000, 3000.000000, null, 2.0,
    '2026-05-28T00:00:00Z',
    '{"source":"https://developers.openai.com/api/docs/pricing","note":"Standard short-context text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.5', 'standard', 'long',
    1000.000000, 100.000000, 4500.000000, null, 2.0,
    '2026-05-28T00:00:00Z',
    '{"source":"https://developers.openai.com/api/docs/pricing","note":"Standard long-context text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.4-mini', 'standard', 'short',
    75.000000, 7.500000, 450.000000, null, 2.0,
    '2026-05-28T00:00:00Z',
    '{"source":"https://developers.openai.com/api/docs/pricing","note":"Standard text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.3-codex', 'standard', 'short',
    175.000000, 17.500000, 1400.000000, null, 2.0,
    '2026-05-28T00:00:00Z',
    '{"source":"https://developers.openai.com/api/docs/models/gpt-5.3-codex","note":"Standard text token pricing per 1M tokens."}'::jsonb
  )
on conflict do nothing;
