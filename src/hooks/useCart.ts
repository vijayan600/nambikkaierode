import { createContext, useContext } from 'react';
export type CartLine = { product_id: string; qty: number };
export const CartContext = createContext<{ items: CartLine[]; setItems: (items: CartLine[]) => void; add: (id: string) => void }>({ items: [], setItems: () => {}, add: () => {} });
export const useCart = () => useContext(CartContext);
