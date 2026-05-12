-- Run once in Supabase SQL Editor if `distributions` was created from an older schema
-- without this column (fixes PGRST204: column not in schema cache).
alter table public.distributions
  add column if not exists annual_yield_realized_pct numeric(7,4);
