import { t as tr } from 'i18next';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRows } from '../../hooks/usePlaces';
import { invoke } from '../../lib/supabase';
import type { Product } from '../../types';
import { Status, errorText } from '../ui';
export default function OwnerProducts({ sellerId, token }: {
    sellerId: string;
    token: string;
}) { const q = useRows<Product>('products', { seller_id: sellerId }), [selected, setSelected] = useState<Product | null>(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), client = useQueryClient(); return <section><h2>{tr("Shop products and prices")}</h2><Status error={q.error}/><div className="list">{q.data?.map(p => <div className="list-row" key={p.id}><span>{p.name}</span><button onClick={() => setSelected(p)} className="secondary">{tr("Edit")}</button></div>)}</div><form key={selected?.id || 'new'} className="form-card" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try {
    const f = new FormData(e.currentTarget), image = String(f.get('image') || '');
    await invoke('update-place', { token, subject_type: 'seller', subject_id: sellerId, action: 'product', product_id: selected?.id || null, changes: { name: String(f.get('name')), description: String(f.get('description')), price: Number(f.get('price')), stock: Number(f.get('stock')), unit: String(f.get('unit')), images: image ? [image] : [], active: f.get('active') === 'on' } });
    setSelected(null);
    await client.invalidateQueries({ queryKey: ['products'] });
    setMessage('Product saved.');
}
catch (e) {
    setMessage(errorText(e));
}
finally {
    setBusy(false);
} }}><h3>{selected ? 'Edit product' : 'Add product'}</h3><label>{tr("Name")}<input name="name" required defaultValue={selected?.name}/></label><label>{tr("Description")}<textarea name="description" defaultValue={selected?.description || ''}/></label><div className="form-row"><label>{tr("Price (INR)")}<input name="price" type="number" min=".01" step=".01" required defaultValue={selected?.price || ''}/></label><label>{tr("Stock")}<input name="stock" type="number" min="0" step="1" required defaultValue={selected?.stock || 0}/></label></div><label>{tr("Unit")}<input name="unit" required defaultValue={selected?.unit || ''}/></label><label>{tr("Photo URL")}<input type="url" name="image" defaultValue={selected?.images?.[0] || ''}/></label><label className="check"><input name="active" type="checkbox" defaultChecked={selected?.active ?? true}/>{tr("Active listing")}</label><button disabled={busy}>{tr("Save product")}</button>{selected && <button type="button" className="secondary" onClick={() => setSelected(null)}>{tr("Cancel edit")}</button>}{message && <p role="status" className="notice">{message}</p>}</form></section>; }
