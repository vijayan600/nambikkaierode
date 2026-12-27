import { t as tr } from 'i18next';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { useRows } from '../hooks/usePlaces';
import { supabase } from '../lib/supabase';
import { Page, Status } from '../components/ui';
import { money } from '../lib/cost';
type Order = {
    id: string;
    status: string;
    total: number;
    courier_name: string;
    tracking_no: string;
    created_at: string;
};
export default function Account() { const { user } = useAuth(), orders = useQuery({ queryKey: ['my-orders', user?.id], enabled: !!user, refetchInterval: 30000, queryFn: async () => { const { data, error } = await supabase.from('orders').select('id,status,total,courier_name,tracking_no,created_at').eq('user_id', user!.id).order('created_at', { ascending: false }); if (error)
        throw error; return data as Order[]; } }), trips = useRows<{
    id: string;
    share_slug: string;
    visit_date: string;
}>('itineraries', { user_id: user!.id }); return <Page title={tr("Your journeys & orders")}><Link className="button secondary" to="/passport">Cultural passport & visits</Link><p>{user?.user_metadata.username || user?.email}</p><Link className="button" to="/plan">Continue my automatically saved plan</Link><h2 className="section-title">{tr("Saved trips")}</h2><Status error={trips.error} empty={!trips.isPending && !trips.data?.length}/>{trips.data?.map(trip => <p key={trip.id}><Link to={'/trip/' + trip.share_slug}>{tr("Journey \u00B7")}{trip.visit_date}</Link></p>)}<h2 className="section-title">{tr("Orders")}</h2><Status loading={orders.isPending} error={orders.error} empty={!orders.isPending && !orders.data?.length}/>{orders.data?.map(o => <article className="card catalog-card" key={o.id}><span className="badge">{o.status}</span><h3>{money(o.total)}</h3><p>{tr("Order")}{o.id}</p><p>{new Date(o.created_at).toLocaleString()}</p>{o.tracking_no && <p>{o.courier_name} · {o.tracking_no}</p>}<p>{tr("Paid \u2192 Buying \u2192 Packed \u2192 Shipped \u2192 Delivered")}</p></article>)}</Page>; }
