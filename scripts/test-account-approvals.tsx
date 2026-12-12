import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import {MemoryRouter} from 'react-router-dom';
import assert from 'node:assert/strict';
import type {User} from '@supabase/supabase-js';
import {AuthContext, type Approval} from '../src/hooks/useAuth';
import Guard from '../src/components/Guard';
import '../src/lib/i18n';
(globalThis as unknown as {IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
for (const approval of ['pending','rejected','unavailable','approved'] as Approval[]) {
 let renderer: ReactTestRenderer;
 await act(async () => { renderer=create(<MemoryRouter><AuthContext.Provider value={{user:{id:'owner'} as User,role:'customer',loading:false,approval,refreshApproval:()=>{}}}><Guard><div>PRIVATE SHOP EDITOR</div></Guard></AuthContext.Provider></MemoryRouter>); });
 assert.equal(JSON.stringify(renderer!.toJSON()).includes('PRIVATE SHOP EDITOR'),approval==='approved');
 await act(async () => renderer!.unmount());
}
console.log('PASS approval guard blocks pending, rejected and unavailable accounts; approved accounts enter.');
