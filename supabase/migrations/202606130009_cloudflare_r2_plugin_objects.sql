-- Reference immutable private Cloudflare R2 objects instead of arbitrary public bundle URLs.

alter table public.plugin_versions
  add column if not exists bundle_object_key text;

alter table public.plugin_versions
  add constraint plugin_versions_bundle_object_key_check check (
    bundle_object_key is null
    or (
      bundle_object_key ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,511}$'
      and bundle_object_key not like '%..%'
      and bundle_object_key not like '%//%'
    )
  );

comment on column public.plugin_versions.bundle_object_key is
  'Private immutable object key in the configured Cloudflare R2 bucket.';
