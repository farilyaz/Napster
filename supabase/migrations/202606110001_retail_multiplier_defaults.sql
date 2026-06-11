-- Keep Nap retail metering at a 20% margin: users consume plan credits at 1.25x provider cost.

alter table if exists public.model_pricing
  alter column retail_multiplier set default 1.25;

alter table if exists public.usage_events
  alter column retail_multiplier set default 1.25;

update public.model_pricing
  set retail_multiplier = 1.25,
      updated_at = now()
  where active = true
    and retail_multiplier = 2.0;
