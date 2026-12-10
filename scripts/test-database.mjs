import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFile,readdir,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite({extensions:{pgcrypto}});
await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create role authenticator noinherit;grant anon,authenticated,service_role to authenticator;
create schema auth;create schema extensions;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create function auth.role() returns text language sql stable as $$select nullif(current_setting('request.jwt.claim.role',true),'')$$;
grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;`);
for(const file of (await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')).sort()){try{await db.exec(await readFile('supabase/migrations/'+file,'utf8'));console.log('Applied',file);}catch(e){console.error('Migration failed:',file,e.message);process.exit(1);}}
if(process.argv.includes('--export-seed')){
 const seed={};for(const table of ['districts','hubs','gi_records','places','catalog_items','sellers','place_products']){seed[table]=(await db.query('select * from '+table)).rows;}
 await writeFile('scripts/data/erode-data.json',JSON.stringify(seed,null,2));console.log('Exported source records from supplied SQL, before test fixtures.');
}
const ids={customer:'00000000-0000-4000-8000-000000000001',other:'00000000-0000-4000-8000-000000000002',seller:'00000000-0000-4000-8000-000000000003',admin:'00000000-0000-4000-8000-000000000004',hub:'00000000-0000-4000-8000-000000000005'};
for(const id of Object.values(ids))await db.query('insert into auth.users(id) values($1)',[id]);
await db.query("update profiles set role='seller' where id=$1",[ids.seller]);await db.query("update profiles set role='admin' where id=$1",[ids.admin]);await db.query("update profiles set role='hub_staff' where id=$1",[ids.hub]);
await db.exec("insert into places(id,name,category,lat,lng,published) values('test-place','TEST ONLY','Test',11,77,true)");
const sid=(await db.query("insert into sellers(slug,owner_id,business_name,status) values('test-seller',$1,'TEST ONLY','verified') returning id",[ids.seller])).rows[0].id;
const pid=(await db.query("insert into products(seller_id,name,price,stock) values($1,'TEST ONLY',100,5) returning id",[sid])).rows[0].id;
const hub=(await db.query("select id from hubs where district_id='erode' limit 1")).rows[0].id;
await db.query('insert into hub_members(hub_id,profile_id) values($1,$2)',[hub,ids.hub]);
async function as(role,id=''){await db.exec('reset role; reset session authorization; set session authorization authenticator; set role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[id,role]);}
let passed=0;async function check(name,fn){await fn();passed++;console.log('PASS',name);}
async function denied(sql,args=[]){let failed=false;try{await db.query(sql,args);}catch{failed=true;}assert.equal(failed,true,'Expected database rejection');}
await as('anon');
await check('Anonymous visitors see published places only',async()=>{const rows=(await db.query('select id from places')).rows;assert.equal(rows.length,1);assert.equal(rows[0].id,'test-place');});
await check('Seeded registry sellers stay pending and publicly identifiable',async()=>{assert.equal((await db.query("select count(*)::int as n from sellers where status='pending'")).rows[0].n,34);});
await check('Credentials and customer data are inaccessible anonymously',async()=>{await denied('select * from edit_credentials');await denied('select * from orders');});
await check('Anonymous reports can be submitted but not read',async()=>{await db.query("insert into reports(message) values('test report')");await denied('select * from reports');});
await as('authenticated',ids.customer);
await check('Customer cannot promote own role',()=>denied("update profiles set role='admin' where id=$1",[ids.customer]));
await check('Customer cannot execute service-only payment or PIN functions',async()=>{await denied("select capture_payment('x','y',1)");await denied("select check_edit_pin('place','test-place','123456',null)");});
const saved=(await db.query('select save_trip($1) as token',[{stops:[{place_id:'test-place',minutes:45}],date:'2026-12-10',departure:'09:00',arriveBy:'',startId:'',finalId:''}])).rows[0].token;
await check('Save trip is atomic and includes visit duration',async()=>{assert.equal(saved.length,48);assert.equal((await db.query('select duration_minutes from itinerary_stops')).rows[0].duration_minutes,45);});
await as('authenticated',ids.other);
await check('Other customers cannot read private itineraries',async()=>{assert.equal((await db.query('select * from itineraries')).rows.length,0);assert.equal((await db.query('select * from itinerary_stops')).rows.length,0);});
await as('anon');
await check('Share token returns only public trip details',async()=>{const trip=(await db.query('select get_shared_trip($1) as trip',[saved])).rows[0].trip;assert.equal(trip.stops.length,1);assert.equal(trip.user_id,undefined);assert.equal((await db.query("select get_shared_trip('wrong') as trip")).rows[0].trip,null);});
await as('authenticated',ids.seller);
await check('Seller cannot forge verification or GI credentials',async()=>{await denied("update sellers set status='verified' where id=$1",[sid]);await denied("update sellers set gi_authorized_user_no='fake' where id=$1",[sid]);await denied("update products set gi_record_id=1 where id=$1",[pid]);});
await as('authenticated',ids.admin);
await db.query("select admin_set_pin('place','test-place','123456')");
await as('service_role');
await check('Wrong PIN locks after five attempts',async()=>{for(let i=0;i<5;i++)await db.query("select check_edit_pin('place','test-place','000000',null)");const c=(await db.query("select failed_attempts,locked_until from edit_credentials where subject_id='test-place'")).rows[0];assert.equal(c.failed_attempts,5);assert.ok(c.locked_until);const r=(await db.query("select check_edit_pin('place','test-place','123456',null) as result")).rows[0].result;assert.match(r.error,/Locked/);});
await as('authenticated',ids.admin);await db.query("select admin_set_pin('place','test-place','123456')");
await as('service_role');
await check('First PIN use requires a different PIN',async()=>{const r=(await db.query("select check_edit_pin('place','test-place','123456',null) as result")).rows[0].result;assert.ok(r.error);});
const verified=(await db.query("select check_edit_pin('place','test-place','123456','654321') as result")).rows[0].result;
await check('Owner edit whitelist and atomic audit log',async()=>{await denied("select update_owner_page('place','test-place',$1,$2)",[verified.version,{published:true}]);await db.query("select update_owner_page('place','test-place',$1,$2)",[verified.version,{summary:'Updated in test',visitor_notes:'Review me'}]);const r=(await db.query("select summary,visitor_notes_verified from places where id='test-place'")).rows[0];assert.equal(r.summary,'Updated in test');assert.equal(r.visitor_notes_verified,false);assert.equal((await db.query('select * from edit_log')).rows.length,1);});
const order=(await db.query('select prepare_order($1,$2,$3,10,5) as result',[ids.customer,[{product_id:pid,qty:2}],{name:'Test'}])).rows[0].result;
await check('Server prices and stock reservations are authoritative',async()=>{assert.equal(order.amount,21500);assert.equal((await db.query('select stock from products where id=$1',[pid])).rows[0].stock,3);await denied('select prepare_order($1,$2,$3,10,5)',[ids.customer,[{product_id:pid,qty:99}],{}]);});
await db.query("update orders set razorpay_order_id='order_test' where id=$1",[order.id]);
await check('Payment mismatches fail; repeated valid capture is idempotent',async()=>{await denied("select capture_payment('order_test','pay_test',1)");await db.query("select capture_payment('order_test','pay_test',21500)");await db.query("select capture_payment('order_test','pay_test',21500)");assert.equal((await db.query('select status from orders where id=$1',[order.id])).rows[0].status,'paid');});
await as('authenticated',ids.other);
await check('Other customers cannot see or fulfil the order',async()=>{assert.equal((await db.query('select * from orders')).rows.length,0);await denied("select advance_order($1,'buying',null,null)",[order.id]);});
await as('authenticated',ids.hub);
await check('Hub cannot mutate payment fields or skip QC',async()=>{await denied("update orders set total=1 where id=$1",[order.id]);await db.query("select advance_order($1,'buying',null,null)",[order.id]);await denied("select advance_order($1,'packed',null,null)",[order.id]);});
const item=(await db.query('select id from order_items where order_id=$1',[order.id])).rows[0].id;
await check('Hub purchase, QC, shipping and settlement complete in order',async()=>{await db.query("select record_purchase($1,180,true,'Checked',null)",[item]);await db.query("select advance_order($1,'packed',null,null)",[order.id]);await denied("select advance_order($1,'shipped',null,null)",[order.id]);await db.query("select advance_order($1,'shipped','Test courier','TEST123')",[order.id]);await db.query("select advance_order($1,'delivered',null,null)",[order.id]);const payout=(await db.query('select id from seller_payouts where order_item_id=$1',[item])).rows[0].id;await db.query('select settle_payout($1)',[payout]);assert.equal((await db.query('select status from seller_payouts where id=$1',[payout])).rows[0].status,'paid');});
console.log(passed+' database integration checks passed. No live database was modified.');await db.close();
