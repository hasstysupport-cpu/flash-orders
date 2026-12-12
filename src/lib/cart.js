// The cart lives in memory for the session and is locked to one shop, because a
// single order goes to a single seller. Opening another shop replaces the cart
// instead of silently mixing two shops' items into one order.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'flash-orders.cart.v1';
const EMPTY = { shop: null, items: [], promo: null };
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
          setCart({
            shop: parsed.shop,
            items: Array.isArray(parsed.items) ? parsed.items : [],
            promo: parsed.promo || null,
          });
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
        promo: sameShop ? current.promo : null,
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
      return items.length ? { shop: current.shop, items, promo: current.promo } : EMPTY;
    });
  }, []);

  const clear = useCallback(() => setCart(EMPTY), []);

  // A code is validated against the database by the caller and only the result
  // lands here, so the cart never invents a discount.
  const setPromo = useCallback((promo) => {
    setCart((current) => ({ ...current, promo: promo || null }));
  }, []);

  const value = useMemo(() => {
    const subtotal = cart.items.reduce((sum, row) => sum + Number(row.price) * row.qty, 0);
    const count = cart.items.reduce((sum, row) => sum + row.qty, 0);
    const deliveryFee = Number(cart.shop?.delivery_fee ?? 0);
    // A percentage code is recalculated against the cart as it stands, not
    // against the subtotal it was checked at: adding a line must not quietly
    // shrink the saving the customer was shown.
    const rawDiscount = cart.promo
      ? cart.promo.kind === 'percent'
        ? Math.round((subtotal * Number(cart.promo.value || 0)) / 100)
        : Number(cart.promo.value ?? cart.promo.discount ?? 0)
      : 0;
    const discount = Math.min(Math.max(0, rawDiscount), subtotal);
    return {
      shop: cart.shop,
      items: cart.items,
      count,
      subtotal,
      deliveryFee,
      promo: cart.promo,
      discount,
      total: Math.max(0, subtotal + deliveryFee - discount),
      add,
      setQty,
      setPromo,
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
