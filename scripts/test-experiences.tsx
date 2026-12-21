import {act,create,type ReactTestRenderer} from 'react-test-renderer';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import assert from 'node:assert/strict';
import '../src/lib/i18n';
import PlacePage from '../src/pages/PlacePage';
import ShopPage from '../src/pages/ShopPage';
import ShopManage from '../src/pages/ShopManage';
import {TripContext,emptyTrip} from '../src/hooks/useItinerary';
import {AuthContext} from '../src/hooks/useAuth';
import type {User} from '@supabase/supabase-js';
import {mapPlaces} from '../src/lib/erode-map';
(globalThis as unknown as {IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
const client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:Infinity,gcTime:Infinity}}});
const seller={id:'shop1',slug:'shop-one',business_name:'Test shop',place_id:'bannari-amman-temple',status:'verified',owner_id:'owner1',updated_at:'2026-01-01'};
client.setQueryData(['sellers',{},'id,slug,owner_id,business_name,seller_type,address,place_id,lat,lng,gi_record_id,gi_authorized_user_no,status,public_contact,updated_at,is_demo'],[seller]);
client.setQueryData(['seller_details',{},'*'],[]);
const places=mapPlaces([]);
let added='';
for(const p of places){client.setQueryData(['sellers',{place_id:p.id,status:'verified',is_demo:false},'id,slug,place_id,status,business_name,seller_type,is_demo,address,public_contact,seller_details(*)'],[{...seller,id:'hidden',is_demo:true,business_name:'Hidden sample'}, {...seller,seller_details:{description:'Saved shop description',hours:'Morning'}}]);client.setQueryData(['places',{id:p.id,published:true},'*'],[{...p,published:true}]);client.setQueryData(['place_guides',{place_id:p.id,published:true},'*'],[{place_id:p.id,tagline:'Test tagline',intro:'Database introduction',slides:[{title:'First spot',url:'https://example.invalid/one.jpg'},{title:'Second spot',url:'https://example.invalid/two.jpg'}],sections:[{title:'What to do',body:'Database activities'}],guidelines:['Database guideline'],source_url:'',published:true}]);client.setQueryData(['visitor_reviews',{place_id:p.id,status:'published'},'*'],[]);}
let renderer:ReactTestRenderer;
async function render(path:string,owner=false){await act(async()=>{renderer=create(<QueryClientProvider client={client}><AuthContext.Provider value={{user:owner?{id:'stranger'} as User:null,role:'customer',loading:false,approval:"approved",refreshApproval:()=>{}}}><TripContext.Provider value={{trip:emptyTrip(),setTrip:()=>{},notice:'',add:p=>{added=p.id;}}}><MemoryRouter initialEntries={[path]}><Routes><Route path="/p/:slug" element={<PlacePage/>}/><Route path="/s/:slug" element={<ShopPage/>}/><Route path="/s/:slug/manage" element={<ShopManage/>}/></Routes></MemoryRouter></TripContext.Provider></AuthContext.Provider></QueryClientProvider>);});}
for(const p of places){await render('/p/'+p.id);assert.ok(!JSON.stringify(renderer!.toJSON()).includes('Hidden sample'));assert.equal(JSON.stringify(renderer!.toJSON()).includes('Saved shop description'),p.id===seller.place_id);assert.ok(!JSON.stringify(renderer!.toJSON()).includes('Owner login'));assert.ok(JSON.stringify(renderer!.toJSON()).includes('Database introduction'));assert.equal(renderer!.root.findAllByType('h1')[0].children[0],p.name);await act(async()=>{renderer!.root.findByProps({'aria-label':'Next photo'}).props.onClick();});assert.ok(JSON.stringify(renderer!.toJSON()).includes('Second spot'));const button=renderer!.root.findAllByType('button').find(b=>b.children.includes('Add to plan'))!;assert.equal(button.props.disabled,false);await act(async()=>button.props.onClick());assert.equal(added,p.id);assert.ok(JSON.stringify(renderer!.toJSON()).includes('Be the first to share your visit'));await act(async()=>renderer!.unmount());}
client.setQueryData(['sellers',{slug:'shop-one',is_demo:false},'*'],[seller]);client.setQueryData(['seller_details',{seller_id:'shop1'},'*'],[{seller_id:'shop1',description:'Owner description',images:[],hours:'Test hours'}]);client.setQueryData(['products',{active:true},'*'],[]);client.setQueryData(['visitor_reviews',{seller_id:'shop1',status:'published'},'*'],[]);
client.setQueryData(['sellers',{slug:'shop-one',status:'verified',is_demo:false},'*'],[seller]);await render('/s/shop-one');assert.ok(!renderer!.root.findAllByType('a').some(a=>a.props.href==='/s/shop-one/manage'&&a.children.includes('Owner login')));assert.ok(JSON.stringify(renderer!.toJSON()).includes('Owner description'));await act(async()=>renderer!.unmount());
await render('/s/shop-one/manage',true);assert.equal(renderer!.root.findAllByType('form').length,0);assert.ok(JSON.stringify(renderer!.toJSON()).includes('not assigned'));await act(async()=>renderer!.unmount());
client.clear();console.log('PASS eight detail routes, carousel controls, database stories, coordinate-free add-to-plan, empty reviews, assigned place only, no owner login links and wrong-owner editor denial.');

