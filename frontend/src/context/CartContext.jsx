import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);

  const refresh = async () => {
    const res = await api.get("/cart/");
    setCart(res.data);
  };

  useEffect(() => {
    if (user?.role === "customer") refresh().catch(() => setCart(null));
    else setCart(null);
  }, [user]);

  // Every cart call returns the whole cart, with totals computed by the backend.
  const run = async (request) => {
    const res = await request;
    setCart(res.data);
    return res.data;
  };

  const value = {
    cart,
    count: cart ? cart.items.reduce((n, i) => n + i.quantity, 0) : 0,
    refresh,
    add: (food, quantity = 1) => run(api.post("/cart/items/", { food, quantity })),
    setQuantity: (itemId, quantity) => run(api.patch(`/cart/items/${itemId}/`, { quantity })),
    remove: (itemId) => run(api.delete(`/cart/items/${itemId}/`)),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
