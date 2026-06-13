-- Move connector ciphertext metadata from AWS KMS envelopes to versioned Vercel keys.
-- Legacy columns remain nullable for rollback; existing rows require reconnect.

alter table public.connector_oauth_transactions
  add column if not exists pkce_key_version text;

alter table public.connector_credentials
  add column if not exists key_version text;

alter table public.connector_credentials
  alter column encrypted_data_key drop not null,
  alter column kms_key_id drop not null;

update public.connector_accounts account
set status = 'reauthorization_required', updated_at = now()
where exists (
  select 1 from public.connector_credentials credential
  where credential.connector_account_id = account.id
    and credential.key_version is null
);

create or replace function public.store_connector_account_credentials(
  p_connector_id uuid,
  p_profile_id uuid,
  p_provider_account_id text,
  p_display_name text,
  p_granted_scopes text[],
  p_metadata jsonb,
  p_ciphertext bytea,
  p_nonce bytea,
  p_encryption_algorithm text,
  p_key_version text,
  p_expires_at timestamptz,
  p_refresh_after timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account_id uuid;
begin
  insert into public.connector_accounts (
    connector_id, profile_id, provider_account_id, display_name, granted_scopes,
    status, connected_at, last_verified_at, revoked_at, metadata, updated_at
  ) values (
    p_connector_id, p_profile_id, p_provider_account_id, p_display_name, p_granted_scopes,
    'active', now(), now(), null, coalesce(p_metadata, '{}'::jsonb), now()
  )
  on conflict (profile_id, connector_id, provider_account_id)
    where profile_id is not null and revoked_at is null
  do update set
    display_name = excluded.display_name,
    granted_scopes = excluded.granted_scopes,
    status = 'active',
    last_verified_at = now(),
    metadata = excluded.metadata,
    updated_at = now()
  returning id into v_account_id;

  insert into public.connector_credentials (
    connector_account_id, ciphertext, encrypted_data_key, nonce, encryption_algorithm,
    kms_key_id, key_version, expires_at, refresh_after, rotated_at, updated_at
  ) values (
    v_account_id, p_ciphertext, null, p_nonce, p_encryption_algorithm,
    null, p_key_version, p_expires_at, p_refresh_after, now(), now()
  )
  on conflict (connector_account_id)
  do update set
    ciphertext = excluded.ciphertext,
    encrypted_data_key = null,
    nonce = excluded.nonce,
    encryption_algorithm = excluded.encryption_algorithm,
    kms_key_id = null,
    key_version = excluded.key_version,
    credential_version = connector_credentials.credential_version + 1,
    expires_at = excluded.expires_at,
    refresh_after = excluded.refresh_after,
    rotated_at = now(),
    updated_at = now();

  insert into public.connector_audit_events (
    profile_id, connector_account_id, event_type, outcome, metadata
  ) values (
    p_profile_id, v_account_id, 'connector.oauth.completed', 'succeeded',
    jsonb_build_object('provider_account_id', p_provider_account_id, 'key_version', p_key_version)
  );

  return v_account_id;
end;
$$;

revoke all on function public.store_connector_account_credentials(
  uuid, uuid, text, text, text[], jsonb, bytea, bytea, text, text, timestamptz, timestamptz
) from public, anon, authenticated;
grant execute on function public.store_connector_account_credentials(
  uuid, uuid, text, text, text[], jsonb, bytea, bytea, text, text, timestamptz, timestamptz
) to service_role;
