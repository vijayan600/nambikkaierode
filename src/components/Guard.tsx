import { t as tr } from 'i18next';
import type { ReactNode } from 'react';
import { Link,useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types';
import { Page } from './ui';
export default function Guard({ roles, children }: {
    roles?: Role[];
    children: ReactNode;
}) { const { user, role, loading } = useAuth(),location=useLocation(); if (loading)
    return <Page title={tr("Loading\u2026")}>{null}</Page>; if (!user)
    return <Page title={tr("Sign in to continue")}><Link to={'/login?next='+encodeURIComponent(location.pathname+location.search)}>{tr("Sign in")}</Link></Page>; if (roles && !roles.includes(role))
    return <Page title={tr("Access restricted")}>{tr("Your account does not have access to this workspace.")}</Page>; return <>{children}</>; }
