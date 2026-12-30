-- Time Savings on Travels — Supabase (PostgreSQL) Schema
-- Run this SQL once in Supabase Dashboard -> SQL Editor before seeding.

create table if not exists public.users (
  id text primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'owner',
  phone text,
  district_id text,
  station_name text,
  operator_type text,
  license_ref text,
  verification_status text not null default 'approved',
  created_at timestamptz not null default now()
);

create index if not exists idx_users_role on public.users (role);

create table if not exists public.sessions (
  token text primary key,
  user_id text not null references public.users (id) on delete cascade,
  expires_at bigint not null
);

create index if not exists idx_sessions_user_id on public.sessions (user_id);

create table if not exists public.districts (
  id text primary key,
  name_en text not null,
  name_ta text not null,
  name_si text not null,
  has_full_data integer not null default 0,
  places_json text not null default '[]'
);

create table if not exists public.routes (
  id text primary key,
  from_place text not null,
  to_place text not null,
  via text not null,
  via_ta text,
  via_si text,
  waypoints_json text not null default '[]',
  stop_ids_json text not null default '[]',
  label_en text not null,
  label_ta text,
  label_si text,
  distance_km double precision,
  duration_minutes integer
);

create table if not exists public.bus_fleet (
  id text primary key,
  bus_name text not null,
  bus_number text not null,
  owner_name text not null,
  operator text not null,
  is_ac integer not null default 0,
  route_permit_no text,
  permit_valid_until text,
  station_district_id text not null,
  route_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.buses (
  id text primary key,
  operator text not null,
  is_ac integer not null default 0,
  departure text not null,
  tolerance_minutes integer not null default 10,
  route_id text not null,
  stop_times_json text,
  note text,
  special_day_note integer default 1,
  service_label text,
  bus_name text,
  bus_number text,
  owner_name text,
  route_permit_no text,
  permit_valid_until text,
  assigned_bus_id text,
  actual_departure text,
  return_departure text,
  depot text,
  submitted_by text,
  submitted_by_name text,
  status text not null default 'approved',
  live_status text not null default 'scheduled',
  live_updated_at text,
  live_updated_by text,
  live_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_buses_route_id on public.buses (route_id);
create index if not exists idx_buses_status on public.buses (status);
create index if not exists idx_buses_submitted_by on public.buses (submitted_by);

create table if not exists public.vehicles (
  id text primary key,
  owner_id text not null,
  owner_email text not null,
  owner_name text not null,
  type text not null,
  brand text not null,
  model text not null,
  year integer not null,
  seats integer not null,
  is_ac integer not null default 0,
  contact text not null,
  address text,
  district_id text not null,
  place_id text not null,
  price double precision not null,
  price_unit text default 'day',
  extra_details text,
  photos_json text not null default '[]',
  updated_at timestamptz not null default now()
);

create index if not exists idx_vehicles_district_id on public.vehicles (district_id);
create index if not exists idx_vehicles_owner_id on public.vehicles (owner_id);

create table if not exists public.tourist_places (
  id text primary key,
  district_id text not null,
  name_en text not null,
  name_ta text not null,
  name_si text not null,
  short_desc_en text,
  short_desc_ta text,
  short_desc_si text,
  description_en text not null,
  description_ta text,
  description_si text,
  photos_json text not null default '[]',
  model_3d text,
  lat double precision not null,
  lng double precision not null,
  best_time_en text,
  best_time_ta text,
  best_time_si text,
  how_to_reach_en text,
  how_to_reach_ta text,
  how_to_reach_si text,
  nearest_bus_place_id text,
  category text,
  submitted_by text
);

create index if not exists idx_tourist_places_district_id on public.tourist_places (district_id);

create table if not exists public.station_contacts (
  id text primary key,
  district_id text not null,
  district_en text not null,
  district_ta text not null,
  district_si text not null,
  name_en text not null,
  name_ta text not null,
  name_si text not null,
  operator text not null,
  phone text not null,
  alt_phone text,
  address text,
  source text
);

create index if not exists idx_station_contacts_district_id on public.station_contacts (district_id);

create table if not exists public.feedback (
  id text primary key,
  rating integer not null,
  category text not null,
  comment text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on all tables so direct anon browser access is denied.
-- The server API (Vercel serverless function) uses SUPABASE_SERVICE_ROLE_KEY strictly on the server.
alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.districts enable row level security;
alter table public.routes enable row level security;
alter table public.bus_fleet enable row level security;
alter table public.buses enable row level security;
alter table public.vehicles enable row level security;
alter table public.tourist_places enable row level security;
alter table public.station_contacts enable row level security;
alter table public.feedback enable row level security;
alter table public.contact_messages enable row level security;

-- Optional: Create a public Storage bucket named "travels-uploads" in Supabase Dashboard -> Storage
-- (or run the SQL below if your project allows storage schema inserts):
-- insert into storage.buckets (id, name, public)
-- values ('travels-uploads', 'travels-uploads', true)
-- on conflict (id) do nothing;
