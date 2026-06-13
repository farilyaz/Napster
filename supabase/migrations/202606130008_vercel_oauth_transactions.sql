-- Accept versioned Vercel-key PKCE ciphertext and return it atomically on consume.

alter table public.connector_oauth_transactions
  drop constraint if exists connector_oauth_pkce_envelope_check;

alter table public.connector_oauth_transactions
  add constraint connector_oauth_pkce_envelope_check check (
    pkce_verifier_ciphertext is not null
    and pkce_nonce is not null
    and pkce_encryption_algorithm = 'AES-256-GCM'
    and pkce_key_version is not null
  );

create or replace function public.consume_connector_oauth_transaction(p_state_hash text)
returns table (
  transaction_id uuid,
  connector_id uuid,
  profile_id uuid,
  organization_id uuid,
  pkce_verifier_ciphertext bytea,
  pkce_nonce bytea,
  pkce_encryption_algorithm text,
  pkce_key_version text,
  redirect_uri text,
  requested_scopes text[],
  return_uri text
)
language sql
security definer
set search_path = public
as $$
  update public.connector_oauth_transactions transactions
  set consumed_at = now()
  where transactions.state_hash = p_state_hash
    and transactions.consumed_at is null
    and transactions.expires_at > now()
    and transactions.pkce_verifier_ciphertext is not null
    and transactions.pkce_nonce is not null
    and transactions.pkce_encryption_algorithm = 'AES-256-GCM'
    and transactions.pkce_key_version is not null
  returning
    transactions.id,
    transactions.connector_id,
    transactions.profile_id,
    transactions.organization_id,
    transactions.pkce_verifier_ciphertext,
    transactions.pkce_nonce,
    transactions.pkce_encryption_algorithm,
    transactions.pkce_key_version,
    transactions.redirect_uri,
    transactions.requested_scopes,
    transactions.return_uri;
$$;

revoke all on function public.consume_connector_oauth_transaction(text) from public, anon, authenticated;
grant execute on function public.consume_connector_oauth_transaction(text) to service_role;
