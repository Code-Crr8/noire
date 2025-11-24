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
    // New Fields from API
    sku?: string;
    stock?: number;
  };
}

export function AddToCartControl({ product }: AddToCartProps) {
  const [qty, setQty] = useState(1);
  const { addToCart } = useCart();

  // Logic: If stock is 0 or undefined, assume out of stock (unless you have a 'backorder' flag)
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
  stock: product.stock || 99, // <--- PASS STOCK HERE (Default to 99 if unlimited)
});
  };

  if (isOutOfStock) {
    return (
      <div className="p-6 rounded-xl mb-10 border bg-gray-50" style={{ borderColor: 'var(--outline)' }}>
        <div className="flex items-center justify-center gap-2 text-red-600 font-bold">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
          <span>Helaas, dit product is uitverkocht.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-xl mb-10 border"
         style={{ borderColor: 'var(--outline)', backgroundColor: 'var(--surface)' }}>
      
      <div className="flex gap-4">
        <input 
          type="number" 
          min="1" 
          // Prevent selecting more than available stock
          max={product.stock} 
          value={qty}
          onChange={(e) => setQty(Math.min(product.stock || 99, Math.max(1, parseInt(e.target.value))))}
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
      {product.stock && product.stock < 10 && (
        <p className="text-xs text-orange-600 mt-2 text-center font-medium">
          Nog maar {product.stock} stuks op voorraad!
        </p>
      )}
    </div>
  );
}