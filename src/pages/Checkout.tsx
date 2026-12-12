import { t as tr } from 'i18next';
import { useState,useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { invoke } from '../lib/supabase';
import { Page, errorText } from '../components/ui';
import { money } from '../lib/cost';
type Quote = {
    mode: 'test' | 'live';
    id: string;
    razorpay_order_id: string;
    key_id: string;
    amount: number;
    subtotal: number;
    shipping: number;
    handling: number;
};
type RazorpayResult = {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
};
declare global {
    interface Window {
        Razorpay: new (options: Record<string, unknown>) => {
            open: () => void;
            on: (event: string, fn: (e: {
                error: {
                    description: string;
                };
            }) => void) => void;
        };
    }
}
async function loadCheckout() { if (window.Razorpay)
    return; await new Promise<void>((resolve, reject) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = () => resolve(); s.onerror = () => reject(new Error('Could not load payment checkout')); document.head.appendChild(s); }); }
export default function Checkout() {
    const { items, setItems } = useCart(), { user } = useAuth(), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [quote, setQuote] = useState<Quote | null>(null), [address, setAddress] = useState({ name: '', line1: '', city: '', state: '', postal_code: '', country: 'India', phone: '' });
    useEffect(()=>{setQuote(null);},[items]);
    async function pay() { if (!quote)
        return; setBusy(true); try {
        await loadCheckout();
        const r = new window.Razorpay({ key: quote.key_id, order_id: quote.razorpay_order_id, amount: quote.amount, currency: 'INR', name: quote.mode==='test'?'NambikkaiErode · TEST MODE':'NambikkaiErode', description: 'Local products through Nambikkai Erode', prefill: { email: user?.email, name: address.name, contact: address.phone }, modal: { ondismiss: () => setBusy(false) }, handler: async (response: RazorpayResult) => { try {
                const result = await invoke<{
                    paid: boolean;
                }>('verify-payment', { ...response, order_id: quote.id });
                if (result.paid) {
                    setItems([]);setQuote(null);
                    setMessage('Payment captured. Track your order in Account.');
                }
                else
                    setMessage('Payment is being confirmed. Check your order in Account.');
            }
            catch (e) {
                setMessage(errorText(e));
            }
            finally {
                setBusy(false);
            } } });
        r.on('payment.failed', e => { setBusy(false); setMessage(e.error.description); });
        r.open();
    }
    catch (e) {
        setMessage(errorText(e));
        setBusy(false);
    } }
    return <Page title={tr("Checkout")}><p className="notice warning">{tr("Enter your delivery address. Review the server-confirmed total before opening Razorpay.")}</p>{!user ? <Link className="button" to="/login?next=/checkout">{tr("Sign in to continue")}</Link> : <form className="form-card narrow" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setMessage(''); try {
        setQuote(await invoke<Quote>('create-order', { items, shipping_address: address }));
    }
    catch (e) {
        setMessage(errorText(e));
    }
    finally {
        setBusy(false);
    } }}>{Object.entries(address).map(([k, v]) => <label key={k}>{k.replaceAll('_', ' ')}<input autoComplete={k==='name'?'name':k==='line1'?'address-line1':k==='postal_code'?'postal-code':k==='phone'?'tel':undefined} type={k==='phone'?'tel':'text'} pattern={k==='postal_code'?'[1-9][0-9]{5}':undefined} readOnly={k==='country'} required maxLength={k === 'line1' ? 300 : 100} value={v} onChange={e => { setAddress({ ...address, [k]: e.target.value }); setQuote(null); }}/></label>)}<button disabled={busy || !items.length}>{tr("Calculate final total")}</button>{quote && <div className="trip-summary"><p>{tr("Products:")}{money(quote.subtotal)}<br />{tr("Hub handling:")}{money(quote.handling)}<br />{tr("Shipping:")}{money(quote.shipping)}</p><p className="badge">{quote.mode==='test'?'TEST MODE · No real charge':'LIVE MODE · Real payment'}</p><h3>{tr("Total:")}{money(quote.amount / 100)}</h3><button type="button" disabled={busy} onClick={() => void pay()}>{quote.mode==='test'?'Pay with Razorpay · Test':'Pay with Razorpay'}</button></div>}{message && <p className="notice" role="status">{message}</p>}<Link to="/account">{tr("View my orders")}</Link></form>}</Page>;
}
