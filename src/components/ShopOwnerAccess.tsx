
import {useEffect,useState,type ReactNode} from 'react';
import {Link,useParams} from 'react-router-dom';
import {useAuth} from '../hooks/useAuth';
import {supabase} from '../lib/supabase';
import {Page,errorText} from './ui';
export default function ShopOwnerAccess({children}:{children:ReactNode}) {
 const {slug=''}=useParams(),{user,loading,approval}=useAuth(),[allowed,setAllowed]=useState(false),[checking,setChecking]=useState(true),[checkedKey,setCheckedKey]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{let live=true;setMessage("");setAllowed(false);setChecking(true);if(!user){setChecking(false);return;}
 supabase.rpc('shop_owner_access',{shop_slug:slug}).then(({data,error})=>{if(live){setCheckedKey(user.id+':'+slug);setAllowed(data===true&&!error);setChecking(false);if(error)setMessage(errorText(error));}});return()=>{live=false;};},[user?.id,slug,approval]);
 if(loading||checking||(user&&checkedKey!==user.id+':'+slug))return <Page title="Checking shop access…">{null}</Page>;
 if(user&&approval==='approved'&&allowed)return <>{children}</>;
 return <Page title="Shop access restricted"><p className="notice">{message || (!user?'Use the navigation bar to sign in.':approval==='pending'?'Your shop account is awaiting approval.':'This account is not assigned to this shop.')}</p><Link to="/plan">Back to places</Link></Page>;
}
