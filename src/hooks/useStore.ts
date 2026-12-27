import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_DRINKS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  INITIAL_TOPPINGS,
} from '../data/seed';
import {
  CartItem,
  DrinkItem,
  Order,
  OrderStatus,
  ShopSettings,
  ToppingItem,
} from '../types';

const STORAGE_KEYS = {
  drinks: 'kaimook_drinks_v1',
  toppings: 'kaimook_toppings_v1',
  orders: 'kaimook_orders_v1',
  settings: 'kaimook_settings_v1',
  cart: 'kaimook_cart_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useStore() {
  const [drinks, setDrinks] = useState<DrinkItem[]>(() =>
    readStorage<DrinkItem[]>(STORAGE_KEYS.drinks, INITIAL_DRINKS)
  );
  const [toppings, setToppings] = useState<ToppingItem[]>(() =>
    readStorage<ToppingItem[]>(STORAGE_KEYS.toppings, INITIAL_TOPPINGS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage<Order[]>(STORAGE_KEYS.orders, INITIAL_ORDERS)
  );
  const [settings, setSettings] = useState<ShopSettings>(() =>
    readStorage<ShopSettings>(STORAGE_KEYS.settings, INITIAL_SETTINGS)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.drinks, drinks);
  }, [drinks]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.toppings, toppings);
  }, [toppings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.orders, orders);
  }, [orders]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.settings, settings);
  }, [settings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.cart, cart);
  }, [cart]);

  // Cross-tab sync so storefront & back-office stay updated across browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (!event.newValue) return;
      try {
        if (event.key === STORAGE_KEYS.drinks) setDrinks(JSON.parse(event.newValue));
        if (event.key === STORAGE_KEYS.toppings) setToppings(JSON.parse(event.newValue));
        if (event.key === STORAGE_KEYS.orders) setOrders(JSON.parse(event.newValue));
        if (event.key === STORAGE_KEYS.settings) setSettings(JSON.parse(event.newValue));
        if (event.key === STORAGE_KEYS.cart) setCart(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed cross-tab payloads
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const signature = JSON.stringify({
        drinkId: item.drinkId,
        size: item.size,
        sweetness: item.sweetness,
        iceLevel: item.iceLevel,
        toppings: item.toppings.map((t) => t.id).sort(),
        note: item.note.trim(),
      });
      const existingIndex = prev.findIndex(
        (existing) =>
          JSON.stringify({
            drinkId: existing.drinkId,
            size: existing.size,
            sweetness: existing.sweetness,
            iceLevel: existing.iceLevel,
            toppings: existing.toppings.map((t) => t.id).sort(),
            note: existing.note.trim(),
          }) === signature
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + item.quantity,
        };
        return next;
      }
      return [...prev, item];
    });
  }, []);

  const updateCartQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeCartItem = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const createOrder = useCallback(
    (payload: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Order => {
      const nextCounter = settings.orderCounter;
      const now = new Date().toISOString();
      const newOrder: Order = {
        ...payload,
        id: `KM-${nextCounter}`,
        createdAt: now,
        updatedAt: now,
      };
      setOrders((prev) => [newOrder, ...prev]);
      setSettings((prev) => ({ ...prev, orderCounter: prev.orderCounter + 1 }));
      setDrinks((prev) =>
        prev.map((drink) => {
          const orderedQty = payload.items
            .filter((i) => i.drinkId === drink.id)
            .reduce((sum, i) => sum + i.quantity, 0);
          return orderedQty > 0
            ? { ...drink, soldCount: drink.soldCount + orderedQty }
            : drink;
        })
      );
      return newOrder;
    },
    [settings.orderCounter]
  );

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus, staffNote?: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status,
              updatedAt: new Date().toISOString(),
              isPaid:
                status === OrderStatus.PREPARING ||
                status === OrderStatus.READY ||
                status === OrderStatus.COMPLETED
                  ? true
                  : order.isPaid,
              staffNote: staffNote !== undefined ? staffNote : order.staffNote,
            }
          : order
      )
    );
  }, []);

  const saveDrink = useCallback((drink: DrinkItem) => {
    setDrinks((prev) => {
      const exists = prev.some((d) => d.id === drink.id);
      if (exists) {
        return prev.map((d) => (d.id === drink.id ? drink : d));
      }
      return [drink, ...prev];
    });
  }, []);

  const deleteDrink = useCallback((drinkId: string) => {
    setDrinks((prev) => prev.filter((d) => d.id !== drinkId));
  }, []);

  const toggleDrinkAvailability = useCallback((drinkId: string) => {
    setDrinks((prev) =>
      prev.map((d) => (d.id === drinkId ? { ...d, isAvailable: !d.isAvailable } : d))
    );
  }, []);

  const saveTopping = useCallback((topping: ToppingItem) => {
    setToppings((prev) => {
      const exists = prev.some((t) => t.id === topping.id);
      if (exists) {
        return prev.map((t) => (t.id === topping.id ? topping : t));
      }
      return [...prev, topping];
    });
  }, []);

  const deleteTopping = useCallback((toppingId: string) => {
    setToppings((prev) => prev.filter((t) => t.id !== toppingId));
  }, []);

  const toggleToppingAvailability = useCallback((toppingId: string) => {
    setToppings((prev) =>
      prev.map((t) => (t.id === toppingId ? { ...t, isAvailable: !t.isAvailable } : t))
    );
  }, []);

  const updateSettings = useCallback((patch: Partial<ShopSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetDemoData = useCallback(() => {
    setDrinks(INITIAL_DRINKS);
    setToppings(INITIAL_TOPPINGS);
    setOrders(INITIAL_ORDERS);
    setSettings(INITIAL_SETTINGS);
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return {
    drinks,
    toppings,
    orders,
    settings,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
    createOrder,
    updateOrderStatus,
    saveDrink,
    deleteDrink,
    toggleDrinkAvailability,
    saveTopping,
    deleteTopping,
    toggleToppingAvailability,
    updateSettings,
    resetDemoData,
  };
}
