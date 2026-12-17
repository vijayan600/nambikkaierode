import {act,create,type ReactTestRenderer} from 'react-test-renderer';
import assert from 'node:assert/strict';
import {supabase} from '../src/lib/supabase';
import {useAccountCart} from '../src/hooks/useAccountCart';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const rows=new Map<string,unknown>(), seen:string[]=[];
let fail=false;
(supabase as any).from=(table:string)=>{
 assert.equal(table,'user_carts');
 return {
   select:()=>({eq:(_:string,id:string)=>({maybeSingle:async()=>({data:{items:rows.get(id)},error:fail})})}),
   upsert:async({user_id,items}:any)=>{rows.set(user_id,items);return {error:null};}
 };
};
let cart:ReturnType<typeof useAccountCart>;
function Probe({id}:{id:string|null}) {
 cart=useAccountCart(id,false,!!id);
 seen.push(JSON.stringify(cart.items));
 return null;
}
let tree:ReactTestRenderer;
await act(async()=>{tree=create(<Probe id={null}/>);});
await act(async()=>cart.add('from-guest'));
async function login(id:string|null) {
 seen.length=0;
 await act(async()=>{tree.update(<Probe id={id}/>);});
}
await login('a');
await act(async()=>{cart.add('a-only');cart.add('a-only');});
assert.equal(cart!.items[1].qty,2);
const staleClear=cart!.setItems;
await login('b');
assert(!seen.join('').includes('a-only'));
await act(async()=>cart.add('b-only'));
await act(async()=>staleClear([]));
assert.equal(cart!.items[0].product_id,'b-only');
await login(null);
assert.deepEqual(cart!.items,[]);
fail=true;
await login('a');
assert(cart!.error);
assert.deepEqual(cart!.items,[]);
fail=false;
await act(async()=>cart.retry());
assert.deepEqual(cart!.items,[{product_id:'from-guest',qty:1},{product_id:'a-only',qty:2}]);
await act(async()=>cart.setItems([]));
assert.deepEqual(rows.get('a'),[]);
assert.deepEqual(rows.get('b'),[{product_id:'b-only',qty:1}]);
await act(async()=>tree.unmount());
console.log('PASS guest transfer, account switch, stale checkout, load retry and private clear');
