import { t as tr } from 'i18next';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { invoke } from '../../lib/supabase';
import { errorText } from '../ui';
export default function PinModal({ type, id, slug, onClose }: {
    type: 'place' | 'seller';
    id: string;
    slug: string;
    onClose: () => void;
}) { const [pin, setPin] = useState(''), [newPin, setNewPin] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), navigate = useNavigate(), dialog = useRef<HTMLDialogElement>(null); useEffect(() => { dialog.current?.showModal(); }, []); return <dialog ref={dialog} onCancel={onClose}><form onSubmit={async (e) => { e.preventDefault(); setBusy(true); try {
    const result = await invoke<{
        token: string;
        demo: boolean;
    }>('verify-place-pin', { subject_type: type, subject_id: id, pin, new_pin: newPin || undefined });
    sessionStorage.setItem('edit:' + type + ':' + id, JSON.stringify(result));
    navigate('/' + (type === 'place' ? 'p' : 's') + '/' + slug + '/edit');
    onClose();
}
catch (e) {
    setMessage(errorText(e));
}
finally {
    setBusy(false);
} }}><h2>{tr("Update your page")}</h2><p>{tr("Enter the private PIN issued by the administrator.")}</p><label>{tr("Edit PIN")}<input type="password" inputMode="numeric" autoComplete="current-password" required minLength={6} maxLength={12} value={pin} onChange={e => setPin(e.target.value)}/></label><label>{tr("New PIN (required on first use)")}<input type="password" inputMode="numeric" autoComplete="new-password" minLength={6} maxLength={12} value={newPin} onChange={e => setNewPin(e.target.value)}/></label>{message && <p className="notice error" role="alert">{message}</p>}<div className="button-row"><button disabled={busy}>{tr("Unlock editor")}</button><button type="button" className="secondary" onClick={onClose}>{tr("Cancel")}</button></div></form></dialog>; }
