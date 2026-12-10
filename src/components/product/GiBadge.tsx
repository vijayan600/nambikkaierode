import { t as tr } from 'i18next';
import { ShieldCheck } from 'lucide-react';
import { useGI } from '../../hooks/usePlaces';
import { safeUrl } from '../ui';
export default function GiBadge({ id }: {
    id: number | null;
}) { const { data = [] } = useGI(); const record = data.find(r => r.id === id); return record ? <a className="badge gi" href={safeUrl(record.source_url)} target="_blank" rel="noreferrer"><ShieldCheck size={14}/>{tr("GI registry \u00B7")}{record.name} · #{record.application_no}</a> : null; }
