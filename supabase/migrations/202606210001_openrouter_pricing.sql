-- Re-key hosted pricing to stable OpenRouter model identifiers. Final usage
-- uses OpenRouter's exact returned cost; these rows bound preflight reserves.
begin;

update public.model_pricing
set active = false, effective_to = now(), updated_at = now()
where active and effective_to is null;

insert into public.model_pricing (
  upstream_model, service_tier, context_tier,
  input_cost_per_million_cents, cached_input_cost_per_million_cents,
  output_cost_per_million_cents, reasoning_output_cost_per_million_cents,
  retail_multiplier, effective_from, metadata
) values
  ('openai/gpt-5.5', 'standard', 'short', 500, 50, 3000, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb),
  ('openai/gpt-5.5', 'standard', 'long', 1000, 100, 4500, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb),
  ('openai/gpt-5.4', 'standard', 'short', 250, 25, 1500, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb),
  ('openai/gpt-5.4', 'standard', 'long', 500, 50, 2250, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb),
  ('openai/gpt-5.4-mini', 'standard', 'short', 75, 7.5, 450, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb),
  ('openai/gpt-5.3-codex', 'standard', 'short', 175, 17.5, 1400, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb),
  ('minimax/minimax-m3', 'standard', 'short', 30, 6, 120, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb),
  ('minimax/minimax-m3', 'standard', 'long', 60, 12, 240, null, 1.25, now(), '{"source":"openrouter-models-api"}'::jsonb)
on conflict do nothing;

commit;
