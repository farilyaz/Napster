-- Sync hosted model pricing for the enterprise hardening catalog.
-- Raw provider prices stay exact; retail multiplier models Nap plan usage.

begin;

update public.model_pricing
set
  active = false,
  effective_to = now(),
  updated_at = now()
where active
  and effective_to is null
  and upstream_model in (
    'gpt-5.5',
    'gpt-5.4',
    'gpt-5.4-mini',
    'gpt-5.3-codex',
    'MiniMax-M3',
    'MiniMax-M2.7'
  );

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
    500.000000, 50.000000, 3000.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://openai.com/api/pricing/","note":"OpenAI standard text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.5', 'standard', 'long',
    1000.000000, 100.000000, 4500.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://openai.com/api/pricing/","note":"OpenAI long-context text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.4', 'standard', 'short',
    250.000000, 25.000000, 1500.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://openai.com/api/pricing/","note":"OpenAI standard text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.4', 'standard', 'long',
    500.000000, 50.000000, 2250.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://openai.com/api/pricing/","note":"OpenAI long-context text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.4-mini', 'standard', 'short',
    75.000000, 7.500000, 450.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://openai.com/api/pricing/","note":"OpenAI standard text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'gpt-5.3-codex', 'standard', 'short',
    175.000000, 17.500000, 1400.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://developers.openai.com/api/docs/models/gpt-5.3-codex","note":"OpenAI Codex text token pricing per 1M tokens."}'::jsonb
  ),
  (
    'MiniMax-M3', 'standard', 'short',
    30.000000, 6.000000, 120.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://platform.minimax.io/docs/guides/pricing-paygo","note":"MiniMax M3 <=512k standard tier pricing per 1M tokens."}'::jsonb
  ),
  (
    'MiniMax-M3', 'standard', 'long',
    60.000000, 12.000000, 240.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://platform.minimax.io/docs/guides/pricing-paygo","note":"MiniMax M3 >512k standard tier pricing per 1M tokens."}'::jsonb
  ),
  (
    'MiniMax-M2.7', 'standard', 'short',
    30.000000, 6.000000, 120.000000, null, 1.2500,
    '2026-06-10T00:00:00Z',
    '{"source":"https://platform.minimax.io/docs/guides/pricing-paygo","note":"MiniMax M2.7 standard tier pricing per 1M tokens; cache write is recorded separately when provider reports it."}'::jsonb
  )
on conflict do nothing;

commit;
