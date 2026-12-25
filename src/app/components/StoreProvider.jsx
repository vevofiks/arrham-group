"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { CURRENCIES, formatFromBhd } from "@/lib/storeConstants";

const CART_KEY = "arrham_films_cart_v1";
const CURRENCY_KEY = "arrham_store_currency_v1";

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [currency, setCurrencyState] = useState("BHD");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedCurrency = localStorage.getItem(CURRENCY_KEY);
      if (savedCurrency && CURRENCIES[savedCurrency]) {
        setCurrencyState(savedCurrency);
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart, hydrated]);

  const setCurrency = (code) => {
    if (!CURRENCIES[code]) return;
    setCurrencyState(code);
    try {
      localStorage.setItem(CURRENCY_KEY, code);
    } catch {
      // ignore
    }
  };

  const makeKey = (item) =>
    `${item.productId}::${item.variantLabel || "Standard"}::${item.fulfillmentMode || "product"}`;

  const addToCart = (newItem) => {
    const qty = Math.max(1, Number(newItem.quantity || 1));
    const key = makeKey(newItem);
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.key === key);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(50, next[idx].quantity + qty),
        };
        return next;
      }
      return [...prev, { ...newItem, key, quantity: qty }];
    });
  };

  const updateQuantity = (key, quantity) => {
    const nextQty = Math.floor(Number(quantity));
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: Math.min(50, nextQty) } : item))
    );
  };

  const removeFromCart = (key) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => setCart([]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart]
  );

  const subtotalBhd = useMemo(
    () =>
      Number(
        cart
          .reduce((sum, item) => sum + Number(item.unitPriceBhd || 0) * Number(item.quantity || 0), 0)
          .toFixed(3)
      ),
    [cart]
  );

  const value = useMemo(
    () => ({
      cart,
      hydrated,
      currency,
      setCurrency,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      cartCount,
      subtotalBhd,
      formatPrice: (amountBhd) => formatFromBhd(amountBhd, currency),
    }),
    [cart, hydrated, currency, cartCount, subtotalBhd]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    return {
      cart: [],
      hydrated: false,
      currency: "BHD",
      setCurrency: () => {},
      addToCart: () => {},
      updateQuantity: () => {},
      removeFromCart: () => {},
      clearCart: () => {},
      cartCount: 0,
      subtotalBhd: 0,
      formatPrice: (amountBhd) => formatFromBhd(amountBhd, "BHD"),
    };
  }
  return ctx;
}
