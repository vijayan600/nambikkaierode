import Explore,{Artisan,Directory} from '../heritage/Explore';
import AuthCallback from '../pages/AuthCallback';
import AdminLayout from '../components/AdminLayout';
import ShopOwnerAccess from '../components/ShopOwnerAccess';
import { useTranslation } from 'react-i18next';
import { t as tr } from 'i18next';
import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Providers from './providers';
import Header from '../components/layout/Header';
import AssistantButton from '../components/assistant/AssistantButton';
import Guard from '../components/Guard';
import { configured } from '../lib/supabase';
const ContentAdmin = lazy(() => import('../pages/admin/ContentAdmin'));
const ShopManage = lazy(() => import('../pages/ShopManage'));
const HeritageAdmin=lazy(()=>import('../heritage/Control'));
const Passport=lazy(()=>import('../heritage/Passport'));
const Plan = lazy(() => import('../pages/Plan')), Products = lazy(() => import('../pages/Products')), ProductDetail = lazy(() => import('../pages/ProductDetail')), PlacePage = lazy(() => import('../pages/PlacePage')), ShopPage = lazy(() => import('../pages/ShopPage')), PlaceEdit = lazy(() => import('../pages/PlaceEdit')), ShopEdit = lazy(() => import('../pages/ShopEdit')), Cart = lazy(() => import('../pages/Cart')), Checkout = lazy(() => import('../pages/Checkout')), Login = lazy(() => import('../pages/Login')), Report = lazy(() => import('../pages/Report')), Account = lazy(() => import('../pages/Account')), TripPage = lazy(() => import('../pages/TripPage')), Seller = lazy(() => import('../pages/seller/SellerDashboard')), Admin = lazy(() => import('../pages/admin/AdminDashboard')), QR = lazy(() => import('../pages/admin/AdminQR')), Hub = lazy(() => import('../pages/hub/HubDashboard'));
export default function App() {
 useTranslation(); return <Providers><a href="#content" className="skip-link">{tr("Skip to content")}</a><Header />{!configured && <p className="notice error">{tr("Configure the Supabase URL and publishable key in .env, then restart Vite.")}</p>}<div id="content"><Suspense fallback={<p className="notice">{tr("Loading\u2026")}</p>}><Routes><Route path="/artisans/:id" element={<Artisan/>}/><Route path="/passport" element={<Passport/>}/><Route path="/admin/heritage" element={<Guard roles={['admin']}><AdminLayout><HeritageAdmin/></AdminLayout></Guard>}/><Route path="/" element={<Explore/>}/><Route path="/plan" element={<Plan />}/><Route path="/products" element={<Products />}/><Route path="/products/:id" element={<ProductDetail />}/><Route path="/p/:slug" element={<PlacePage />}/><Route path="/p/:slug/edit" element={<PlaceEdit />}/><Route path="/s/:slug" element={<ShopPage />}/><Route path="/s/:slug/manage" element={<ShopOwnerAccess><ShopManage /></ShopOwnerAccess>}/><Route path="/s/:slug/edit" element={<ShopEdit />}/><Route path="/sellers" element={<Directory/>}/><Route path="/cart" element={<Cart />}/><Route path="/checkout" element={<Checkout />}/><Route path="/auth/callback" element={<AuthCallback/>}/><Route path="/login" element={<Login />}/><Route path="/report" element={<Report />}/><Route path="/trip/:slug" element={<TripPage />}/><Route path="/account" element={<Guard><Account /></Guard>}/><Route path="/seller" element={<Guard><Seller /></Guard>}/><Route path="/admin" element={<Guard roles={['admin']}><AdminLayout><Admin /></AdminLayout></Guard>}/><Route path="/admin/content" element={<Guard roles={['admin']}><AdminLayout><ContentAdmin /></AdminLayout></Guard>}/><Route path="/admin/qr" element={<Guard roles={['admin']}><AdminLayout><QR /></AdminLayout></Guard>}/><Route path="/hub" element={<Guard roles={['admin', 'hub_staff']}><Hub /></Guard>}/><Route path="*" element={<main className="page"><h1>{tr("Page not found")}</h1><a href="/plan">{tr("Return to the map")}</a></main>}/></Routes></Suspense></div><AssistantButton /></Providers>; }
