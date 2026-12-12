import {Link} from 'react-router-dom';
import { t as tr } from 'i18next';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { useRows } from '../../hooks/usePlaces';
import { supabase } from '../../lib/supabase';
import type { Seller, Product } from '../../types';
import { Page, Status, errorText } from '../../components/ui';
export default function SellerDashboard() {
    const { user } = useAuth(), q = useRows<Seller>('sellers', { owner_id: user!.id }), client = useQueryClient(), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [name, setName] = useState(''), [address, setAddress] = useState(''), [selected, setSelected] = useState<Product | null>(null), products = useRows<Product>('products');
    const shop = q.data?.[0];
    async function register() { setBusy(true); try {
        const { error } = await supabase.from('sellers').insert({ business_name: name, address, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + crypto.randomUUID().slice(0, 8), owner_id: user!.id, status: 'pending', seller_type: 'shop' });
        if (error)
            throw error;
        await client.invalidateQueries({ queryKey: ['sellers'] });
        setMessage('Shop submitted for admin review.');
    }
    catch (e) {
        setMessage(errorText(e));
    }
    finally {
        setBusy(false);
    } }
    return <Page title={tr("Seller workspace")}><Status loading={q.isPending} error={q.error}/>{!shop && !q.isPending ? <form className="form-card" onSubmit={e => { e.preventDefault(); void register(); }}><h2>{tr("Register your shop")}</h2><label>{tr("Business name")}<input required value={name} onChange={e => setName(e.target.value)}/></label><label>{tr("Address")}<textarea required value={address} onChange={e => setAddress(e.target.value)}/></label><button disabled={busy}>{tr("Submit for verification")}</button></form> : shop && <><h2>{shop.business_name}</h2><Link className="button" to={'/s/'+shop.slug+'/manage'}>Manage shop details & products</Link><p className="badge">{shop.status}</p><p>{tr("Ask the admin to verify your GI Authorized User number against the registry.")}</p><form key={selected?.id || 'new'} className="form-card" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try {
        const f = new FormData(e.currentTarget);
        const price = Number(f.get('price')), stock = Number(f.get('stock'));
        if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0)
            throw new Error('Enter a positive price and valid stock.');
        const payload = { seller_id: shop.id, name: String(f.get('name')), description: String(f.get('description')), price, stock, unit: String(f.get('unit')), images: String(f.get('image') || '') ? [String(f.get('image'))] : [], active: f.get('active') === 'on', price_updated_at: new Date().toISOString() };
        const { error } = selected ? await supabase.from('products').update(payload).eq('id', selected.id).eq('seller_id', shop.id) : await supabase.from('products').insert(payload);
        if (error)
            throw error;
        setSelected(null);
        await client.invalidateQueries({ queryKey: ['products'] });
        setMessage('Product saved.');
    }
    catch (e) {
        setMessage(errorText(e));
    }
    finally {
        setBusy(false);
    } }}><h3>{selected ? 'Edit product' : 'Add product'}</h3><label>{tr("Name")}<input name="name" required defaultValue={selected?.name}/></label><label>{tr("Description")}<textarea name="description" defaultValue={selected?.description || ''}/></label><div className="form-row"><label>{tr("Price (INR)")}<input name="price" type="number" min=".01" step=".01" required defaultValue={selected?.price || ''}/></label><label>{tr("Stock")}<input name="stock" type="number" min="0" step="1" required defaultValue={selected?.stock || 0}/></label></div><label>{tr("Unit")}<input name="unit" required defaultValue={selected?.unit || ''}/></label><label>{tr("Photo URL")}<input name="image" type="url" defaultValue={selected?.images?.[0] || ''}/></label><label className="check"><input name="active" type="checkbox" defaultChecked={selected?.active ?? true}/>{tr("Active listing")}</label><button disabled={busy}>{tr("Save product")}</button>{selected && <button type="button" className="secondary" onClick={() => setSelected(null)}>{tr("Cancel edit")}</button>}</form><div className="list">{products.data?.filter(p => p.seller_id === shop.id).map(p => <div className="list-row" key={p.id}><span>{p.name}</span><button className="secondary" onClick={() => setSelected(p)}>{tr("Edit")}</button></div>)}</div></>}{message && <p className="notice" role="status">{message}</p>}</Page>;
}
