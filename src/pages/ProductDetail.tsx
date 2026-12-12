import { t as tr } from 'i18next';
import { useParams, Link } from 'react-router-dom';
import { useState } from 'react';
import { useRows, useSellers } from '../hooks/usePlaces';
import { useCart } from '../hooks/useCart';
import type { Product } from '../types';
import { Page, Status, Photo } from '../components/ui';
import GiBadge from '../components/product/GiBadge';
import { money } from '../lib/cost';
export default function ProductDetail() { const { id = '' } = useParams(), query = useRows<Product>('products', { id }), { data: sellers = [] } = useSellers(), { add } = useCart(); const [added, setAdded] = useState(false), p = query.data?.[0], seller = sellers.find(s => s.id === p?.seller_id); return <Page title={p?.name || 'Product'}><Status loading={query.isPending} error={query.error} empty={!query.isPending && !p}/>{p && <div className="detail-grid"><Photo src={p.images?.[0]} alt={p.name}/><div><GiBadge id={p.gi_record_id}/><h2>{p.name}</h2><p>{p.description || 'Not available yet'}</p>{seller && <p><Link to={'/s/' + seller.slug}>{seller.business_name}</Link><br />{seller.is_demo ? 'Demo shop · test purchases only' : seller.status === 'verified' ? 'Verified by Nambikkai admin' : 'Awaiting Nambikkai verification'}</p>}<h2>{money(p.price)}{p.unit ? ' / ' + p.unit : ''}</h2><p>{tr("Price updated:")}{new Date(p.price_updated_at).toLocaleDateString()}</p><button disabled={p.price == null || p.price <= 0 || p.stock < 1 || !p.active || seller?.status !== 'verified'} onClick={() => { add(p.id); setAdded(true); }}>{added ? 'Added to cart' : 'Add to cart'}</button>{added && <Link className="button secondary" to="/cart">{tr("View cart")}</Link>}<p className="muted">{tr("The district hub buys, checks, packs and dispatches your order.")}</p><Link to={'/report?type=product&id=' + p.id}>{tr("Report an issue")}</Link></div></div>}</Page>; }
