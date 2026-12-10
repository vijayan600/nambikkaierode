import { t as tr } from 'i18next';
import { Link } from 'react-router-dom';
import type { Place } from '../../types';
import { safeUrl } from '../ui';
const detail = (value: unknown) => value == null ? 'Not available yet' : typeof value === 'string' ? value : JSON.stringify(value, null, 2);
export default function PlaceInfo({ place: p }: {
    place: Place;
}) { return <><p className="lead">{p.summary || 'Not available yet'}</p><div className="info-grid"><section><h3>{tr("Visiting hours")}</h3><pre>{detail(p.timings)}</pre></section><section><h3>{tr("Tickets")}</h3><pre>{detail(p.ticket)}</pre></section><section><h3>{tr("Location")}</h3><p>{p.address || p.distance_note || 'Not available yet'}</p></section><section><h3>{tr("Visitor notes")}</h3><p>{p.visitor_notes_verified ? p.visitor_notes || 'Not available yet' : 'Not available yet'}</p></section></div><p className="muted">{tr("Last updated:")}{new Date(p.updated_at).toLocaleDateString()}{p.owner_updated_at ? ' · Updated by owner: ' + new Date(p.owner_updated_at).toLocaleDateString() : ''}</p>{safeUrl(p.source) && <a href={safeUrl(p.source)} target="_blank" rel="noreferrer">{tr("Source")}</a>} · <Link to={'/report?type=place&id=' + p.id}>{tr("Report an issue")}</Link></>; }
