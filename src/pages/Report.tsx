import { t as tr } from 'i18next';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Page, errorText } from '../components/ui';
export default function Report() { const [params] = useSearchParams(), [message, setMessage] = useState(''), [contact, setContact] = useState(''), [category, setCategory] = useState('Incorrect information'), [result, setResult] = useState(''), [busy, setBusy] = useState(false); const phone = import.meta.env.VITE_SUPPORT_WHATSAPP; return <Page title={tr("Report an issue")} intro={tr("Help us keep local information accurate.")}><form className="form-card narrow" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try {
    const id = crypto.randomUUID();
    const { error } = await supabase.from('reports').insert({ id, subject_type: params.get('type'), subject_id: params.get('id'), category, message, contact: contact || null });
    if (error)
        throw error;
    setResult('Report received. Ticket ID: ' + id);
    setMessage('');
}
catch (e) {
    setResult(errorText(e));
}
finally {
    setBusy(false);
} }}><label>{tr("Category")}<select value={category} onChange={e => setCategory(e.target.value)}>{['Incorrect information', 'Price concern', 'Seller concern', 'Other'].map(c => <option key={c}>{c}</option>)}</select></label><label>{tr("What happened?")}<textarea required minLength={10} maxLength={3000} value={message} onChange={e => setMessage(e.target.value)}/></label><label>{tr("Contact (optional)")}<input maxLength={200} value={contact} onChange={e => setContact(e.target.value)}/></label><button disabled={busy}>{tr("Submit report")}</button>{result && <p role="status" className="notice">{result}</p>}{phone && /^\d+$/.test(phone) && <a href={'https://wa.me/' + phone + '?text=' + encodeURIComponent('Report ' + params.get('type') + ' ' + params.get('id'))}>{tr("Contact support on WhatsApp")}</a>}</form></Page>; }
