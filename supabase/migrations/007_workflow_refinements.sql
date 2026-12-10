begin;
-- Coordinates chosen explicitly by the visitor are stored as route endpoints, not new place records.
create or replace function save_trip(payload jsonb) returns text language plpgsql security definer set search_path=public,extensions as $$
declare tid uuid; token text; stop jsonb; pos int:=0; sp places; fp places; point jsonb;
begin
 if auth.uid() is null then raise exception 'Sign in to save'; end if;
 if jsonb_typeof(payload->'stops')<>'array' or jsonb_array_length(payload->'stops') not between 1 and 30 then raise exception 'Choose 1 to 30 stops'; end if;
 select * into sp from places where id=payload->>'startId' and published and lat is not null and lng is not null;
 select * into fp from places where id=payload->>'finalId' and published and lat is not null and lng is not null;
 if payload->>'startId'='__custom' then
  point:=payload->'startPoint';if point is null or point->>'lat' is null or point->>'lng' is null then raise exception 'Choose starting point';end if;
  sp.name:=left(coalesce(nullif(point->>'name',''),'Selected map point'),150);sp.lat:=(point->>'lat')::float8;sp.lng:=(point->>'lng')::float8;
  if not(sp.lat between -90 and 90 and sp.lng between -180 and 180) then raise exception 'Invalid start coordinates';end if;
 end if;
 if payload->>'finalId'='__custom' then
  point:=payload->'finalPoint';if point is null or point->>'lat' is null or point->>'lng' is null then raise exception 'Choose final point';end if;
  fp.name:=left(coalesce(nullif(point->>'name',''),'Selected map point'),150);fp.lat:=(point->>'lat')::float8;fp.lng:=(point->>'lng')::float8;
  if not(fp.lat between -90 and 90 and fp.lng between -180 and 180) then raise exception 'Invalid final coordinates';end if;
 end if;
 token:=encode(gen_random_bytes(24),'hex');
 insert into itineraries(user_id,start_label,start_lat,start_lng,final_label,final_lat,final_lng,visit_date,departure_time,arrive_by,share_slug) values(auth.uid(),coalesce(sp.name,'First stop'),sp.lat,sp.lng,coalesce(fp.name,'Last stop'),fp.lat,fp.lng,(payload->>'date')::date,(payload->>'departure')::time,nullif(payload->>'arriveBy','')::time,token) returning id into tid;
 for stop in select value from jsonb_array_elements(payload->'stops') loop
  if not exists(select 1 from places where id=stop->>'place_id' and published and lat is not null and lng is not null) then raise exception 'A place is unavailable'; end if;
  insert into itinerary_stops(itinerary_id,place_id,position,duration_minutes) values(tid,stop->>'place_id',pos,(stop->>'minutes')::int);pos:=pos+1;
 end loop;return token;
end; $$;
create or replace function owner_save_product(subject text,version timestamptz,product_id uuid,changes jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare c edit_credentials; old_row jsonb; new_row jsonb; pid uuid; k text;
begin
 select * into c from edit_credentials where subject_type='seller' and subject_id=subject for update;
 if not found or c.updated_at<>version or c.must_change then raise exception 'Edit session expired';end if;
 for k in select jsonb_object_keys(changes) loop if k not in('name','description','price','unit','stock','images','active') then raise exception 'Field is not editable';end if;end loop;
 if length(trim(changes->>'name'))=0 or (changes->>'price')::numeric<=0 or (changes->>'stock')::int<0 then raise exception 'Invalid product';end if;
 if product_id is null then
  insert into products(seller_id,name,description,price,unit,stock,images,active) values(subject::uuid,changes->>'name',changes->>'description',(changes->>'price')::numeric,changes->>'unit',(changes->>'stock')::int,array(select jsonb_array_elements_text(changes->'images')),coalesce((changes->>'active')::boolean,true)) returning id,to_jsonb(products.*) into pid,new_row;
 else
  select to_jsonb(p) into old_row from products p where id=product_id and seller_id=subject::uuid for update;
  if old_row is null then raise exception 'Product not found';end if;
  update products set name=changes->>'name',description=changes->>'description',price=(changes->>'price')::numeric,unit=changes->>'unit',stock=(changes->>'stock')::int,images=array(select jsonb_array_elements_text(changes->'images')),active=coalesce((changes->>'active')::boolean,true),price_updated_at=now() where id=product_id and seller_id=subject::uuid returning id,to_jsonb(products.*) into pid,new_row;
 end if;
 insert into edit_log(subject_type,subject_id,old_values,new_values,edited_via) values('product',pid::text,old_row,new_row,'owner_pin');return pid;
end; $$;
revoke all on function owner_save_product(text,timestamptz,uuid,jsonb) from public,anon,authenticated;
grant execute on function owner_save_product(text,timestamptz,uuid,jsonb) to service_role;
create or replace function admin_revert_edit(log_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare entry edit_log; before_row jsonb;
begin
 if not is_admin() then raise exception 'Admin required';end if;
 select * into entry from edit_log where id=log_id;
 if not found or entry.old_values is null then raise exception 'No previous values available';end if;
 if entry.subject_type='place' then
  select to_jsonb(p) into before_row from places p where id=entry.subject_id for update;
  update places set summary=entry.old_values->>'summary',visitor_notes=entry.old_values->>'visitor_notes',visitor_notes_verified=false,timings=nullif(entry.old_values->'timings','null'::jsonb),ticket=nullif(entry.old_values->'ticket','null'::jsonb),images=array(select jsonb_array_elements_text(entry.old_values->'images')),updated_at=now() where id=entry.subject_id;
 elsif entry.subject_type='seller' then
  select to_jsonb(s) into before_row from sellers s where id::text=entry.subject_id for update;
  update sellers set business_name=entry.old_values->>'business_name',address=entry.old_values->>'address',public_contact=entry.old_values->>'public_contact',updated_at=now() where id::text=entry.subject_id;
 elsif entry.subject_type='product' then
  select to_jsonb(p) into before_row from products p where id::text=entry.subject_id for update;
  update products set name=entry.old_values->>'name',description=entry.old_values->>'description',price=(entry.old_values->>'price')::numeric,unit=entry.old_values->>'unit',active=(entry.old_values->>'active')::boolean,images=array(select jsonb_array_elements_text(entry.old_values->'images')),price_updated_at=now() where id::text=entry.subject_id;
 else raise exception 'Unsupported edit type';end if;
 insert into edit_log(subject_type,subject_id,old_values,new_values,edited_via) values(entry.subject_type,entry.subject_id,before_row,entry.old_values,'admin_revert');
end; $$;
revoke all on function admin_revert_edit(uuid) from public,anon;
grant execute on function admin_revert_edit(uuid) to authenticated;
commit;
