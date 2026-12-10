import { t as tr } from 'i18next';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Page, errorText } from '../components/ui';
export default function Login() { const [signup, setSignup] = useState(false), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), navigate = useNavigate(), [params] = useSearchParams(); return <Page title={signup ? 'Join Nambikkai' : 'Welcome back'} intro={tr("Save your journeys and support local makers.")}><form className="form-card narrow" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setMessage(''); try {
    const { data, error } = signup ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + '/account' } }) : await supabase.auth.signInWithPassword({ email, password });
    if (error)
        throw error;
    if (data.session) {
        const next = params.get('next');
        navigate(next?.startsWith('/') && !next.startsWith('//') ? next : '/account');
    }
    else
        setMessage('Check your email to confirm your account.');
}
catch (e) {
    setMessage(errorText(e));
}
finally {
    setBusy(false);
} }}><label>{tr("Email")}<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}/></label><label>{tr("Password")}<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)}/></label><button disabled={busy}>{signup ? 'Create account' : 'Sign in'}</button><button type="button" className="secondary" onClick={() => setSignup(!signup)}>{signup ? 'Already have an account?' : 'Create an account'}</button>{message && <p role="status" className="notice">{message}</p>}</form></Page>; }
