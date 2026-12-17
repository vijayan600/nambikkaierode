import { createContext, useContext } from 'react';
export type CartLine = { product_id: string; qty: number };
export const CartContext = createContext<{ loading?:boolean; saving?:boolean; error?:string; retry?:()=>void; items: CartLine[]; setItems: (items: CartLine[]) => void; add: (id: string) => void }>({ items: [], setItems: () => {}, add: () => {} });
export const useCart = () => useContext(CartContext);
