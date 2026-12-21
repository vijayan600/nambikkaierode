import {useState} from 'react';
import {supabase} from '../lib/supabase';
import {errorText} from './ui';
export default function GoogleLogin({owner=false,staff=false,next='/account'}:{staff?:boolean;owner?:boolean;next?:string}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <div className="google-login"><button type="button" className="secondary" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{
 sessionStorage.setItem('thadam-oauth-intent',JSON.stringify({owner,staff,next:next.startsWith('/')&&!next.startsWith('//')?next:'/account'}));
 const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/auth/callback'}});if(error)throw error;
 }catch(e){setError(errorText(e));setBusy(false);}}}><span aria-hidden="true">G</span> {busy?'Connecting…':'Continue with Google'}</button>{error&&<p role="alert">{error}</p>}</div>;
}
