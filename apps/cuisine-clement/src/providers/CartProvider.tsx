"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CartItem {
  id: number;
  name: string;
  price: number;
  image?: string;
  slug: string;
  quantity: number;
  sku: string; 
  stock: number;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: CartItem) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, delta: number) => void;
  syncStock: (id: number, realStock: number) => void;
  
  // --- NEW: Added clearCart to Interface ---
  clearCart: () => void; 
  // ----------------------------------------
  
  totalItems: number;
  cartTotal: number;
  isCartOpen: boolean;
  toggleCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem('cuisine_cart');
    if (savedCart) {
      try { setItems(JSON.parse(savedCart)); } catch (e) {}
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) localStorage.setItem('cuisine_cart', JSON.stringify(items));
  }, [items, isLoaded]);

  const addToCart = (product: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const newQty = existing.quantity + product.quantity;
        if (newQty > existing.stock) return prev; 
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prev, product];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id: number, delta: number) => {
    setItems((prev) => prev.map((item) => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        if (newQty < 1) return item; 
        if (newQty > item.stock) return item;
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const syncStock = (id: number, realStock: number) => {
    setItems((prev) => prev.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          stock: realStock,
          quantity: item.quantity > realStock ? realStock : item.quantity 
        };
      }
      return item;
    }));
  };

  const removeFromCart = (id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // --- NEW: Implementation of clearCart ---
  const clearCart = () => {
    setItems([]); 
    localStorage.removeItem('cuisine_cart'); // Use your specific key
  };
  // ----------------------------------------

  const toggleCart = () => setIsCartOpen(!isCartOpen);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{ 
      items, 
      addToCart, 
      removeFromCart, 
      updateQuantity, 
      syncStock, 
      clearCart, // Pass it here
      totalItems, 
      cartTotal, 
      isCartOpen, 
      toggleCart 
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
};