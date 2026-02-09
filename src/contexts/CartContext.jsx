// src/contexts/CartContext.jsx
import React, { createContext, useState, useContext } from "react";

const CartContext = createContext({
  items: [],
  addItem: (item) => {},
  removeItem: (id) => {},
  clear: () => {},
});

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]); // items: { id, name, price, currency, qty }

  const addItem = (item) => {
    setItems((prev) => {
      const found = prev.find((p) => p.id === item.id);
      if (found) {
        // increase qty
        return prev.map((p) =>
          p.id === item.id ? { ...p, qty: (p.qty || 1) + (item.qty || 1) } : p
        );
      }
      return [...prev, { ...item, qty: item.qty || 1 }];
    });
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((p) => p.id !== id));
  };

  const clear = () => setItems([]);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, clear }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
