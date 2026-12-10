begin;
create or replace function prepare_order(uid uuid,cart jsonb,address jsonb,shipping numeric,handling numeric) returns jsonb language plpgsql security definer set search_path=public as $$
declare oid uuid; hub uuid; line jsonb; p products; subtotal numeric:=0; qty integer;
begin
 if uid is null or jsonb_typeof(cart)<>'array' or jsonb_array_length(cart) not between 1 and 30 then raise exception 'Invalid cart'; end if;
 if shipping<0 or handling<0 then raise exception 'Invalid fees'; end if;
 if (select count(distinct value->>'product_id') from jsonb_array_elements(cart))<>jsonb_array_length(cart) then raise exception 'Duplicate cart items'; end if;
 select id into hub from hubs where district_id='erode' order by id limit 1;
 if hub is null then raise exception 'Erode hub not configured'; end if;
 insert into orders(user_id,hub_id,status,shipping_address,shipping_fee,handling_fee) values(uid,hub,'created',address,shipping,handling) returning id into oid;
 for line in select value from jsonb_array_elements(cart) order by value->>'product_id' loop
  qty:=(line->>'qty')::integer;
  if qty not between 1 and 99 then raise exception 'Invalid quantity'; end if;
  select * into p from products where id=(line->>'product_id')::uuid for update;
  if not found or not p.active or p.price is null or p.price<=0 or p.stock<qty or not exists(select 1 from sellers where id=p.seller_id and status='verified') then raise exception 'Product unavailable or insufficient stock'; end if;
  subtotal:=subtotal+p.price*qty;update products set stock=stock-qty where id=p.id;
  insert into order_items(order_id,product_id,seller_id,qty,unit_price) values(oid,p.id,p.seller_id,qty,p.price);
 end loop;
 update orders set product_subtotal=subtotal,total=subtotal+shipping+handling where id=oid;
 return jsonb_build_object('id',oid,'subtotal',subtotal,'shipping',shipping,'handling',handling,'amount',round((subtotal+shipping+handling)*100));
end; $$;
revoke all on function prepare_order(uuid,jsonb,jsonb,numeric,numeric) from public,anon,authenticated;
grant execute on function prepare_order(uuid,jsonb,jsonb,numeric,numeric) to service_role;
-- A provider order that was issued remains reserved until manually reconciled.
create or replace function release_unissued_order(oid uuid) returns void language plpgsql security definer set search_path=public as $$
declare o orders; line order_items;
begin
 select * into o from orders where id=oid for update;
 if not found or o.status<>'created' or o.razorpay_order_id is not null then raise exception 'Order cannot be released'; end if;
 for line in select * from order_items where order_id=oid loop update products set stock=stock+line.qty where id=line.product_id; end loop;
 update orders set status='cancelled' where id=oid;
end; $$;
revoke all on function release_unissued_order(uuid) from public,anon,authenticated;
grant execute on function release_unissued_order(uuid) to service_role;
create or replace function capture_payment(provider_order text,payment text,amount_paise bigint) returns boolean language plpgsql security definer set search_path=public as $$
declare o orders;
begin
 select * into o from orders where razorpay_order_id=provider_order for update;
 if not found then raise exception 'Order not found; retry webhook'; end if;
 if round(o.total*100)<>amount_paise then raise exception 'Payment amount mismatch'; end if;
 if o.razorpay_payment_id is not null then if o.razorpay_payment_id<>payment then raise exception 'Payment already recorded'; end if;return true;end if;
 if o.status<>'created' then raise exception 'Order is not payable'; end if;
 update orders set status='paid',razorpay_payment_id=payment where id=o.id;return true;
end; $$;
revoke all on function capture_payment(text,text,bigint) from public,anon,authenticated;
grant execute on function capture_payment(text,text,bigint) to service_role;
create or replace function can_fulfil(oid uuid) returns boolean language sql stable security definer set search_path=public as $$
 select is_admin() or exists(select 1 from orders o join hub_members hm on hm.hub_id=o.hub_id join profiles p on p.id=hm.profile_id where o.id=oid and p.id=auth.uid() and p.role='hub_staff')
$$;
revoke all on function can_fulfil(uuid) from public,anon;
grant execute on function can_fulfil(uuid) to authenticated;
create or replace function record_purchase(item_id uuid,paid_price numeric,checked boolean,note text,photo text) returns void language plpgsql security definer set search_path=public as $$
declare item order_items; o orders;
begin
 select * into item from order_items where id=item_id;
 if not found or not can_fulfil(item.order_id) then raise exception 'Hub access required'; end if;
 select * into o from orders where id=item.order_id for update;
 if o.status not in ('paid','buying') or paid_price<=0 or not checked or length(trim(note))=0 then raise exception 'Purchase needs positive price and completed QC'; end if;
 if exists(select 1 from seller_payouts where order_item_id=item_id and status='paid') then raise exception 'Already settled'; end if;
 update order_items set bought_price=paid_price,qc_checked=checked,qc_note=left(note,3000),qc_photo=photo where id=item_id;
 insert into seller_payouts(order_item_id,seller_id,amount) values(item_id,item.seller_id,paid_price) on conflict(order_item_id) do update set amount=excluded.amount;
 update orders set status='buying' where id=o.id;
end; $$;
create or replace function advance_order(oid uuid,next_status order_status,courier text,tracking text) returns void language plpgsql security definer set search_path=public as $$
declare o orders;
begin
 if not can_fulfil(oid) then raise exception 'Hub access required'; end if;
 select * into o from orders where id=oid for update;
 if not ((o.status='paid' and next_status='buying') or (o.status='buying' and next_status='packed') or (o.status='packed' and next_status='shipped') or (o.status='shipped' and next_status='delivered')) then raise exception 'Invalid status transition'; end if;
 if next_status='packed' and exists(select 1 from order_items where order_id=oid and (not qc_checked or bought_price is null)) then raise exception 'Complete purchases and quality checks first'; end if;
 if next_status='shipped' and (coalesce(trim(courier),'')='' or coalesce(trim(tracking),'')='') then raise exception 'Courier and tracking required'; end if;
 update orders set status=next_status,courier_name=case when next_status='shipped' then courier else courier_name end,tracking_no=case when next_status='shipped' then tracking else tracking_no end,shipped_at=case when next_status='shipped' then now() else shipped_at end,delivered_at=case when next_status='delivered' then now() else delivered_at end where id=oid;
end; $$;
create or replace function settle_payout(pid uuid) returns void language plpgsql security definer set search_path=public as $$
declare oid uuid;
begin
 select oi.order_id into oid from seller_payouts sp join order_items oi on oi.id=sp.order_item_id where sp.id=pid;
 if not can_fulfil(oid) then raise exception 'Hub access required'; end if;
 update seller_payouts set status='paid',paid_at=coalesce(paid_at,now()) where id=pid;
end; $$;
revoke all on function record_purchase(uuid,numeric,boolean,text,text),advance_order(uuid,order_status,text,text),settle_payout(uuid) from public,anon;
grant execute on function record_purchase(uuid,numeric,boolean,text,text),advance_order(uuid,order_status,text,text),settle_payout(uuid) to authenticated;
commit;
