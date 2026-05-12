-- ─────────────────────────────────────────────────────────────────────────────
-- Keheilan FarmScore Marketplace — Supabase / Postgres schema
-- Run this in Supabase SQL Editor after creating the project.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ─── ENUMS ───────────────────────────────────────────────────────────────────
do $$ begin
  create type user_role as enum ('investor', 'landowner', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type kyc_status as enum ('not_started', 'pending', 'verified', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type listing_status as enum ('draft', 'pending_review', 'active', 'funded', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type investment_model as enum ('fractional_land', 'farm_operations', 'hybrid');
exception when duplicate_object then null; end $$;

do $$ begin
  create type investment_status as enum ('pending', 'committed', 'active', 'exited');
exception when duplicate_object then null; end $$;

do $$ begin
  create type document_type as enum (
    'D1_title_deed','D2_title_search','D3_tax_records','D4_property_survey',
    'D5_soil_map','D6_yield_history','D7_lease_agreement','D8_owner_identity',
    'D9_active_use_declaration',
    'O1_env_assessment','O2_water_rights','O3_irrigation_map',
    'O4_soil_test','O5_pesticide_records','O6_water_quality',
    'O7_organic_cert','O8_past_land_use'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type document_status as enum ('uploaded','processing','verified','flagged','rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type risk_band as enum ('low','moderate','high','speculative');
exception when duplicate_object then null; end $$;

do $$ begin
  create type insight_module as enum ('thesis','red_flags','comparables','recommendations');
exception when duplicate_object then null; end $$;

-- ─── USERS ───────────────────────────────────────────────────────────────────
create table if not exists users (
  id uuid primary key default uuid_generate_v4(),
  email text not null unique,
  phone text,
  role user_role not null default 'investor',
  kyc_status kyc_status not null default 'not_started',
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists user_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  full_name text not null,
  national_id_hash text,
  governorate text,
  investor_classification text check (investor_classification in ('retail','accredited')),
  risk_profile_json jsonb,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── LISTINGS ────────────────────────────────────────────────────────────────
create table if not exists listings (
  id uuid primary key default uuid_generate_v4(),
  landowner_id uuid references users(id) on delete set null,
  name text not null,
  description text,
  governorate text not null,
  coordinates_lat double precision,
  coordinates_lon double precision,
  boundary_geojson jsonb,
  land_size_feddan numeric(10,2) not null,
  primary_crop text not null,
  secondary_crops text[],
  years_operating int default 0,
  current_use_status text check (current_use_status in ('active','fallow','leased')),
  asking_price_egp_per_feddan numeric(14,2) not null,
  total_valuation_egp numeric(16,2) not null,
  current_annual_lease_egp numeric(14,2),
  investment_models investment_model[] not null default array['fractional_land']::investment_model[],
  min_investment_egp numeric(14,2) not null default 5000,
  target_raise_egp numeric(16,2) not null,
  raised_so_far_egp numeric(16,2) not null default 0,
  listing_status listing_status not null default 'draft',
  hero_image_url text,
  gallery_image_urls text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  funding_deadline timestamptz,
  feature_vector_json jsonb
);
create index if not exists idx_listings_status on listings(listing_status);
create index if not exists idx_listings_governorate on listings(governorate);
create index if not exists idx_listings_crop on listings(primary_crop);

-- ─── DOCUMENTS ───────────────────────────────────────────────────────────────
create table if not exists documents (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references listings(id) on delete cascade,
  document_type document_type not null,
  file_url text not null,
  file_size_bytes bigint,
  mime_type text,
  ocr_text text,
  ocr_lang text,
  upload_status document_status not null default 'uploaded',
  flag_reason text,
  uploaded_at timestamptz not null default now(),
  processed_at timestamptz,
  doc_hash text
);
create index if not exists idx_documents_listing on documents(listing_id);
create index if not exists idx_documents_type on documents(document_type);

-- ─── FARMSCORES ──────────────────────────────────────────────────────────────
create table if not exists farm_scores (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references listings(id) on delete cascade,
  composite_score numeric(5,2) not null,
  score_std_dev numeric(5,2) not null,
  sub_score_soil numeric(5,2),
  sub_score_yield numeric(5,2),
  sub_score_water numeric(5,2),
  sub_score_legal numeric(5,2),
  sub_score_climate numeric(5,2),
  sub_score_operational numeric(5,2),
  document_completeness_pct numeric(5,2),
  risk_band risk_band not null,
  projected_yield_low numeric(5,2),
  projected_yield_high numeric(5,2),
  projected_appreciation_low numeric(5,2),
  projected_appreciation_high numeric(5,2),
  blended_irr_low numeric(5,2),
  blended_irr_high numeric(5,2),
  feature_vector_json jsonb,
  model_version text,
  scored_at timestamptz not null default now()
);
create index if not exists idx_farmscores_listing on farm_scores(listing_id);
create unique index if not exists uq_farmscores_listing_latest on farm_scores(listing_id, scored_at desc);

-- ─── AI INSIGHTS ─────────────────────────────────────────────────────────────
create table if not exists ai_insights (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references listings(id) on delete cascade,
  module insight_module not null,
  content_json jsonb not null,
  prompt_version text,
  llm_provider text,
  llm_model text,
  doc_hash text,
  generated_at timestamptz not null default now(),
  expires_at timestamptz
);
create unique index if not exists uq_insights_listing_module on ai_insights(listing_id, module);

-- ─── INVESTMENTS ─────────────────────────────────────────────────────────────
create table if not exists investments (
  id uuid primary key default uuid_generate_v4(),
  investor_id uuid not null references users(id) on delete cascade,
  listing_id uuid not null references listings(id) on delete cascade,
  amount_egp numeric(14,2) not null,
  units numeric(14,4) not null,
  ownership_pct numeric(7,4) not null,
  investment_model investment_model not null,
  status investment_status not null default 'pending',
  committed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_investments_investor on investments(investor_id);
create index if not exists idx_investments_listing on investments(listing_id);

-- ─── DISTRIBUTIONS ───────────────────────────────────────────────────────────
create table if not exists distributions (
  id uuid primary key default uuid_generate_v4(),
  listing_id uuid not null references listings(id) on delete cascade,
  investor_id uuid references users(id) on delete set null,
  amount_egp numeric(14,2) not null,
  distribution_type text check (distribution_type in ('yield','appreciation','principal')),
  period text,
  paid_at timestamptz not null default now(),
  annual_yield_realized_pct numeric(7,4)
);
create index if not exists idx_distributions_investor on distributions(investor_id);
create index if not exists idx_distributions_listing on distributions(listing_id);

-- ─── BLR MODEL STATE ─────────────────────────────────────────────────────────
create table if not exists blr_model_state (
  id uuid primary key default uuid_generate_v4(),
  version text not null,
  weights_json jsonb not null,
  covariance_json jsonb not null,
  noise_precision numeric not null,
  feature_means_json jsonb,
  feature_stds_json jsonb,
  n_training_samples int not null,
  last_updated_at timestamptz not null default now()
);

-- ─── AUDIT LOG ───────────────────────────────────────────────────────────────
create table if not exists audit_log (
  id uuid primary key default uuid_generate_v4(),
  actor_user_id uuid references users(id) on delete set null,
  action text not null,
  resource_type text,
  resource_id uuid,
  metadata_json jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_actor on audit_log(actor_user_id);
create index if not exists idx_audit_resource on audit_log(resource_type, resource_id);

-- ─── HELPER: keep listings.updated_at fresh ──────────────────────────────────
create or replace function _bump_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_listings_bump on listings;
create trigger trg_listings_bump before update on listings
  for each row execute function _bump_updated_at();

drop trigger if exists trg_profiles_bump on user_profiles;
create trigger trg_profiles_bump before update on user_profiles
  for each row execute function _bump_updated_at();
