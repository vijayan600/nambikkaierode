import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Product } from '../../types';
import { money } from '../../lib/cost';
import { Photo } from '../ui';
import GiBadge from './GiBadge';
export default function ProductCard({product:p}:{product:Product}) {const {t,i18n}=useTranslation();return <article className="card product-card"><Photo src={p.images?.[0]} alt={p.name}/><div className="card-body"><span className="eyebrow">{p.category}</span><h2><Link to={'/products/'+p.id}>{i18n.language==='ta'&&p.name_ta?p.name_ta:p.name}</Link></h2><GiBadge id={p.gi_record_id}/><p>{money(p.price)}{p.unit?' / '+p.unit:''}</p><Link className="button secondary" to={'/products/'+p.id}>{t('View details')}</Link></div></article>;}