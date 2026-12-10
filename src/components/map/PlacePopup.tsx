import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Place } from '../../types';
import { useItinerary } from '../../hooks/useItinerary';
import { Photo } from '../ui';
export default function PlacePopup({place}:{place:Place}) { const {t,i18n}=useTranslation(),{trip,add}=useItinerary(); const added=trip.stops.some(s=>s.place.id===place.id); return <div className="place-popup">{place.images?.[0] && <Photo src={place.images[0]} alt={place.name}/>}<span className="eyebrow">{place.category}</span><h3>{i18n.language==='ta'&&place.name_ta?place.name_ta:place.name}</h3><p>{place.summary || t('Not available yet')}</p><div className="button-row"><Link className="button secondary" to={'/p/'+place.id}>{t('View details')}</Link><button onClick={()=>add(place)} disabled={added}>{t(added?'Added to plan':'Add to plan')}</button></div></div>; }