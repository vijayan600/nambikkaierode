-- Apply once AFTER 001, 002 and 003. No seed data is overwritten.
begin;
-- SQL-created tables in this project have no API grants yet. RLS remains enabled.
grant usage on schema public to anon,authenticated,service_role;
grant select on places,sellers,catalog_items,gi_records,products,place_products,travel_rates,districts,hubs to anon,authenticated;
grant select on profiles,hub_members,seller_private,itineraries,itinerary_stops,orders,order_items,seller_payouts,reports to authenticated;
grant insert on reports to anon,authenticated;
grant insert,update,delete on places,catalog_items,gi_records,place_products,travel_rates,districts,hubs,hub_members,seller_private,itineraries,itinerary_stops to authenticated;
grant update on profiles,reports to authenticated;
grant delete on products,sellers to authenticated;
grant usage,select on sequence gi_records_id_seq to authenticated;
grant all on all tables in schema public to service_role;
grant usage,select on all sequences in schema public to service_role;
alter table places add column if not exists visitor_notes_verified boolean not null default false;
alter table places add column if not exists owner_updated_at timestamptz;
alter table sellers add column if not exists owner_updated_at timestamptz;
alter table itinerary_stops add column if not exists duration_minutes integer not null default 30 check(duration_minutes between 0 and 1440);
alter table itineraries add column if not exists final_lat double precision;
alter table itineraries add column if not exists final_lng double precision;
alter table orders add column if not exists product_subtotal numeric(10,2);
alter table orders add column if not exists shipping_fee numeric(10,2);
alter table orders add column if not exists handling_fee numeric(10,2);
create unique index if not exists payout_item_unique on seller_payouts(order_item_id);
create unique index if not exists payment_id_unique on orders(razorpay_payment_id) where razorpay_payment_id is not null;
-- Client writes cannot alter verification or payment fields, even with a valid session.
revoke update,insert on sellers from anon,authenticated;
grant update(business_name,seller_type,address,place_id,lat,lng,public_contact,updated_at) on sellers to authenticated;
grant insert(slug,owner_id,business_name,seller_type,address,place_id,lat,lng,public_contact,status) on sellers to authenticated;
revoke insert,update on products from anon,authenticated;
grant insert(seller_id,catalog_item_id,name,name_ta,description,category,price,price_min,price_max,unit,stock,images,active,price_updated_at) on products to authenticated;
grant update(name,name_ta,description,category,price,price_min,price_max,unit,stock,images,active,price_updated_at,seller_id) on products to authenticated;
revoke insert,update,delete on orders,order_items,seller_payouts from anon,authenticated;
revoke all on edit_credentials,edit_log from anon,authenticated;
grant select on edit_log to authenticated;
create policy reports_admin_update on reports for update using(is_admin()) with check(is_admin());
drop policy sellers_read on sellers;
create policy sellers_read on sellers for select using(status='verified' or (from_seed and gi_authorized_user_no is not null and status='pending') or owner_id=auth.uid() or is_admin());
drop policy products_read on products;
create policy products_read on products for select using((active and exists(select 1 from sellers s where s.id=seller_id and s.status='verified')) or owns_seller(seller_id) or is_admin());
drop policy place_products_read on place_products;
create policy place_products_read on place_products for select using(exists(select 1 from places p where p.id=place_id and p.published) or is_admin());
create or replace function admin_review_seller(sid uuid,new_status verify_status,note text,au text) returns void
language plpgsql security definer set search_path=public as $$
begin
 if not is_admin() then raise exception 'Admin required'; end if;
 update sellers set status=new_status,review_note=left(note,2000),gi_authorized_user_no=nullif(au,''),verified_by=case when new_status='verified' then auth.uid() else null end,verified_at=case when new_status='verified' then now() else null end,updated_at=now() where id=sid;
end; $$;
revoke all on function admin_review_seller(uuid,verify_status,text,text) from public,anon;
grant execute on function admin_review_seller(uuid,verify_status,text,text) to authenticated;
create or replace function save_trip(payload jsonb) returns text language plpgsql security definer set search_path=public,extensions as $$
declare tid uuid; token text; stop jsonb; pos int:=0; sp places; fp places;
begin
 if auth.uid() is null then raise exception 'Sign in to save'; end if;
 if jsonb_typeof(payload->'stops')<>'array' or jsonb_array_length(payload->'stops') not between 1 and 30 then raise exception 'Choose 1 to 30 stops'; end if;
 select * into sp from places where id=payload->>'startId' and published and lat is not null and lng is not null;
 select * into fp from places where id=payload->>'finalId' and published and lat is not null and lng is not null;
 token:=encode(gen_random_bytes(24),'hex');
 insert into itineraries(user_id,start_label,start_lat,start_lng,final_label,final_lat,final_lng,visit_date,departure_time,arrive_by,share_slug) values(auth.uid(),coalesce(sp.name,'First stop'),sp.lat,sp.lng,coalesce(fp.name,'Last stop'),fp.lat,fp.lng,(payload->>'date')::date,(payload->>'departure')::time,nullif(payload->>'arriveBy','')::time,token) returning id into tid;
 for stop in select value from jsonb_array_elements(payload->'stops') loop
  if not exists(select 1 from places where id=stop->>'place_id' and published and lat is not null and lng is not null) then raise exception 'A place is unavailable'; end if;
  insert into itinerary_stops(itinerary_id,place_id,position,duration_minutes) values(tid,stop->>'place_id',pos,(stop->>'minutes')::int);pos:=pos+1;
 end loop;return token;
end; $$;
revoke all on function save_trip(jsonb) from public,anon;
grant execute on function save_trip(jsonb) to authenticated;
create or replace function get_shared_trip(token text) returns jsonb language sql stable security definer set search_path=public as $$
 select jsonb_build_object('visit_date',i.visit_date,'departure_time',i.departure_time,'start_label',i.start_label,'final_label',i.final_label,'stops',coalesce((select jsonb_agg(jsonb_build_object('name',p.name,'place_id',p.id,'minutes',s.duration_minutes,'position',s.position) order by s.position) from itinerary_stops s join places p on p.id=s.place_id and p.published where s.itinerary_id=i.id),'[]'::jsonb)) from itineraries i where i.share_slug=token and length(token)=48
$$;
revoke all on function get_shared_trip(text) from public;
grant execute on function get_shared_trip(text) to anon,authenticated;
create table request_limits(bucket text primary key,hits integer not null,expires_at timestamptz not null);
grant all on request_limits to service_role;
alter table request_limits enable row level security;
revoke all on request_limits from anon,authenticated;
create or replace function consume_limit(key text,max_hits integer,seconds integer) returns boolean language plpgsql security definer set search_path=public as $$
declare n integer;
begin
 delete from request_limits where expires_at<now()-interval '1 day';
 insert into request_limits(bucket,hits,expires_at) values(key,1,now()+make_interval(secs=>seconds)) on conflict(bucket) do update set hits=case when request_limits.expires_at<now() then 1 else request_limits.hits+1 end,expires_at=case when request_limits.expires_at<now() then now()+make_interval(secs=>seconds) else request_limits.expires_at end returning hits into n;return n<=max_hits;
end; $$;
revoke all on function consume_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function consume_limit(text,integer,integer) to service_role;
commit;
