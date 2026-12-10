import { t as tr } from 'i18next';
import OwnerProducts from '../components/place/OwnerProducts';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useRows } from '../hooks/usePlaces';
import { invoke } from '../lib/supabase';
import { Page, Status, errorText } from '../components/ui';
export function EditPage({ type }: {
    type: 'place' | 'seller';
}) { const { slug = '' } = useParams(), q = useRows<Record<string, unknown>>(type === 'place' ? 'places' : 'sellers', type === 'place' ? { id: slug } : { slug }), row = q.data?.[0], id = String(row?.id || ''), [fields, setFields] = useState<Record<string, string>>({}), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), navigate = useNavigate(), client = useQueryClient(); let credentials: {
    token?: string;
    demo?: boolean;
} = {}; try {
    credentials = JSON.parse(sessionStorage.getItem('edit:' + type + ':' + id) || '{}');
}
catch { /* invalid session */ } const names = type === 'place' ? ['summary', 'visitor_notes', 'timings', 'ticket', 'images'] : ['business_name', 'address', 'public_contact']; useEffect(() => { if (row)
    setFields(Object.fromEntries(names.map(k => [k, typeof row[k] === 'string' ? String(row[k]) : JSON.stringify(row[k] ?? (k === 'images' ? [] : null), null, 2)]))); }, [row]); return <Page title={tr("Update page details")}><Status loading={q.isPending} error={q.error}/>{credentials.demo && <p className="notice warning">{tr("DEMO PIN \u2014 use only in a demo environment")}</p>}{row && !credentials.token ? <p className="notice">{tr("Open the public page and unlock the editor with your PIN.")}</p> : row && <form className="form-card" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try {
    const changes = Object.fromEntries(names.map(k => [k, ['timings', 'ticket', 'images'].includes(k) ? JSON.parse(fields[k] || 'null') : fields[k]]));
    await invoke('update-place', { token: credentials.token, subject_type: type, subject_id: id, changes });
    await client.invalidateQueries();
    sessionStorage.removeItem('edit:' + type + ':' + id);
    navigate('/' + (type === 'place' ? 'p' : 's') + '/' + slug);
}
catch (e) {
    setMessage(errorText(e));
}
finally {
    setBusy(false);
} }}>{names.map(k => <label key={k}>{k.replaceAll('_', ' ')}{['timings', 'ticket', 'images'].includes(k) ? ' (JSON)' : ''}<textarea rows={4} required={k === 'business_name'} value={fields[k] || ''} onChange={e => setFields({ ...fields, [k]: e.target.value })}/></label>)}<p>{tr("Owner changes do not grant admin verification. Visitor notes require admin review.")}</p><button disabled={busy}>{tr("Save changes")}</button>{message && <p role="alert" className="notice error">{message}</p>}</form>}{type === 'seller' && credentials.token && <OwnerProducts sellerId={id} token={credentials.token}/>}</Page>; }
export default function PlaceEdit() { return <EditPage type="place"/>; }
