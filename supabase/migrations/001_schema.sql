-- 001_schema.sql | Nambikkai (Supabase / PostgreSQL)
create extension if not exists pgcrypto;

create type user_role as enum ('customer','seller','admin','hub_staff');
create type verify_status as enum ('pending','verified','rejected','suspended');
create type order_status as enum ('created','paid','buying','packed','shipped','delivered','cancelled');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role user_role not null default 'customer',
  full_name text,
  preferred_lang text default 'en',
  created_at timestamptz default now()
);

create table districts (id text primary key, name text not null);

create table hubs (
  id uuid primary key default gen_random_uuid(),
  district_id text references districts(id),
  name text not null unique,
  address text
);

create table hub_members (
  hub_id uuid references hubs(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  primary key (hub_id, profile_id)
);

create table places (
  id text primary key,                       -- permanent slug, used in /p/:slug and the QR
  name text not null,
  name_ta text,
  category text not null,
  summary text,
  visitor_notes text,
  address text,
  distance_note text,
  lat double precision,
  lng double precision,
  timings jsonb,
  ticket jsonb,
  images text[] default '{}',
  source text,
  published boolean default false,           -- stays false until lat/lng are filled and checked
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

create table gi_records (
  id serial primary key,
  name text not null,
  application_no int unique,
  status text,
  certificate_no int,
  certificate_date date,
  valid_upto date,
  source_url text
);

create table sellers (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,                 -- permanent, used in /s/:slug and the QR
  owner_id uuid references profiles(id),
  business_name text not null,
  seller_type text,                          -- weaver_society | shop | artisan | manufacturer
  address text,
  place_id text references places(id),
  lat double precision,
  lng double precision,
  gi_record_id int references gi_records(id),
  gi_authorized_user_no text,
  status verify_status not null default 'pending',
  verified_by uuid references profiles(id),
  verified_at timestamptz,
  review_note text,
  public_contact text,
  from_seed boolean default false,
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

create table seller_private (
  seller_id uuid primary key references sellers(id) on delete cascade,
  phone text,
  id_proof_path text
);

create table catalog_items (
  id text primary key,
  name text not null,
  name_ta text,
  category text,
  gi_record_id int references gi_records(id),
  gi_claim text,
  hubs text[] default '{}',
  notes text,
  price_min numeric(10,2),
  price_max numeric(10,2),
  verified boolean default false,
  source text,
  created_at timestamptz default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references sellers(id) on delete cascade,
  catalog_item_id text references catalog_items(id),
  name text not null,
  name_ta text,
  description text,
  category text,
  gi_record_id int references gi_records(id),
  price numeric(10,2),
  price_min numeric(10,2),
  price_max numeric(10,2),
  unit text,
  stock int default 0,
  images text[] default '{}',
  price_updated_at timestamptz default now(),
  active boolean default true
);

create table place_products (
  place_id text references places(id) on delete cascade,
  product_name text,
  note text,
  primary key (place_id, product_name)
);

create table travel_rates (
  mode text primary key,
  base_fare numeric(8,2) default 0,
  per_km numeric(8,2) not null,
  updated_by uuid references profiles(id),
  updated_at timestamptz default now()
);

create table itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  start_label text,
  start_lat double precision,
  start_lng double precision,
  visit_date date,
  departure_time time,
  final_label text,
  arrive_by time,
  share_slug text unique,
  created_at timestamptz default now()
);

create table itinerary_stops (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid references itineraries(id) on delete cascade,
  place_id text references places(id),
  position int not null,
  planned_time time
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  hub_id uuid references hubs(id),
  status order_status default 'created',
  total numeric(10,2),
  razorpay_order_id text unique,
  razorpay_payment_id text,
  shipping_address jsonb,
  courier_name text,
  tracking_no text,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  product_id uuid references products(id),
  seller_id uuid references sellers(id),
  qty int not null,
  unit_price numeric(10,2) not null,
  bought_price numeric(10,2),
  qc_checked boolean default false,
  qc_note text,
  qc_photo text
);

create table seller_payouts (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid references order_items(id),
  seller_id uuid references sellers(id),
  amount numeric(10,2) not null,
  status text default 'pending',
  paid_at timestamptz,
  note text
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  subject_type text,
  subject_id text,
  category text,
  message text,
  contact text,
  status text default 'received',
  created_at timestamptz default now()
);

create table edit_credentials (
  subject_type text not null,
  subject_id text not null,
  pin_hash text not null,
  must_change boolean default true,
  failed_attempts int default 0,
  locked_until timestamptz,
  updated_at timestamptz default now(),
  primary key (subject_type, subject_id)
);

create table edit_log (
  id uuid primary key default gen_random_uuid(),
  subject_type text,
  subject_id text,
  old_values jsonb,
  new_values jsonb,
  edited_via text,
  edited_at timestamptz default now()
);

create index on places (category);
create index on sellers (status);
create index on products (seller_id);
create index on orders (user_id);
create index on orders (hub_id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end; $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.guard_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role then
    if session_user not in ('postgres','supabase_admin')
       and coalesce(auth.role(), '') <> 'service_role'
       and coalesce((select role::text from public.profiles where id = auth.uid()), 'customer') <> 'admin' then
      raise exception 'Only an admin can change a role';
    end if;
  end if;
  return new;
end; $$;

create trigger profiles_guard_role
before update on public.profiles
for each row execute function public.guard_role_change();