import {emptyAddress} from '../lib/customer-auth';
import {useCustomerAccess} from '../hooks/useCustomerAccess';
import {supabase} from '../lib/supabase';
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
export default function Checkout() { return <CheckoutForm key={useAuth().user?.id || "guest"}/>; }
function CheckoutForm() {
    const { items, setItems, loading, saving, error:cartError, retry } = useCart(), { user, approval } = useAuth(), {open}=useCustomerAccess(), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [paymentOpen,setPaymentOpen]=useState(false), [quote, setQuote] = useState<Quote | null>(null), [address, setAddress] = useState({ name: '', line1: '', city: '', state: '', postal_code: '', country: 'India', phone: '' });
    useEffect(()=>{setQuote(null);},[items]);
    useEffect(()=>{if(!user)open('order');},[user?.id]);
    useEffect(()=>{
      let live=true;setAddress(emptyAddress());setQuote(null);
      const load=()=>{if(user)supabase.from('customer_addresses').select('name,line1,city,state,postal_code,country,phone').eq('user_id',user.id).maybeSingle().then(({data})=>{if(live&&data)setAddress(data);});};
      load();window.addEventListener('nambikkai-address-saved',load);
      return()=>{live=false;window.removeEventListener('nambikkai-address-saved',load);};
    },[user?.id]);
    async function pay(paymentQuote: Quote | null = quote) { if (!paymentQuote)
        return; setBusy(true); try {
        await loadCheckout();
        const r = new window.Razorpay({ key: paymentQuote.key_id, order_id: paymentQuote.razorpay_order_id, amount: paymentQuote.amount, currency: 'INR', name: paymentQuote.mode==='test'?'THADAM · TEST MODE':'THADAM', description: 'Local products through THADAM', prefill: { email: user?.email?.endsWith('@customers.nambikkai.invalid')?undefined:user?.email, name: address.name, contact: address.phone }, modal: { ondismiss: () => {setBusy(false);setPaymentOpen(false);} }, handler: async (response: RazorpayResult) => { try {
                const result = await invoke<{
                    paid: boolean;
                }>('verify-payment', { ...response, order_id: paymentQuote.id });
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
                setBusy(false);setPaymentOpen(false);
            } } });
        r.on('payment.failed', e => { setBusy(false); setMessage(e.error.description); });
        setPaymentOpen(true);r.open();
    }
    catch (e) {
        setMessage(errorText(e));
        setBusy(false);setPaymentOpen(false);
    } }
    return <Page title={tr("Checkout")}><p className="notice warning">{tr("Enter your delivery address, then continue to Razorpay. The payment window shows the server-confirmed total before you pay.")}</p>{!user ? <button onClick={()=>open('order')}>Log in / create account to order</button> : approval!=='approved' ? <p className="notice">Your owner account must be approved before ordering.</p> : <form className="form-card narrow" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setMessage(''); try {
        if(quote){await pay(quote);return;}
        await loadCheckout();
        const {error:addressError}=await supabase.from('customer_addresses').upsert({...address,user_id:user.id});if(addressError)throw addressError;
        const createdQuote=await invoke<Quote>('create-order', { items, shipping_address: address });
        setQuote(createdQuote);await pay(createdQuote);
    }
    catch (e) {
        setMessage(errorText(e));
    }
    finally {
        setBusy(false);
    } }}>{Object.entries(address).map(([k, v]) => <label key={k}>{k.replaceAll('_', ' ')}<input autoComplete={k==='name'?'name':k==='line1'?'address-line1':k==='postal_code'?'postal-code':k==='phone'?'tel':undefined} type={k==='phone'?'tel':'text'} pattern={k==='postal_code'?'[1-9][0-9]{5}':undefined} readOnly={k==='country'} disabled={busy||paymentOpen} required maxLength={k === 'line1' ? 300 : 100} value={v} onChange={e => { setAddress({ ...address, [k]: e.target.value }); setQuote(null); }}/></label>)}{cartError&&<p role="alert">{cartError}<button type="button" onClick={retry}>Retry</button></p>}<button disabled={loading || saving || !!cartError || busy || paymentOpen || !items.length}>{busy?'Opening Razorpay…':paymentOpen?'Payment window open':'Continue to Razorpay'}</button>{quote && <div className="trip-summary"><p>{tr("Products:")}{money(quote.subtotal)}<br />{tr("Hub handling:")}{money(quote.handling)}<br />{tr("Shipping:")}{money(quote.shipping)}</p><p className="badge">{quote.mode==='test'?'TEST MODE · No real charge':'LIVE MODE · Real payment'}</p><h3>{tr("Total:")}{money(quote.amount / 100)}</h3><button type="button" disabled={busy||paymentOpen} onClick={() => void pay()}>{quote.mode==='test'?'Pay with Razorpay · Test':'Pay with Razorpay'}</button></div>}{message && <p className="notice" role="status">{message}</p>}<Link to="/account">{tr("View my orders")}</Link></form>}</Page>;
}
