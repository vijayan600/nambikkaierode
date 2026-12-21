import { t as tr } from 'i18next';
import { useState } from 'react';
import { useRows } from '../../hooks/usePlaces';
import type { Place, Seller } from '../../types';
import { downloadQR, publicUrl } from '../../lib/qr';
import { supabase } from '../../lib/supabase';
import { Page, Status, errorText } from '../../components/ui';
export default function AdminQR() { const places = useRows<Place>('places'), sellers = useRows<Seller>('sellers',{is_demo:false}), [message, setMessage] = useState(''), [pin, setPin] = useState(''), [selected, setSelected] = useState(''); const rows = [...(places.data || []).map(p => ({ type: 'place', id: p.id, name: p.name, path: '/p/' + p.id })), ...(sellers.data || []).map(s => ({ type: 'seller', id: s.id, name: s.business_name, path: '/s/' + s.slug }))]; return <Page className="admin-page" title={tr("Permanent QR pages")}><p>{tr("Download a QR for each shop or place. Links automatically use the website domain you are viewing.")}</p><button className="secondary" onClick={() => window.print()}>{tr("Print page")}</button><Status error={places.error || sellers.error}/>{message && <p className="notice">{message}</p>}<div className="card-grid">{rows.map(r => <article className="card catalog-card" key={r.type + r.id}><h3>{r.name}</h3><p className="break"><a href={publicUrl(r.path)} target="_blank" rel="noreferrer">{publicUrl(r.path)}</a></p><div className="button-row"><button onClick={() => void downloadQR(r.path, r.id).catch(e => setMessage(errorText(e)))}>{tr("SVG")}</button><button className="secondary" onClick={() => void downloadQR(r.path, r.id, 'png').catch(e => setMessage(errorText(e)))}>{tr("PNG")}</button> {r.type==='place'&&<button className="secondary" onClick={() => { setSelected(r.type + ':' + r.id); setPin(''); }}>{tr("Set/reset PIN")}</button>}</div>{selected === r.type + ':' + r.id && <form onSubmit={async (e) => { e.preventDefault(); try {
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
