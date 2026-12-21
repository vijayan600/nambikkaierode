import AuthShell from './AuthShell';
import {ArrowRight} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { t as tr } from 'i18next';
import type { ReactNode } from 'react';
import { Link,useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types';
import { Page } from './ui';
export default function Guard({ roles, children }: {
    roles?: Role[];
    children: ReactNode;
}) { const { user, role, kind, loading, approval, refreshApproval } = useAuth(),location=useLocation(); if (loading)
    return <Page title={tr("Loading\u2026")}>{null}</Page>; if ((user && kind!=='owner') && location.pathname==='/seller') return <Page title="Shop workspace"><p>Use the navigation bar to sign in with your assigned shop account.</p></Page>; if (!user)
    return <AuthShell title={tr("Sign in to continue")} description="Your saved plans, local finds and orders—all in one place."><Link className="button auth-primary" to={(location.pathname.startsWith('/admin') || location.pathname==='/seller' ? '/login?staff=1&next=' : '/login?next=')+encodeURIComponent(location.pathname+location.search)}>{tr("Sign in")}<ArrowRight size={18}/></Link><Link className="auth-back" to="/plan">Keep exploring Erode →</Link></AuthShell>; if (approval !== 'approved')
    return <Page title={approval === 'rejected' ? 'Account not approved' : approval === 'unavailable' ? 'Could not check account approval' : 'Waiting for admin approval'}><p>{approval === 'pending' ? 'Your account request is in the admin panel. You can use your account after the admin approves it.' : approval === 'rejected' ? 'Please contact the website admin about your account.' : 'Please try again. The website admin may need to finish account approval setup.'}</p><div className="button-row"><button onClick={refreshApproval}>Check approval status</button><button className="secondary" onClick={() => void supabase.auth.signOut()}>Sign out</button></div></Page>; if (roles && !roles.includes(role))
    return <Page title={tr("Access restricted")}>{tr("Your account does not have access to this workspace.")}</Page>; return <>{children}</>; }
