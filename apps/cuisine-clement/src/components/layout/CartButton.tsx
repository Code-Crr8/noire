"use client";

import { useCart } from "@/providers/CartProvider";
import { ShoppingCart } from 'lucide-react';

export function CartButton() {
  const { toggleCart, totalItems } = useCart();

  return (
    <button 
      onClick={toggleCart}
      className="relative rounded-full p-2 hover:bg-white/20 transition-colors"
      aria-label="Open winkelmandje"
    >
      <ShoppingCart size={24} />

      {totalItems > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
          {totalItems}
        </span>
      )}
    </button>
  );
}