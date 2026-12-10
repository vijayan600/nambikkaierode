import { t as tr } from 'i18next';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRows } from '../../hooks/usePlaces';
import { supabase } from '../../lib/supabase';
import { Page, Status, errorText } from '../../components/ui';
import { money } from '../../lib/cost';
type Order = {
    id: string;
    status: string;
    total: number;
    shipping_address: Record<string, string>;
    courier_name: string;
    tracking_no: string;
};
type Item = {
    id: string;
    order_id: string;
    product_id: string;
    qty: number;
    bought_price: number;
    qc_checked: boolean;
    qc_note: string;
    qc_photo: string;
};
export default function HubDashboard() {
    const orders = useRows<Order>('orders'), items = useRows<Item>('order_items'), payouts = useRows<{
        id: string;
        amount: number;
        status: string;
    }>('seller_payouts'), client = useQueryClient(), [tab, setTab] = useState('paid'), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
    async function run(name: string, args: Record<string, unknown>) { setBusy(true); try {
        const { error } = await supabase.rpc(name, args);
        if (error)
            throw error;
        await client.invalidateQueries();
        setMessage('Updated.');
    }
    catch (e) {
        setMessage(errorText(e));
    }
    finally {
        setBusy(false);
    } }
    return <Page title={tr("Erode hub fulfilment")}><div className="filters">{['paid', 'buying', 'packed', 'shipped', 'delivered', 'payouts'].map(s => <button key={s} className={tab === s ? 'selected' : ''} onClick={() => setTab(s)}>{s === 'paid' ? 'To buy' : s}</button>)}</div><Status error={orders.error || items.error || payouts.error}/>{message && <p className="notice">{message}</p>}{tab === 'payouts' ? payouts.data?.map(p => <article className="list-row" key={p.id}><span>{p.id} · {money(p.amount)} · {p.status}</span><button disabled={busy || p.status === 'paid'} onClick={() => void run('settle_payout', { pid: p.id })}>{tr("Record settlement")}</button></article>) : orders.data?.filter(o => o.status === tab).map(o => <article className="card catalog-card" key={o.id}><h3>{tr("Order")}{o.id}</h3><p>{money(o.total)}</p><p>{Object.values(o.shipping_address || {}).join(', ')}</p>{items.data?.filter(i => i.order_id === o.id).map(i => <form className="form-card" key={i.id} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void run('record_purchase', { item_id: i.id, paid_price: Number(f.get('price')), checked: f.get('qc') === 'on', note: String(f.get('note')), photo: String(f.get('photo')) || null }); }}><p>{tr("Product")}{i.product_id}{tr("\u00B7 Qty")}{i.qty}</p><label>{tr("Total amount paid to seller")}<input name="price" type="number" min="0.01" step=".01" required defaultValue={i.bought_price || ''}/></label><label className="check"><input name="qc" type="checkbox" required defaultChecked={i.qc_checked}/>{tr("Quality and GI details checked")}</label><label>{tr("QC note")}<input name="note" required defaultValue={i.qc_note || ''}/></label><label>{tr("Private QC photo URL")}<input name="photo" type="url" defaultValue={i.qc_photo || ''}/></label><button disabled={busy || !['paid', 'buying'].includes(o.status)}>{tr("Record purchase")}</button></form>)}{o.status === 'paid' && <button disabled={busy} onClick={() => void run('advance_order', { oid: o.id, next_status: 'buying', courier: null, tracking: null })}>{tr("Start buying")}</button>}{o.status === 'buying' && <button disabled={busy} onClick={() => void run('advance_order', { oid: o.id, next_status: 'packed', courier: null, tracking: null })}>{tr("Mark packed")}</button>}{o.status === 'packed' && <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void run('advance_order', { oid: o.id, next_status: 'shipped', courier: String(f.get('courier')), tracking: String(f.get('tracking')) }); }}><label>{tr("Courier")}<input name="courier" required/></label><label>{tr("Tracking number")}<input name="tracking" required/></label><button disabled={busy}>{tr("Mark shipped")}</button></form>}{o.status === 'shipped' && <button disabled={busy} onClick={() => void run('advance_order', { oid: o.id, next_status: 'delivered', courier: null, tracking: null })}>{tr("Mark delivered")}</button>}</article>)}</Page>;
}
