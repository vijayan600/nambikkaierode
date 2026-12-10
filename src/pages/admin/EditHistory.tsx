import { t as tr } from 'i18next';
import { useState } from 'react';
import { useRows } from '../../hooks/usePlaces';
import { supabase } from '../../lib/supabase';
import { useQueryClient } from '@tanstack/react-query';
import { Status, errorText } from '../../components/ui';
export default function EditHistory() { const q = useRows<{
    id: string;
    subject_type: string;
    subject_id: string;
    old_values: unknown;
    new_values: unknown;
    edited_via: string;
    edited_at: string;
}>('edit_log'), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), client = useQueryClient(); return <section><h2>{tr("Owner edit history")}</h2><Status error={q.error} loading={q.isPending}/>{message && <p className="notice">{message}</p>}{q.data?.sort((a, b) => b.edited_at.localeCompare(a.edited_at)).map(e => <article className="card catalog-card" key={e.id}><h3>{e.subject_type} · {e.subject_id}</h3><p>{e.edited_via} · {new Date(e.edited_at).toLocaleString()}</p><details><summary>{tr("Review before and after")}</summary><pre className="audit-json">{JSON.stringify({ before: e.old_values, after: e.new_values }, null, 2)}</pre></details><button className="secondary" disabled={busy || !e.old_values} onClick={async () => { setBusy(true); try {
    const { error } = await supabase.rpc('admin_revert_edit', { log_id: e.id });
    if (error)
        throw error;
    await client.invalidateQueries();
    setMessage('Content restored. Verification and inventory were not changed.');
}
catch (err) {
    setMessage(errorText(err));
}
finally {
    setBusy(false);
} }}>{tr("Restore previous content")}</button></article>)}</section>; }
