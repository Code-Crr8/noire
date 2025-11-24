"use client";

import { useState } from 'react';
import { useCart } from '@/providers/CartProvider';

interface AddToCartProps {
  product: {
    id: number;
    name: string;
    price: number;
    slug: string;
    image?: string;
  };
}

export function AddToCartControl({ product }: AddToCartProps) {
  const [qty, setQty] = useState(1);
  const { addToCart } = useCart();

  const handleAdd = () => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      slug: product.slug,
      image: product.image,
      quantity: qty,
    });
  };

  return (
    <div className="p-6 rounded-xl mb-10 border"
         style={{ borderColor: 'var(--outline)', backgroundColor: 'var(--surface)' }}>
      
      <div className="flex gap-4">
        <input 
          type="number" 
          min="1" 
          value={qty}
          onChange={(e) => setQty(Math.max(1, parseInt(e.target.value)))}
          className="w-20 text-center rounded-lg border focus:outline-none focus:border-[var(--primary)] font-medium"
          style={{ 
            borderColor: 'var(--outline)', 
            backgroundColor: 'transparent',
            color: 'var(--on-surface)'
          }}
        />
        <button 
          onClick={handleAdd}
          className="flex-1 py-3 rounded-lg font-bold transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
        >
          In winkelwagen
        </button>
      </div>
    </div>
  );
}