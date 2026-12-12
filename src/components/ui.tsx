import { t as tr } from 'i18next';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, LoaderCircle, ImageOff } from 'lucide-react';
export function Status({ loading, error, empty }: {
    loading?: boolean;
    error?: unknown;
    empty?: boolean;
}) {
    const { t } = useTranslation();
    if (loading)
        return <div className="notice" role="status"><LoaderCircle className="spin" size={18}/>{t('Loading…')}</div>;
    if (error)
        return <div className="notice error" role="alert"><AlertCircle size={20}/><div><strong>{t('Could not load data')}</strong><p>{t('Check your connection and try again.')} {error instanceof Error ? error.message : String((error as {
            message?: string;
        })?.message || '')}</p></div></div>;
    if (empty)
        return <div className="notice">{t('Not available yet')}</div>;
    return null;
}
export function Page({ title, intro, children, className = '' }: {
    title: string;
    className?: string;
    intro?: string;
    children: ReactNode;
}) { const { t } = useTranslation(); return <main className={'page '+className}><div className="page-heading"><span className="eyebrow">NAMBIKKAI · ERODE</span><h1>{t(title)}</h1>{intro && <p>{t(intro)}</p>}</div>{children}</main>; }
export function Photo({ src, alt }: {
    src?: string;
    alt: string;
}) { const [failed, setFailed] = useState(false); return src && !failed ? <img className="photo" loading="lazy" src={src} alt={alt} onError={() => setFailed(true)}/> : <div className="photo placeholder"><ImageOff size={28}/><span>{tr("Photo not available yet")}</span></div>; }
export const errorText = (e: unknown) => e instanceof Error ? e.message : String((e as {
    message?: string;
})?.message || 'Something went wrong. Please retry.');
export const safeUrl = (url?: string | null) => url && (/^https?:\/\//i.test(url) || /^\/demo-shops\/[a-z0-9-]+\.svg$/.test(url)) ? url : undefined;
