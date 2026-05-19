update public.plans
set price_cents = 10000,
    included_tokens = 10000000,
    monthly_action_limit = 100000,
    metadata = coalesce(metadata, '{}'::jsonb) || '{"razorpay_display":"$100/month"}'::jsonb,
    updated_at = now()
where slug = 'ultra';
