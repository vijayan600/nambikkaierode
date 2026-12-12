import { t as tr } from 'i18next';
import { Link, NavLink } from 'react-router-dom';
import { MapPin, ShoppingBag, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageToggle from './LanguageToggle';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { supabase } from '../../lib/supabase';
export default function Header() { const { t } = useTranslation(), { user, role } = useAuth(), { items } = useCart(); return <header className="header"><Link className="brand" to="/"><span className="brand-mark"><MapPin size={24}/></span><span>NambikkaiErode<small>{tr("LOCAL ROOTS. LASTING MEMORIES.")}</small></span></Link><nav aria-label={tr("Main navigation")}><NavLink to="/plan">{t('Plan a trip')}</NavLink><NavLink to="/products">{t('Local marketplace')}</NavLink><NavLink to="/sellers">{t('Local makers')}</NavLink></nav><div className="header-actions"><LanguageToggle /><Link to="/cart" className="icon-link" aria-label={t('Cart')}><ShoppingBag size={20}/><span>{items.reduce((s, i) => s + i.qty, 0)}</span></Link>{user ? <><Link to={role === 'admin' ? '/admin' : role === 'hub_staff' ? '/hub' : role === 'seller' ? '/seller' : '/account'} className="account-link">{t('Account')}</Link><button className="text-button" onClick={() => void supabase.auth.signOut()}>{t('Sign out')}</button></> : <Link to="/login" className="signin button"><UserRound size={17}/>{t('Sign in')}</Link>}</div></header>; }
