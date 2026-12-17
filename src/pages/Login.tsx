import GoogleLogin from '../components/GoogleLogin';
import AuthShell from '../components/AuthShell';
import CustomerLogin from '../components/CustomerLogin';

import { t as tr } from 'i18next';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Page, errorText } from '../components/ui';
function EmailLogin() { const [signup, setSignup] = useState(false), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), navigate = useNavigate(), [params] = useSearchParams(); return <AuthShell title={signup ? 'Register as a shop owner' : 'Welcome back'} description={signup ? 'Create an account. The website admin will review and approve your request.' : tr("Save your journeys and support local makers.")}><form className="form-card narrow" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setMessage(''); try {
    const { data, error } = signup ? await supabase.auth.signUp({ email, password, options: { data: {account_kind:'owner'}, emailRedirectTo: location.origin + '/account' } }) : await supabase.auth.signInWithPassword({ email, password });
    if (error)
        throw error;
    if (data.session && data.user) {
        const next = params.get('next');
        const profile = await supabase.from('profiles').select('role,account_kind').eq('id',data.user.id).single();
        if(!signup && params.get('owner')==='1' && profile.data?.account_kind!=='owner' && profile.data?.role!=='admin'){await supabase.auth.signOut();setMessage('Use your registered shop owner account.');return;}
        navigate(!signup && next?.startsWith('/') && !next.startsWith('//') ? next : signup ? '/account' : profile.data?.role==='admin' ? '/admin' : '/seller');
    }
    else
        setMessage('Registration received. If sign-in asks for email confirmation, contact the website admin to finish the registration setup.');
}
catch (e) {
    setMessage(errorText(e));
}
finally {
    setBusy(false);
} }}><label>{tr("Email")}<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}/></label><label>{tr("Password")}<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)}/></label><button disabled={busy}>{signup ? 'Create account' : 'Sign in'}</button>{params.get('admin')!=='1'&&<button type="button" className="secondary" onClick={() => setSignup(!signup)}>{signup ? 'Already have an account?' : 'Create an account'}</button>}{message && <p role="status" className="notice">{message}</p>}</form><GoogleLogin owner={signup&&params.get('admin')!=='1'} next={params.get('next')||(params.get('admin')==='1'?'/admin':'/seller')}/></AuthShell>; }

export default function Login(){const [params]=useSearchParams(),navigate=useNavigate();if(params.get('owner')==='1'||params.get('admin')==='1')return <EmailLogin/>;return <Page className="auth-landing" title="Customer login"><p>Use your email to save plans and place orders.</p><CustomerLogin purpose="login" onClose={()=>navigate('/plan')} onSuccess={()=>navigate('/account')}/></Page>;}
