create or replace function public.rotate_connector_credentials(
  p_connector_account_id uuid,
  p_expected_version bigint,
  p_ciphertext bytea,
  p_nonce bytea,
  p_encryption_algorithm text,
  p_key_version text,
  p_expires_at timestamptz,
  p_refresh_after timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.connector_credentials credential
  set ciphertext = p_ciphertext,
      nonce = p_nonce,
      encryption_algorithm = p_encryption_algorithm,
      key_version = p_key_version,
      credential_version = credential.credential_version + 1,
      expires_at = p_expires_at,
      refresh_after = p_refresh_after,
      rotated_at = now(),
      updated_at = now()
  where credential.connector_account_id = p_connector_account_id
    and credential.credential_version = p_expected_version
    and exists (
      select 1
      from public.connector_accounts account
      where account.id = p_connector_account_id
        and account.status = 'active'
        and account.revoked_at is null
    );

  get diagnostics v_updated = row_count;
  if v_updated = 1 then
    update public.connector_accounts
    set last_verified_at = now(), updated_at = now()
    where id = p_connector_account_id;

    insert into public.connector_audit_events (
      connector_account_id, profile_id, organization_id, event_type, outcome, metadata
    )
    select account.id, account.profile_id, account.organization_id,
           'connector.credential.rotated', 'succeeded',
           jsonb_build_object('key_version', p_key_version)
    from public.connector_accounts account
    where account.id = p_connector_account_id;
  end if;

  return v_updated = 1;
end;
$$;

revoke all on function public.rotate_connector_credentials(
  uuid, bigint, bytea, bytea, text, text, timestamptz, timestamptz
) from public, anon, authenticated;
grant execute on function public.rotate_connector_credentials(
  uuid, bigint, bytea, bytea, text, text, timestamptz, timestamptz
) to service_role;
