import ImageUpload from '../../components/ImageUpload';
import Notifications from './Notifications';
import AccountApprovals from './AccountApprovals';
import { t as tr } from 'i18next';
import EditHistory from './EditHistory';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useRows } from '../../hooks/usePlaces';
import { supabase } from '../../lib/supabase';
import { type Place, type Seller } from '../../types';
import { Page, Status, errorText } from '../../components/ui';
export default function AdminDashboard() {
    const places = useRows<Place>('places'), sellers = useRows<Seller>('sellers',{is_demo:false}), reports = useRows<{
        id: string;
        category: string;
        message: string;
        status: string;
    }>('reports'), client = useQueryClient(), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [params] = useSearchParams(); const tab=params.get('section')||'accounts';
    async function run(work: () => PromiseLike<{
        error: unknown;
    }>) { setBusy(true); try {
        const { error } = await work();
        if (error)
            throw error;
        await client.invalidateQueries();
        setMessage('Saved.');
    }
    catch (e) {
        setMessage(errorText(e));
    }
    finally {
        setBusy(false);
    } }
    if(tab==='accounts') return <main className="page admin-page"><AccountApprovals/></main>;
    return <Page className="admin-page" title={tr("Admin workspace")}>{tab!=='accounts'&&<div className="button-row"><Link className="button secondary" to="/admin/qr">{tr("QR codes & PINs")}</Link><Link className="button secondary" to="/admin/content">Place stories, shops & reviews</Link><Link to="/hub">{tr("Hub fulfilment")}</Link></div>}{message && <p className="notice" role="status">{message}</p>}{tab==='notifications'&&<Notifications/>}{tab === 'history' && <EditHistory />}{tab === 'places' && <><Status loading={places.isPending} error={places.error}/>{places.data?.map(p => <form className="card catalog-card" key={p.id} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget), lat = String(f.get('lat')) === '' ? null : Number(f.get('lat')), lng = String(f.get('lng')) === '' ? null : Number(f.get('lng')), published = f.get('published') === 'on'; let timings: unknown, ticket: unknown; try {
        timings = JSON.parse(String(f.get('timings')) || 'null');
        ticket = JSON.parse(String(f.get('ticket')) || 'null');
    }
    catch {
        setMessage('Timings and ticket must be valid JSON.');
        return;
    } void run(() => supabase.from('places').update({ lat, lng, published, summary: String(f.get('summary')), visitor_notes: String(f.get('notes')), visitor_notes_verified: f.get('verified') === 'on', images: String(f.get('image')) ? [String(f.get('image'))] : [], timings, ticket, updated_at: new Date().toISOString() }).eq('id', p.id)); }}><h2>{p.name}</h2><div className="form-row"><label>{tr("Latitude")}<input name="lat" type="number" min="-90" max="90" step="any" defaultValue={p.lat ?? ''}/></label><label>{tr("Longitude")}<input name="lng" type="number" min="-180" max="180" step="any" defaultValue={p.lng ?? ''}/></label></div><label>{tr("Summary")}<textarea name="summary" defaultValue={p.summary || ''}/></label><label>{tr("Visitor notes")}<textarea name="notes" defaultValue={p.visitor_notes || ''}/></label><ImageUpload title="Place photo" name="image" initial={p.images?.[0]}/><div className="form-row"><label>{tr("Timings (JSON)")}<textarea name="timings" defaultValue={JSON.stringify(p.timings)}/></label><label>{tr("Tickets (JSON)")}<textarea name="ticket" defaultValue={JSON.stringify(p.ticket)}/></label></div><label className="check"><input type="checkbox" name="verified" defaultChecked={p.visitor_notes_verified}/>{tr("Visitor notes checked")}</label><label className="check"><input type="checkbox" name="published" defaultChecked={p.published}/>{tr("Published")}</label><button disabled={busy}>{tr("Save place")}</button></form>)}</>}{tab === 'sellers' && <><Status error={sellers.error}/>{sellers.data?.map(s => <form className="card catalog-card" key={s.id} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(() => supabase.rpc('admin_review_seller', { sid: s.id, new_status: String(f.get('status')), note: String(f.get('note')), au: String(f.get('au')) || null })); }}><h3>{s.business_name}</h3><div className="place-chips"><Link to={'/s/'+s.slug+'/manage'}>Edit shop</Link><Link to={'/s/'+s.slug+'/manage?tab=products'}>Manage products</Link></div><label>{tr("Status")}<select name="status" defaultValue={s.status}>{['pending', 'verified', 'rejected', 'suspended'].map(x => <option key={x}>{x}</option>)}</select></label><label>{tr("Checked GI Authorized User number")}<input name="au" defaultValue={s.gi_authorized_user_no || ''}/></label><label>{tr("Review reason")}<input name="note" required/></label><button disabled={busy}>{tr("Save review")}</button></form>)}</>}{tab === 'rates' && <form className="form-card" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(() => supabase.from('travel_rates').upsert({ mode: f.get('mode'), base_fare: Number(f.get('base')), per_km: Number(f.get('km')), updated_at: new Date().toISOString() })); }}><label>{tr("Mode")}<select name="mode"><option>{tr("auto")}</option><option>{tr("car")}</option></select></label><label>{tr("Base fare (INR)")}<input type="number" name="base" min="0" step=".01" required/></label><label>{tr("Per km (INR)")}<input type="number" name="km" min="0" step=".01" required/></label><button disabled={busy}>{tr("Save rate")}</button></form>}{tab === 'reports' && <><Status error={reports.error}/>{reports.data?.map(r => <article className="card catalog-card" key={r.id}><h3>{r.category}</h3><p>{r.message}</p><span className="badge">{r.status}</span><button disabled={busy} className="secondary" onClick={() => void run(() => supabase.from('reports').update({ status: 'resolved' }).eq('id', r.id))}>{tr("Resolve report")}</button></article>)}</>}</Page>;
}
