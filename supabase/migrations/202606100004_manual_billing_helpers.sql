create or replace function public.record_manual_billing_invoice(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_account_kind public.account_kind := coalesce(payload->>'account_kind', 'individual')::public.account_kind;
  target_profile_id uuid := nullif(payload->>'profile_id', '')::uuid;
  target_organization_id uuid := nullif(payload->>'organization_id', '')::uuid;
  target_access_grant_id uuid := nullif(payload->>'access_grant_id', '')::uuid;
  created_invoice public.billing_invoices%rowtype;
begin
  if target_account_kind = 'individual' and target_profile_id is null then
    raise exception 'profile_id is required for individual invoices';
  end if;

  if target_account_kind = 'organization' and target_organization_id is null then
    raise exception 'organization_id is required for organization invoices';
  end if;

  insert into public.billing_invoices (
    account_kind,
    profile_id,
    organization_id,
    access_grant_id,
    invoice_number,
    status,
    currency,
    amount_cents,
    seats,
    period_start,
    period_end,
    issued_at,
    due_at,
    hosted_invoice_url,
    pdf_url,
    notes,
    metadata,
    created_by
  )
  values (
    target_account_kind,
    case when target_account_kind = 'individual' then target_profile_id else null end,
    case when target_account_kind = 'organization' then target_organization_id else null end,
    target_access_grant_id,
    nullif(payload->>'invoice_number', ''),
    coalesce(nullif(payload->>'status', ''), 'issued'),
    coalesce(nullif(payload->>'currency', ''), 'USD'),
    coalesce(nullif(payload->>'amount_cents', '')::numeric, 0),
    nullif(payload->>'seats', '')::int,
    nullif(payload->>'period_start', '')::date,
    nullif(payload->>'period_end', '')::date,
    coalesce(nullif(payload->>'issued_at', '')::timestamptz, now()),
    nullif(payload->>'due_at', '')::timestamptz,
    nullif(payload->>'hosted_invoice_url', ''),
    nullif(payload->>'pdf_url', ''),
    nullif(payload->>'notes', ''),
    coalesce(payload->'metadata', '{}'::jsonb),
    nullif(payload->>'created_by', '')::uuid
  )
  returning * into created_invoice;

  return jsonb_build_object(
    'invoice_id', created_invoice.id,
    'invoice_number', created_invoice.invoice_number,
    'status', created_invoice.status,
    'amount_cents', created_invoice.amount_cents
  );
end;
$$;

create or replace function public.record_manual_payment(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_invoice public.billing_invoices%rowtype;
  target_account_kind public.account_kind := coalesce(payload->>'account_kind', 'individual')::public.account_kind;
  target_profile_id uuid := nullif(payload->>'profile_id', '')::uuid;
  target_organization_id uuid := nullif(payload->>'organization_id', '')::uuid;
  target_access_grant_id uuid := nullif(payload->>'access_grant_id', '')::uuid;
  target_invoice_id uuid := nullif(payload->>'invoice_id', '')::uuid;
  created_payment public.manual_payments%rowtype;
begin
  if target_invoice_id is not null then
    select * into target_invoice
    from public.billing_invoices
    where id = target_invoice_id;

    if not found then
      raise exception 'invoice_id was not found';
    end if;

    target_account_kind := target_invoice.account_kind;
    target_profile_id := target_invoice.profile_id;
    target_organization_id := target_invoice.organization_id;
    target_access_grant_id := coalesce(target_access_grant_id, target_invoice.access_grant_id);
  end if;

  if target_account_kind = 'individual' and target_profile_id is null then
    raise exception 'profile_id is required for individual payments';
  end if;

  if target_account_kind = 'organization' and target_organization_id is null then
    raise exception 'organization_id is required for organization payments';
  end if;

  insert into public.manual_payments (
    invoice_id,
    account_kind,
    profile_id,
    organization_id,
    access_grant_id,
    status,
    currency,
    amount_cents,
    provider,
    reference,
    paid_at,
    notes,
    metadata,
    created_by
  )
  values (
    target_invoice_id,
    target_account_kind,
    case when target_account_kind = 'individual' then target_profile_id else null end,
    case when target_account_kind = 'organization' then target_organization_id else null end,
    target_access_grant_id,
    coalesce(nullif(payload->>'status', ''), 'settled'),
    coalesce(nullif(payload->>'currency', ''), 'USD'),
    coalesce(nullif(payload->>'amount_cents', '')::numeric, 0),
    coalesce(nullif(payload->>'provider', ''), 'manual'),
    nullif(payload->>'reference', ''),
    coalesce(nullif(payload->>'paid_at', '')::timestamptz, now()),
    nullif(payload->>'notes', ''),
    coalesce(payload->'metadata', '{}'::jsonb),
    nullif(payload->>'created_by', '')::uuid
  )
  returning * into created_payment;

  if target_invoice_id is not null and created_payment.status in ('recorded', 'settled') then
    update public.billing_invoices
      set status = 'paid',
          paid_at = coalesce(created_payment.paid_at, now()),
          updated_at = now()
    where id = target_invoice_id;
  end if;

  return jsonb_build_object(
    'payment_id', created_payment.id,
    'invoice_id', created_payment.invoice_id,
    'status', created_payment.status,
    'amount_cents', created_payment.amount_cents
  );
end;
$$;

comment on function public.record_manual_billing_invoice(jsonb) is 'Service-role helper to create manual Nap billing invoices.';
comment on function public.record_manual_payment(jsonb) is 'Service-role helper to record manual Nap payments and mark invoices paid.';
