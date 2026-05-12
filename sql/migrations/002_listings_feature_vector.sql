-- Stores BLR input features used for scoring new listings created from the wizard.
alter table public.listings
  add column if not exists feature_vector_json jsonb;
