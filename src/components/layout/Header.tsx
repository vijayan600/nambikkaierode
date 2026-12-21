import { t as tr } from 'i18next';
import { Link, NavLink } from 'react-router-dom';
import { ShoppingBag, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageToggle from './LanguageToggle';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { supabase } from '../../lib/supabase';
export default function Header() { const { t } = useTranslation(), { user, role, kind } = useAuth(), { items } = useCart(); return <header className="header"><Link className="brand brand-image" to="/" aria-label="THADAM home"><img className="thadam-logo" src="/thadam-logo.png" alt="THADAM — Every trail begins with trust" width="2172" height="724" fetchPriority="high"/></Link><nav aria-label={tr("Main navigation")}><NavLink to="/plan">{t('Plan a trip')}</NavLink><NavLink to="/products">{t('Local marketplace')}</NavLink><NavLink to="/sellers">{t('Local makers')}</NavLink>{!user&&<Link className="owner-entry" to="/login?staff=1">{t('Owner / Admin login')}</Link>}</nav><div className="header-actions"><LanguageToggle /><Link to="/cart" className="icon-link" aria-label={t('Cart')}><ShoppingBag size={20}/><span>{items.reduce((s, i) => s + i.qty, 0)}</span></Link>{user ? <><Link to={role === 'admin' ? '/admin' : role === 'hub_staff' ? '/hub' : kind === 'owner' || role === 'seller' ? '/seller' : '/account'} className="account-link">{t(kind==='owner'&&role!=='admin'?'My shop':'Account')}</Link><button className="text-button" onClick={() => void supabase.auth.signOut()}>{t('Sign out')}</button></> : <Link to="/login" className="signin button"><UserRound size={17}/>{t('Sign in')}</Link>}</div></header>; }
