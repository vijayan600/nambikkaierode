import { t as tr } from 'i18next';
import { useState } from 'react';
import { useRows } from '../../hooks/usePlaces';
import type { Place, Seller } from '../../types';
import { downloadQR, publicUrl } from '../../lib/qr';
import { supabase } from '../../lib/supabase';
import { Page, Status, errorText } from '../../components/ui';
export default function AdminQR() { const places = useRows<Place>('places'), sellers = useRows<Seller>('sellers'), [message, setMessage] = useState(''), [pin, setPin] = useState(''), [selected, setSelected] = useState(''); const rows = [...(places.data || []).map(p => ({ type: 'place', id: p.id, name: p.name, path: '/p/' + p.id })), ...(sellers.data || []).map(s => ({ type: 'seller', id: s.id, name: s.business_name, path: '/s/' + s.slug }))]; return <Page title={tr("Permanent QR pages")}><p>{tr("Print this page for labelled QR links, or download each QR. Use your deployed domain in VITE_PUBLIC_BASE_URL before distributing codes.")}</p><button className="secondary" onClick={() => window.print()}>{tr("Print page")}</button><Status error={places.error || sellers.error}/>{message && <p className="notice">{message}</p>}<div className="card-grid">{rows.map(r => <article className="card catalog-card" key={r.type + r.id}><h3>{r.name}</h3><p className="break">{publicUrl(r.path)}</p><div className="button-row"><button onClick={() => void downloadQR(r.path, r.id).catch(e => setMessage(errorText(e)))}>{tr("SVG")}</button><button className="secondary" onClick={() => void downloadQR(r.path, r.id, 'png').catch(e => setMessage(errorText(e)))}>{tr("PNG")}</button><button className="secondary" onClick={() => { setSelected(r.type + ':' + r.id); setPin(''); }}>{tr("Set/reset PIN")}</button></div>{selected === r.type + ':' + r.id && <form onSubmit={async (e) => { e.preventDefault(); try {
    const { error } = await supabase.rpc('admin_set_pin', { kind: r.type, subject: r.id, new_pin: pin });
    if (error)
        throw error;
    setMessage('PIN reset. Deliver it privately to the owner. A new PIN is required on first use.');
    setPin('');
    setSelected('');
}
catch (e) {
    setMessage(errorText(e));
} }}><label>{tr("New private PIN")}<input type="password" minLength={6} maxLength={12} pattern="[0-9]{6,12}" required value={pin} onChange={e => setPin(e.target.value)}/></label><button>{tr("Save PIN")}</button></form>}</article>)}</div></Page>; }
