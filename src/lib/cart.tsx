import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type CartItem = { product_id: string; name: string; price: number; qty: number; image_url?: string | null };
type Ctx = {
  items: CartItem[];
  add: (i: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  total: number;
  count: number;
};
const CartCtx = createContext<Ctx | null>(null);
const KEY = "ndo-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { /* ignore */ }
  }, []);
  const save = (next: CartItem[]) => { setItems(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  const value: Ctx = {
    items,
    add: (i, qty = 1) => {
      const ex = items.find((x) => x.product_id === i.product_id);
      save(ex ? items.map((x) => (x.product_id === i.product_id ? { ...x, qty: x.qty + qty } : x)) : [...items, { ...i, qty }]);
    },
    setQty: (id, qty) => save(items.map((x) => (x.product_id === id ? { ...x, qty: Math.max(1, qty) } : x))),
    remove: (id) => save(items.filter((x) => x.product_id !== id)),
    clear: () => save([]),
    total: items.reduce((s, x) => s + x.price * x.qty, 0),
    count: items.reduce((s, x) => s + x.qty, 0),
  };
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
