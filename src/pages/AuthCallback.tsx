import {staffLoginTarget} from '../lib/staffLogin';
import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {supabase} from '../lib/supabase';
import {useAuth} from '../hooks/useAuth';
import {Page,errorText} from '../components/ui';
export default function AuthCallback(){const navigate=useNavigate(),{refreshApproval}=useAuth(),staff=useRef(false),started=useRef(false),[error,setError]=useState('');
 useEffect(()=>{if(started.current)return;started.current=true;void(async()=>{try{
 const fragment=new URLSearchParams(location.hash.slice(1)),params=new URLSearchParams(location.search);if(params.get('error')||fragment.get('error'))throw new Error(params.get('error_description')||fragment.get('error_description')||'Google sign-in cancelled');
 const {data,error}=await supabase.auth.getSession();if(error)throw error;if(!data.session)throw new Error('Google sign-in did not finish. Please try again.');
 let intent:{staff?:boolean;owner?:boolean;next?:string}={};try{intent=JSON.parse(sessionStorage.getItem('thadam-oauth-intent')||'{}');}catch{/* default account */}
 staff.current=!!(intent.staff||intent.owner);
 if(intent.owner){const result=await supabase.rpc('request_shop_owner_access');if(result.error)throw result.error;}
 sessionStorage.removeItem('thadam-oauth-intent');refreshApproval();
 const next=intent.next;
 if(intent.staff || intent.owner || next==='/seller' || next?.startsWith('/admin')){
   navigate(await staffLoginTarget(data.session.user.id,next),{replace:true});
   return;
 }
 navigate(next?.startsWith('/')&&!next.startsWith('//')?next:'/account',{replace:true});
 }catch(e){setError(errorText(e));}})();},[]);
 return <Page title={error?'Sign-in needs attention':'Finishing Google sign-in…'}>{error&&<><p role="alert">{error}</p><Link className="button" to={staff.current?'/login?staff=1':'/login'}>Try sign-in again</Link></>}</Page>;
}
