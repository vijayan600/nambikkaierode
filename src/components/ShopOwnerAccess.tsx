import {useEffect,useState,type ReactNode} from 'react';
import {Link,useParams} from 'react-router-dom';
import {useAuth} from '../hooks/useAuth';
import {supabase} from '../lib/supabase';
import {Page,errorText} from './ui';
export default function ShopOwnerAccess({children}:{children:ReactNode}) {
 const {slug=''}=useParams(),{user,loading,approval}=useAuth(),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[allowed,setAllowed]=useState(false),[checking,setChecking]=useState(true),[checkedKey,setCheckedKey]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;setAllowed(false);setChecking(true);if(!user){setChecking(false);return;}
 supabase.rpc('shop_owner_access',{shop_slug:slug}).then(({data,error})=>{if(live){setCheckedKey(user.id+':'+slug);setAllowed(data===true&&!error);setChecking(false);if(error)setMessage(errorText(error));}});return()=>{live=false;};},[user?.id,slug,approval]);
 if(loading||checking||(user&&checkedKey!==user.id+':'+slug))return <Page title="Checking shop access…">{null}</Page>;
 if(user&&allowed)return <>{children}</>;
 return <Page title="Owner login for this shop"><Link to={'/s/'+slug}>← Back to this shop</Link>{user?<div className="form-card"><p className="notice">{approval==='pending'?'Your owner account is awaiting admin approval.':'This account is not assigned to this shop. Only its assigned owner can open this editor.'}</p><button onClick={()=>void supabase.auth.signOut()}>Use a different owner account</button><Link className="button secondary" to="/seller">My assigned shops</Link></div>:<form className="form-card narrow" onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage('');try{const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;setPassword('');}catch(err){setMessage(errorText(err));}finally{setBusy(false);}}}><label>Assigned shop owner email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy}>Log in to this shop</button><p>New owner? <Link to="/login?owner=1">Register for admin approval</Link></p></form>}{message&&<p role="alert" className="notice error">{message}</p>}</Page>;
}
