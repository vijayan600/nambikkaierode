import {act,create} from 'react-test-renderer';
import assert from 'node:assert/strict';
import GoogleLogin from '../src/components/GoogleLogin';
import {supabase} from '../src/lib/supabase';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const stored=new Map<string,string>();(globalThis as any).sessionStorage={setItem:(k:string,v:string)=>stored.set(k,v)};(globalThis as any).location={origin:'https://thadam.example'};
let request:any;(supabase.auth as any).signInWithOAuth=async(value:any)=>{request=value;return {error:null};};
for(const owner of [false,true]){let tree:any;await act(async()=>{tree=create(<GoogleLogin owner={owner} next="/s/assigned/manage"/>);});await act(async()=>tree.root.findByType('button').props.onClick());assert.equal(request.provider,'google');assert.equal(request.options.redirectTo,'https://thadam.example/auth/callback');assert.deepEqual(JSON.parse(stored.get('thadam-oauth-intent')!),{owner,next:'/s/assigned/manage'});await act(async()=>tree.unmount());}
let tree:any;await act(async()=>{tree=create(<GoogleLogin next="//outside.example"/>);});await act(async()=>tree.root.findByType('button').props.onClick());assert.equal(JSON.parse(stored.get('thadam-oauth-intent')!).next,'/account');await act(async()=>tree.unmount());
console.log('PASS Google provider, same-origin callback, owner intent and external redirect rejection');
