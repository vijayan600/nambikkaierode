import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
const source=JSON.parse(await readFile(new URL('./data/erode-data.json',import.meta.url),'utf8')) as Record<string,Record<string,unknown>[]>;
const tables=['districts','hubs','gi_records','places','catalog_items','sellers','place_products'];
for(const table of tables)console.log(table+': '+(source[table]?.length||0)+' records');
if(!process.argv.includes('--apply')){console.log('Dry run only. Existing project is already seeded. For a fresh project, set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in this terminal and run npm run seed -- --apply.');process.exit(0);}
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error('Set server-only SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Never use VITE_ for the service role key.');
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
for(const table of tables){const conflict=table==='hubs'?'name':table==='sellers'?'slug':table==='gi_records'?'application_no':table==='place_products'?'place_id,product_name':'id';
const rows=(source[table]||[]).map(row=>{const clean={...row};for(const k of ['created_at','updated_at','owner_updated_at','visitor_notes_verified'])delete clean[k];if(table==='hubs'||table==='sellers'||table==='gi_records')delete clean.id;return clean;});
if(table==='sellers'||table==='catalog_items'){const {data,error}=await db.from('gi_records').select('id,application_no');if(error)throw error;for(const row of rows){if(row.gi_record_id){const record=source.gi_records.find(r=>r.id===row.gi_record_id);row.gi_record_id=data.find(r=>r.application_no===record?.application_no)?.id??null;}}}
if(!rows.length)continue;const {error}=await db.from(table).upsert(rows,{onConflict:conflict,ignoreDuplicates:true});if(error)throw error;console.log('Seeded '+table+' (existing records preserved)');}
