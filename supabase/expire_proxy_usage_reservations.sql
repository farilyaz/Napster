-- Operator-safe cleanup for stale hosted proxy usage reservations.
--
-- Run from the Supabase SQL editor or a service-role maintenance job.
-- This only expires reservations whose expires_at is already in the past and
-- releases their reserved budget back to the access grant.

select public.expire_proxy_usage_reservations() as expired_reservations;
