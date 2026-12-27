import GoogleLogin from './GoogleLogin';
import {useEffect,useRef,useState} from 'react';
import {supabase} from '../lib/supabase';
import {customerEmail,emptyAddress} from '../lib/customer-auth';
import type {CustomerPurpose} from '../hooks/useCustomerAccess';
import {errorText} from './ui';
export default function CustomerLogin({purpose,onClose,onSuccess}:{purpose:CustomerPurpose;onClose:()=>void;onSuccess:()=>void}) {
 const dialog=useRef<HTMLDialogElement>(null),[signup,setSignup]=useState(false),[name,setName]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[address,setAddress]=useState(emptyAddress);
 useEffect(()=>{dialog.current?.showModal();return()=>dialog.current?.close();},[]);
 return <dialog className="customer-auth-dialog" ref={dialog} aria-labelledby="customer-login-title" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}><div className="assistant-head"><h2 id="customer-login-title">{signup?'Create an account':'Log in'}</h2><button type="button" className="secondary" aria-label="Close login" disabled={busy} onClick={onClose}>×</button></div><p>{purpose==='plan'?'Save your plan to your account.':purpose==='order'?'Log in to place your order.':'Welcome to THADAM.'}</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage('');try{
 const email=name.includes('@')?name.trim().toLowerCase():customerEmail(name);
 const {data,error}=signup?await supabase.auth.signUp({email,password,options:{data:{account_kind:'customer'}}}):await supabase.auth.signInWithPassword({email,password});
 if(error)throw error;
 if(!data.session||!data.user)throw new Error('Registration setup is incomplete. Ask the admin to turn off signup email confirmation.');
 if(signup&&purpose==='order') {const {error:addressError}=await supabase.from('customer_addresses').upsert({...address,user_id:data.user.id});if(addressError)throw new Error('Account created, but address was not saved. Continue to checkout and enter it again.');}
 window.dispatchEvent(new Event('nambikkai-address-saved'));setPassword('');onSuccess();
 }catch(err){setMessage(errorText(err));}finally{setBusy(false);}}}>
 <label>Email address<input autoFocus name="email" type={signup?'email':'text'} inputMode="email" autoComplete="username" required value={name} onChange={e=>setName(e.target.value)}/></label>{!signup&&<small className="muted">Existing username accounts can still use their old username.</small>}<label>Password<input type="password" autoComplete={signup?'new-password':'current-password'} required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></label>
 {signup&&purpose==='order'&&<fieldset><legend>Delivery address</legend>{Object.entries(address).filter(([k])=>k!=='country').map(([key,value])=><label key={key}>{({name:'Full name',line1:'House / street address',city:'City',state:'State',postal_code:'PIN code',phone:'Phone number'} as Record<string,string>)[key]}<input required value={value} maxLength={key==='line1'?300:100} type={key==='phone'?'tel':'text'} pattern={key==='postal_code'?'[1-9][0-9]{5}':key==='phone'?'\\+?[0-9 ()-]{10,18}':undefined} onChange={e=>setAddress(a=>({...a,[key]:e.target.value}))}/></label>)}</fieldset>}
 <div className="button-row"><button disabled={busy}>{busy?'Please wait…':signup?'Create account & continue':'Log in & continue'}</button><button type="button" className="secondary" disabled={busy} onClick={()=>{setSignup(!signup);setMessage('');}}>{signup?'Already have an account?':'Create an account'}</button></div>{message&&<p role="alert" className="notice error">{message}</p>}</form><GoogleLogin next={purpose==='plan'?(location.pathname==='/'?'/':'/plan'):purpose==='order'?'/checkout':location.pathname==='/passport'||location.pathname.startsWith('/artisans/')||location.pathname==='/'?location.pathname+location.search:'/account'}/> {purpose==='login'&&<p><a href="/login?staff=1">Owner / Admin login</a></p>}</dialog>;
}
