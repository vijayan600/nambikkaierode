begin;
create or replace function admin_set_pin(kind text,subject text,new_pin text) returns void language plpgsql security definer set search_path=public,extensions as $$
begin
 if not is_admin() then raise exception 'Admin required'; end if;
 if kind not in ('place','seller') or new_pin !~ '^[0-9]{6,12}$' then raise exception 'Use a 6-12 digit PIN'; end if;
 if (kind='place' and not exists(select 1 from places where id=subject)) or (kind='seller' and not exists(select 1 from sellers where id::text=subject)) then raise exception 'Page not found'; end if;
 insert into edit_credentials(subject_type,subject_id,pin_hash,must_change) values(kind,subject,crypt(new_pin,gen_salt('bf',12)),true) on conflict(subject_type,subject_id) do update set pin_hash=excluded.pin_hash,must_change=true,failed_attempts=0,locked_until=null,updated_at=now();
end; $$;
revoke all on function admin_set_pin(text,text,text) from public,anon;
grant execute on function admin_set_pin(text,text,text) to authenticated;
create or replace function check_edit_pin(kind text,subject text,pin text,new_pin text default null) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare c edit_credentials; attempts integer;
begin
 select * into c from edit_credentials where subject_type=kind and subject_id=subject for update;
 if not found then return jsonb_build_object('error','Invalid PIN or page'); end if;
 if c.locked_until>now() then return jsonb_build_object('error','Locked. Try again after 15 minutes.'); end if;
 if c.locked_until is not null and c.locked_until<=now() then c.failed_attempts:=0; end if;
 if crypt(pin,c.pin_hash)<>c.pin_hash then
  attempts:=c.failed_attempts+1;update edit_credentials set failed_attempts=attempts,locked_until=case when attempts>=5 then now()+interval '15 minutes' else null end where subject_type=kind and subject_id=subject;
  return jsonb_build_object('error','Invalid PIN or page');
 end if;
 if c.must_change and (new_pin is null or new_pin !~ '^[0-9]{6,12}$' or new_pin=pin) then return jsonb_build_object('error','Enter a different 6-12 digit PIN for first use'); end if;
 if new_pin is not null and (new_pin !~ '^[0-9]{6,12}$' or new_pin=pin) then return jsonb_build_object('error','Use a different 6-12 digit PIN'); end if;
 update edit_credentials set failed_attempts=0,locked_until=null,pin_hash=case when new_pin is not null then crypt(new_pin,gen_salt('bf',12)) else pin_hash end,must_change=false,updated_at=case when new_pin is not null then now() else updated_at end where subject_type=kind and subject_id=subject returning * into c;
 return jsonb_build_object('version',c.updated_at);
end; $$;
revoke all on function check_edit_pin(text,text,text,text) from public,anon,authenticated;
grant execute on function check_edit_pin(text,text,text,text) to service_role;
create or replace function update_owner_page(kind text,subject text,version timestamptz,changes jsonb) returns void language plpgsql security definer set search_path=public as $$
declare old_row jsonb; new_row jsonb; c edit_credentials; k text;
begin
 select * into c from edit_credentials where subject_type=kind and subject_id=subject for update;
 if not found or c.updated_at<>version or c.must_change then raise exception 'Edit session expired'; end if;
 if jsonb_typeof(changes)<>'object' or length(changes::text)>30000 then raise exception 'Invalid changes'; end if;
 for k in select jsonb_object_keys(changes) loop
  if (kind='place' and k not in ('summary','visitor_notes','timings','ticket','images')) or (kind='seller' and k not in ('business_name','address','public_contact')) then raise exception 'Field is not editable'; end if;
 end loop;
 if kind='place' then
  select to_jsonb(p) into old_row from places p where id=subject for update;
  if changes?'images' and (jsonb_typeof(changes->'images')<>'array' or jsonb_array_length(changes->'images')>12) then raise exception 'Invalid images'; end if;
  update places set summary=case when changes?'summary' then changes->>'summary' else summary end,visitor_notes=case when changes?'visitor_notes' then changes->>'visitor_notes' else visitor_notes end,visitor_notes_verified=case when changes?'visitor_notes' then false else visitor_notes_verified end,timings=case when changes?'timings' then nullif(changes->'timings','null'::jsonb) else timings end,ticket=case when changes?'ticket' then nullif(changes->'ticket','null'::jsonb) else ticket end,images=case when changes?'images' then array(select jsonb_array_elements_text(changes->'images')) else images end,owner_updated_at=now(),updated_at=now() where id=subject returning to_jsonb(places.*) into new_row;
 elsif kind='seller' then
  select to_jsonb(s) into old_row from sellers s where id::text=subject for update;
  if changes?'business_name' and length(trim(changes->>'business_name'))=0 then raise exception 'Business name required'; end if;
  update sellers set business_name=case when changes?'business_name' then changes->>'business_name' else business_name end,address=case when changes?'address' then changes->>'address' else address end,public_contact=case when changes?'public_contact' then changes->>'public_contact' else public_contact end,owner_updated_at=now(),updated_at=now() where id::text=subject returning to_jsonb(sellers.*) into new_row;
 else raise exception 'Invalid subject'; end if;
 if old_row is null then raise exception 'Page not found'; end if;
 insert into edit_log(subject_type,subject_id,old_values,new_values,edited_via) values(kind,subject,old_row,new_row,'owner_pin');
end; $$;
revoke all on function update_owner_page(text,text,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function update_owner_page(text,text,timestamptz,jsonb) to service_role;
commit;
