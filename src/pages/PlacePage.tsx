import { t as tr } from 'i18next';
import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useRows, useSellers } from '../hooks/usePlaces';
import { useItinerary } from '../hooks/useItinerary';
import { type Place, hasCoordinates } from '../types';
import { Page, Status, Photo } from '../components/ui';
import PlaceInfo from '../components/place/PlaceInfo';
import PinModal from '../components/place/PinModal';
export default function PlacePage() { const { slug = '' } = useParams(), query = useRows<Place>('places', { id: slug }), { data: sellers = [] } = useSellers(), buys = useRows<{
    product_name: string;
    note: string;
}>('place_products', { place_id: slug }), { add } = useItinerary(), [editing, setEditing] = useState(false), p = query.data?.[0]; return <Page title={p?.name || 'Place details'}><Status loading={query.isPending} error={query.error} empty={!query.isPending && !p}/>{p && <><div className="detail-grid"><Photo src={p.images?.[0]} alt={p.name}/><div><span className="eyebrow">{p.category}</span><h2>{p.name}</h2><PlaceInfo place={p}/><div className="button-row"><button disabled={!hasCoordinates(p)} onClick={() => add(p)}>{tr("Add to plan")}</button><Link className="button secondary" to="/plan">{tr("Open planner")}</Link>{hasCoordinates(p) && <a className="button secondary" target="_blank" rel="noreferrer" href={'https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lng}>{tr("Directions")}</a>}<button className="secondary" onClick={() => setEditing(true)}>{tr("Update data")}</button></div></div></div><h2 className="section-title">{tr("What to buy here")}</h2><Status error={buys.error} empty={!buys.isPending && !buys.data?.length}/>{buys.data?.map(b => <p key={b.product_name}><strong>{b.product_name}</strong> · {b.note}</p>)}<h2>{tr("Verified sellers nearby")}</h2>{sellers.filter(s => s.place_id === p.id && s.status === 'verified').map(s => <p key={s.id}><Link to={'/s/' + s.slug}>{s.business_name}</Link></p>)}{!sellers.some(s => s.place_id === p.id && s.status === 'verified') && <p>{tr("Not available yet")}</p>}{editing && <PinModal type="place" id={p.id} slug={p.id} onClose={() => setEditing(false)}/>}</>}</Page>; }
