// The cart lives in memory for the session and is locked to one shop, because a
// single order goes to a single seller. Opening another shop replaces the cart
// instead of silently mixing two shops' items into one order.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'flash-orders.cart.v1';
const EMPTY = { shop: null, items: [] };
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.shop?.id) {
          setCart({ shop: parsed.shop, items: Array.isArray(parsed.items) ? parsed.items : [] });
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
    AsyncStorage.setItem(KEY, JSON.stringify(cart)).catch(() => {});
  }, [ready, cart]);

  // One updater for the whole cart, so switching shops and adding the item
  // happen in the same step and can never interleave.
  const add = useCallback((shop, item) => {
    setCart((current) => {
      const sameShop = current.shop?.id === shop.id;
      const items = sameShop ? current.items : [];
      const existing = items.find((row) => row.listingId === item.listingId);

      return {
        shop,
        items: existing
          ? items.map((row) =>
              row.listingId === item.listingId ? { ...row, qty: row.qty + (item.qty ?? 1) } : row,
            )
          : [...items, { ...item, qty: item.qty ?? 1 }],
      };
    });
  }, []);

  const setQty = useCallback((listingId, qty) => {
    setCart((current) => {
      const items =
        qty <= 0
          ? current.items.filter((row) => row.listingId !== listingId)
          : current.items.map((row) => (row.listingId === listingId ? { ...row, qty } : row));
      return items.length ? { shop: current.shop, items } : EMPTY;
    });
  }, []);

  const clear = useCallback(() => setCart(EMPTY), []);

  const value = useMemo(() => {
    const subtotal = cart.items.reduce((sum, row) => sum + Number(row.price) * row.qty, 0);
    const count = cart.items.reduce((sum, row) => sum + row.qty, 0);
    return {
      shop: cart.shop,
      items: cart.items,
      count,
      subtotal,
      deliveryFee: Number(cart.shop?.delivery_fee ?? 0),
      total: subtotal + Number(cart.shop?.delivery_fee ?? 0),
      add,
      setQty,
      clear,
    };
  }, [cart, add, setQty, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
}
