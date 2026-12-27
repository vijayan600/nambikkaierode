import CustomerLogin from '../components/CustomerLogin';
import {CustomerAccessContext,type CustomerPurpose} from '../hooks/useCustomerAccess';
import { addStop } from '../lib/schedule';
import { validateDraft } from '../lib/trip';
import { Fragment, useEffect, useState, useRef, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import { AuthContext, type Approval } from '../hooks/useAuth';
import { TripContext, emptyTrip } from '../hooks/useItinerary';
import { useAccountCart } from '../hooks/useAccountCart';
import { CartContext } from '../hooks/useCart';
import { supabase } from '../lib/supabase';
import { type Role, type Trip, type Place } from '../types';
import '../lib/i18n';
const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 60000, refetchOnWindowFocus: false } } });
for (const table of ['sellers','seller_details','products','approved-shop-owners']) {
  client.setQueryDefaults([table], { staleTime: 0, refetchOnWindowFocus: true });
}
export default function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null), [role, setRole] = useState<Role>('customer'), [loading, setLoading] = useState(true);
  const [approval, setApproval] = useState<Approval>('unavailable'), [profileLoading, setProfileLoading] = useState(true), [refresh, setRefresh] = useState(0);
  const [trip, setTrip] = useState<Trip>(emptyTrip), [kind,setKind]=useState<'customer'|'owner'>('owner');
  const [purpose,setPurpose]=useState<CustomerPurpose|null>(null),[pendingPlace,setPendingPlace]=useState<Place|null>(()=>{try{const value=JSON.parse(sessionStorage.getItem('thadam-pending-place')||'null');return value&&typeof value.id==='string'&&typeof value.name==='string'?value:null;}catch{return null;}});
  const [draftUser,setDraftUser]=useState<string|null>(null),[draftMessage,setDraftMessage]=useState(''),[draftReload,setDraftReload]=useState(0);
  const saveQueue=useRef<Promise<unknown>>(Promise.resolve());
  const cart = useAccountCart(user?.id ?? null, loading, !!user && approval === 'approved');
  const [notice, setNotice] = useState('');
  const authIdentity=useRef<string|null|undefined>(undefined);
  useEffect(() => { let live = true; const { data } = supabase.auth.onAuthStateChange((_event, session) => { if (live) { const id=session?.user.id||null;if(authIdentity.current===id)return;const initial=authIdentity.current===undefined;authIdentity.current=id;setKind('customer');setRole('customer');setProfileLoading(!!id);setApproval('unavailable'); setUser(session?.user ? { ...session.user } : null); setLoading(false); if(!initial)client.clear(); } }); return () => { live = false; data.subscription.unsubscribe(); }; }, []);
  useEffect(() => {
    let live = true;
    setRole('customer'); setApproval('unavailable'); setProfileLoading(true);
    if (!user) { setProfileLoading(false); return; }
    async function check() {
      const [profile, review] = await Promise.all([
        supabase.from('profiles').select('role,account_kind').eq('id', user!.id).single(),
        supabase.from('account_approvals').select('status').eq('user_id', user!.id).single()
      ]);
      if (live) {
        setRole(profile.data?.role || 'customer'); setKind(profile.data?.account_kind || 'owner');
        setApproval(review.error ? 'unavailable' : review.data?.status || 'unavailable');
        setProfileLoading(false);
      }
    }
    void check();
    const timer = setInterval(() => void check(), 15000);
    return () => { live = false; clearInterval(timer); };
  }, [user, refresh]);
  useEffect(() => {
    let live=true; setDraftUser(null); setTrip(emptyTrip()); setDraftMessage('');
    if(!user || approval!=='approved')return;
    setDraftMessage('Loading your saved plan…');
    supabase.from('trip_drafts').select('draft').eq('user_id',user.id).maybeSingle().then(({data,error})=>{
      if(!live)return;
      if(error){setDraftMessage('Could not load your saved plan. Retry before editing.');return;}
      setTrip(validateDraft(data?.draft));setDraftUser(user.id);setDraftMessage('Your plan is synced to your account.');
    });
    return()=>{live=false;};
  },[user?.id,approval,draftReload]);
  useEffect(()=>{
    if(!user||draftUser!==user.id||approval!=='approved')return;
    let live=true;
    const timer=setTimeout(()=>{
      setDraftMessage('Saving your plan…');
      saveQueue.current=saveQueue.current.catch(()=>{}).then(async()=>{
        if(!live)return;
        const {error}=await supabase.from('trip_drafts').upsert({user_id:user.id,draft:trip,updated_at:new Date().toISOString()});
        if(live)setDraftMessage(error?'Could not save your plan. Check your connection and retry.':'Plan saved to your account.');
      });
    },700);
    return()=>{live=false;clearTimeout(timer);};
  },[trip,draftUser,user?.id,approval]);
  useEffect(()=>{
    if(pendingPlace&&user&&approval==='approved'&&draftUser===user.id&&!purpose){
      setTrip(current=>addStop(current,pendingPlace));setNotice(pendingPlace.name+' added to your plan');setPendingPlace(null);try{sessionStorage.removeItem('thadam-pending-place');}catch{}
    }
  },[pendingPlace,user?.id,approval,draftUser,purpose]);

  useEffect(() => { const timer = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(timer); }, [notice]);
  return <QueryClientProvider client={client}><AuthContext.Provider value={{ user, role, kind, loading: loading || profileLoading, approval, refreshApproval: () => setRefresh(x => x + 1) }}><CustomerAccessContext.Provider value={{open:setPurpose}}><TripContext.Provider value={{ ready:!!user&&draftUser===user.id&&approval==="approved",trip, setTrip: value => {if(user&&approval==='approved'&&draftUser===user.id)setTrip(value);}, notice, add: place => {
    if(!user){try{sessionStorage.setItem('thadam-pending-place',JSON.stringify(place));}catch{}setPendingPlace(place);setPurpose('plan');return;}
    if(approval!=='approved'){setNotice('Your owner account is awaiting admin approval.');return;}
    if(draftUser!==user.id){setPendingPlace(place);setNotice('Loading your saved plan.');return;}
    setTrip(current => addStop(current, place)); setNotice(place.name + ' added to your plan');
  } }}><CartContext.Provider value={cart}><BrowserRouter><Fragment key={user?.id||'guest'}>{!loading&&children}</Fragment>{user&&draftMessage&&<div className="plan-sync-status" role="status">{draftMessage}{draftMessage.startsWith('Could not')&&<button onClick={()=>{if(draftUser===user.id)setTrip(t=>({...t}));else setDraftReload(x=>x+1);}}>Retry</button>}</div>}{purpose&&<CustomerLogin purpose={purpose} onClose={()=>{setPurpose(null);setPendingPlace(null);try{sessionStorage.removeItem('thadam-pending-place');}catch{}}} onSuccess={()=>setPurpose(null)}/>}</BrowserRouter></CartContext.Provider></TripContext.Provider></CustomerAccessContext.Provider></AuthContext.Provider></QueryClientProvider>;
}