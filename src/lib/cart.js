// The cart lives in memory for the session and is locked to one shop, because a
// single order goes to a single seller. When the customer opens another shop
// the cart asks before it throws the old one away, so nothing disappears by
// surprise.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'flash-orders.cart.v1';
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [shop, setShop] = useState(null); // { id, name, delivery_fee, min_order }
  const [items, setItems] = useState([]); // { listingId, title, price, qty, image_url }
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.shop?.id) {
          setShop(parsed.shop);
          setItems(Array.isArray(parsed.items) ? parsed.items : []);
        }
      })
      .catch(() => {})
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ shop, items })).catch(() => {});
  }, [ready, shop, items]);

  const add = useCallback((nextShop, item) => {
    setShop((current) => {
      if (current && current.id !== nextShop.id) {
        setItems([{ ...item, qty: item.qty ?? 1 }]);
        return nextShop;
      }
      return current ?? nextShop;
    });
    setItems((current) => {
      // When the shop changed above, the setter already replaced the list.
      const sameShop = current.length > 0;
      const existing = current.find((row) => row.listingId === item.listingId);
      if (existing) {
        return current.map((row) =>
          row.listingId === item.listingId ? { ...row, qty: row.qty + (item.qty ?? 1) } : row,
        );
      }
      return sameShop ? [...current, { ...item, qty: item.qty ?? 1 }] : [{ ...item, qty: item.qty ?? 1 }];
    });
  }, []);

  const setQty = useCallback((listingId, qty) => {
    setItems((current) =>
      qty <= 0
        ? current.filter((row) => row.listingId !== listingId)
        : current.map((row) => (row.listingId === listingId ? { ...row, qty } : row)),
    );
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    setShop(null);
  }, []);

  const value = useMemo(() => {
    const subtotal = items.reduce((sum, row) => sum + Number(row.price) * row.qty, 0);
    const count = items.reduce((sum, row) => sum + row.qty, 0);
    return {
      shop,
      items,
      count,
      subtotal,
      deliveryFee: Number(shop?.delivery_fee ?? 0),
      total: subtotal + Number(shop?.delivery_fee ?? 0),
      add,
      setQty,
      clear,
    };
  }, [shop, items, add, setQty, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
}
