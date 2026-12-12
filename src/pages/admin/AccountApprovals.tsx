import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { Status, errorText } from '../../components/ui';
type Account = { user_id: string; email: string; full_name: string; role: string; status: string; requested_at: string; review_note: string };
export default function AccountApprovals() {
  const client = useQueryClient(), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  const accounts = useQuery({ queryKey: ['admin-accounts'], refetchInterval: 15000, queryFn: async () => {
    const { data, error } = await supabase.rpc('admin_list_accounts');
    if (error) throw error;
    return data as Account[];
  }});
  async function review(id: string, decision: string, note: string) {
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.rpc('admin_review_account', { target: id, decision, note });
      if (error) throw error;
      await client.invalidateQueries(); setMessage(decision === 'approved' ? 'Account approved. You can now assign this owner to a shop in Place stories, shops & reviews.' : 'Account rejected.');
    } catch (e) { setMessage(errorText(e)); } finally { setBusy(false); }
  }
  return <section className="account-approvals"><h2>Account approvals</h2><p>New accounts wait here for your approval. Approving an account does not give admin access or assign a shop.</p><button className="secondary" onClick={() => void accounts.refetch()}>Refresh accounts</button><Status loading={accounts.isPending} error={accounts.error}/>{message && <p className="notice" role="status">{message}</p>}{accounts.data?.length === 0 && <p>No account requests yet.</p>}{accounts.data?.map(a => <form className="card catalog-card" key={a.user_id} onSubmit={e => { e.preventDefault(); const form = new FormData(e.currentTarget); const decision = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value'); if (decision) void review(a.user_id, decision, String(form.get('note') || '')); }}><h3>{a.email}</h3><p>{a.full_name || 'New account'} · {a.role}</p><p><span className={'badge status-'+a.status}>{a.status}</span> · {new Date(a.requested_at).toLocaleString()}</p>{a.role !== 'admin' && <><label>Admin note<input name="note" maxLength={1000} defaultValue={a.review_note}/></label><div className="button-row"><button name="decision" value="approved" disabled={busy || a.status === 'approved'}>Approve account</button><button name="decision" value="rejected" className="secondary" disabled={busy || a.status === 'rejected'}>Reject account</button></div></>}</form>)}</section>;
}
