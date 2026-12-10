import { t as tr } from 'i18next';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { Page, Status } from '../components/ui';
export default function TripPage() { const { slug } = useParams(); const q = useQuery({ queryKey: ['shared-trip', slug], queryFn: async () => { const { data, error } = await supabase.rpc('get_shared_trip', { token: slug }); if (error)
        throw error; return data as {
        visit_date: string;
        departure_time: string;
        start_label: string;
        final_label: string;
        stops: {
            name: string;
            place_id: string;
            minutes: number;
            position: number;
        }[];
    } | null; } }); return <Page title={tr("A local journey, shared")}><Status loading={q.isPending} error={q.error} empty={!q.isPending && !q.data}/>{q.data && <><p>{q.data.visit_date} · {q.data.departure_time}</p><p>{q.data.start_label} — {q.data.final_label}</p><ol>{q.data.stops.map(s => <li key={s.position}><Link to={'/p/' + s.place_id}>{s.name}</Link> · {s.minutes}{tr("min planned visit")}</li>)}</ol><Link className="button" to="/plan">{tr("Plan your own journey")}</Link></>}</Page>; }
