-- 002_rls.sql | Row Level Security. Run after 001_schema.sql
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.my_hubs() returns setof uuid
language sql stable security definer set search_path = public as $$
  select hub_id from public.hub_members where profile_id = auth.uid()
$$;

create or replace function public.owns_seller(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sellers where id = sid and owner_id = auth.uid())
$$;

create or replace function public.seller_status(sid uuid) returns verify_status
language sql stable security definer set search_path = public as $$
  select status from public.sellers where id = sid
$$;

alter table profiles          enable row level security;
alter table districts         enable row level security;
alter table hubs              enable row level security;
alter table hub_members       enable row level security;
alter table places            enable row level security;
alter table gi_records        enable row level security;
alter table sellers           enable row level security;
alter table seller_private    enable row level security;
alter table catalog_items     enable row level security;
alter table products          enable row level security;
alter table place_products    enable row level security;
alter table travel_rates      enable row level security;
alter table itineraries       enable row level security;
alter table itinerary_stops   enable row level security;
alter table orders            enable row level security;
alter table order_items       enable row level security;
alter table seller_payouts    enable row level security;
alter table reports           enable row level security;
alter table edit_credentials  enable row level security;
alter table edit_log          enable row level security;

create policy profiles_select on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_update on profiles for update using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());

create policy districts_read on districts for select using (true);
create policy districts_admin on districts for all using (is_admin()) with check (is_admin());
create policy hubs_read on hubs for select using (true);
create policy hubs_admin on hubs for all using (is_admin()) with check (is_admin());
create policy gi_read on gi_records for select using (true);
create policy gi_admin on gi_records for all using (is_admin()) with check (is_admin());
create policy catalog_read on catalog_items for select using (true);
create policy catalog_admin on catalog_items for all using (is_admin()) with check (is_admin());
create policy place_products_read on place_products for select using (true);
create policy place_products_admin on place_products for all using (is_admin()) with check (is_admin());
create policy rates_read on travel_rates for select using (true);
create policy rates_admin on travel_rates for all using (is_admin()) with check (is_admin());
create policy hub_members_read on hub_members for select using (profile_id = auth.uid() or is_admin());
create policy hub_members_admin on hub_members for all using (is_admin()) with check (is_admin());

create policy places_read on places for select using (published or is_admin());
create policy places_admin on places for all using (is_admin()) with check (is_admin());

create policy sellers_read on sellers for select
  using (status = 'verified' or gi_authorized_user_no is not null or owner_id = auth.uid() or is_admin());
create policy sellers_insert on sellers for insert
  with check (owner_id = auth.uid() and status = 'pending');
create policy sellers_update on sellers for update
  using (owner_id = auth.uid() or is_admin())
  with check (is_admin() or (owner_id = auth.uid() and status = seller_status(id)));
create policy sellers_admin_delete on sellers for delete using (is_admin());

create policy seller_private_all on seller_private for all
  using (owns_seller(seller_id) or is_admin()) with check (owns_seller(seller_id) or is_admin());

create policy products_read on products for select using (
  (active and exists (select 1 from sellers s where s.id = seller_id
                      and (s.status = 'verified' or s.gi_authorized_user_no is not null)))
  or owns_seller(seller_id) or is_admin());
create policy products_write on products for all
  using (owns_seller(seller_id) or is_admin()) with check (owns_seller(seller_id) or is_admin());

create policy itineraries_owner on itineraries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy stops_owner on itinerary_stops for all
  using (exists (select 1 from itineraries i where i.id = itinerary_id and i.user_id = auth.uid()))
  with check (exists (select 1 from itineraries i where i.id = itinerary_id and i.user_id = auth.uid()));

create policy orders_read on orders for select
  using (user_id = auth.uid() or hub_id in (select my_hubs()) or is_admin());
create policy orders_hub_update on orders for update
  using (hub_id in (select my_hubs()) or is_admin()) with check (hub_id in (select my_hubs()) or is_admin());

create policy order_items_read on order_items for select using (
  exists (select 1 from orders o where o.id = order_id
          and (o.user_id = auth.uid() or o.hub_id in (select my_hubs())))
  or owns_seller(seller_id) or is_admin());
create policy order_items_hub_update on order_items for update
  using (exists (select 1 from orders o where o.id = order_id and o.hub_id in (select my_hubs())) or is_admin())
  with check (exists (select 1 from orders o where o.id = order_id and o.hub_id in (select my_hubs())) or is_admin());

create policy payouts_read on seller_payouts for select using (
  is_admin() or owns_seller(seller_id)
  or exists (select 1 from order_items oi join orders o on o.id = oi.order_id
             where oi.id = order_item_id and o.hub_id in (select my_hubs())));
create policy payouts_hub_write on seller_payouts for all
  using (is_admin() or exists (select 1 from order_items oi join orders o on o.id = oi.order_id
             where oi.id = order_item_id and o.hub_id in (select my_hubs())))
  with check (is_admin() or exists (select 1 from order_items oi join orders o on o.id = oi.order_id
             where oi.id = order_item_id and o.hub_id in (select my_hubs())));

create policy reports_insert on reports for insert to anon, authenticated with check (true);
create policy reports_admin_read on reports for select using (is_admin());

create policy edit_log_admin on edit_log for select using (is_admin());