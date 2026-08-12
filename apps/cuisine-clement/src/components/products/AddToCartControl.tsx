"use client";

import { useState } from 'react';
import { useCart } from '@/providers/CartProvider';
import { gtagEvent } from '@/components/analytics/gtag';

interface AddToCartProps {
  product: {
    id: number;
    name: string;
    price: number;
    slug: string;
    image?: string;
    sku?: string;
    stock?: number;
  };
}

export function AddToCartControl({ product }: AddToCartProps) {
  const [qty, setQty] = useState(1);
  const { addToCart } = useCart();

  const isOutOfStock = (product.stock ?? 0) <= 0;

  const handleAdd = () => {
    if (isOutOfStock) return;

    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      slug: product.slug,
      image: product.image,
      quantity: qty,
      sku: product.sku || '',
      stock: product.stock || 99,
    });

    // Analytics: send add_to_cart event
    try {
      gtagEvent('add_to_cart', {
        currency: 'EUR',
        value: product.price * qty,
        items: [{ item_id: String(product.id), item_name: product.name, price: product.price, quantity: qty }]
      })
    } catch (e) {
      console.error('Failed to send add_to_cart event', e)
    }
  };

  // --- 1. OUT OF STOCK VIEW (M3 Error State) ---
  if (isOutOfStock) {
    return (
      <div 
        className="p-6 rounded-2xl mb-10 border transition-colors" 
        style={{ 
          borderColor: 'var(--md-sys-color-error)', 
          backgroundColor: 'var(--md-sys-color-error-container)' 
        }}
      >
        <div className="flex items-center justify-center gap-2 font-bold" style={{ color: 'var(--md-sys-color-on-error-container)' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
          <span>Helaas, dit product is uitverkocht.</span>
        </div>
      </div>
    );
  }

  // --- 2. ACTIVE ADD TO CART VIEW ---
  return (
    <div 
      className="p-6 rounded-2xl mb-10 border transition-colors"
      style={{ 
        borderColor: 'var(--md-sys-color-outline-variant)', 
        backgroundColor: 'var(--md-sys-color-surface-container)' 
      }}
    >
      <div className="flex gap-4">
        {/* Quantity Input */}
        <input 
          type="number" 
          min="1" 
          max={product.stock} 
          value={qty}
          onChange={(e) => setQty(Math.min(product.stock || 99, Math.max(1, parseInt(e.target.value))))}
          className="w-20 text-center rounded-full border focus:outline-none font-medium transition-all"
          style={{ 
            borderColor: 'var(--md-sys-color-outline)', 
            backgroundColor: 'var(--md-sys-color-surface)',
            color: 'var(--md-sys-color-on-surface)'
          }}
        />

        {/* Add Button */}
        <button 
          onClick={handleAdd}
          className="flex-1 py-3 px-6 rounded-full font-bold transition-all hover:shadow-lg active:scale-95"
          style={{ 
            backgroundColor: 'var(--md-sys-color-primary)', 
            color: 'var(--md-sys-color-on-primary)' 
          }}
        >
          In winkelwagen
        </button>
      </div>

      {/* Low Stock Warning */}
      {product.stock && product.stock < 10 && (
        <p className="text-xs mt-3 text-center font-bold uppercase tracking-wider" 
           style={{ color: 'var(--md-sys-color-tertiary)' }}>
          Nog maar {product.stock} stuks op voorraad!
        </p>
      )}
    </div>
  );
}