alter table public.connector_oauth_transactions
  add column if not exists pkce_encrypted_data_key bytea,
  add column if not exists pkce_nonce bytea,
  add column if not exists pkce_encryption_algorithm text,
  add column if not exists pkce_kms_key_id text;

-- In-flight transactions created before envelope metadata existed cannot be
-- decrypted safely. Invalidate them and require the user to restart consent.
update public.connector_oauth_transactions
set pkce_verifier_ciphertext = null
where pkce_verifier_ciphertext is not null
  and (
    pkce_encrypted_data_key is null
    or pkce_nonce is null
    or pkce_encryption_algorithm is null
    or pkce_kms_key_id is null
  );

alter table public.connector_oauth_transactions
  add constraint connector_oauth_pkce_envelope_check check (
    (
      pkce_verifier_ciphertext is null
      and pkce_encrypted_data_key is null
      and pkce_nonce is null
      and pkce_encryption_algorithm is null
      and pkce_kms_key_id is null
    )
    or (
      pkce_verifier_ciphertext is not null
      and pkce_encrypted_data_key is not null
      and pkce_nonce is not null
      and pkce_encryption_algorithm = 'AES-256-GCM'
      and pkce_kms_key_id is not null
    )
  ) not valid;

alter table public.connector_oauth_transactions
  validate constraint connector_oauth_pkce_envelope_check;
