"use client";

import { useCart } from "@/providers/CartProvider";
import { useEffect, useState } from "react";

export function CartDrawer() {
  const { isCartOpen, toggleCart, items, removeFromCart, addToCart, cartTotal } = useCart();
  const [isVisible, setIsVisible] = useState(false);

  // Handle animation state delay
  useEffect(() => {
    if (isCartOpen) setIsVisible(true);
    else setTimeout(() => setIsVisible(false), 300);
  }, [isCartOpen]);

  if (!isVisible && !isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      
      {/* 1. Backdrop (Darkens the rest of the site) */}
      <div 
        className={`fixed inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-300 ${isCartOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={toggleCart}
      />

      {/* 2. The Drawer Panel */}
      <div 
        className={`relative w-full max-w-md h-full shadow-2xl transform transition-transform duration-300 ease-in-out ${isCartOpen ? 'translate-x-0' : 'translate-x-full'}`}
        style={{ backgroundColor: 'var(--surface)', color: 'var(--on-surface)' }}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--outline-variant)' }}>
          <h2 className="text-xl font-serif font-bold">Winkelmandje</h2>
          <button 
            onClick={toggleCart}
            className="p-2 rounded-full hover:bg-black/5 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        {/* Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 h-[calc(100vh-200px)]">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center opacity-60 space-y-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
              <p>Je winkelmandje is nog leeg.</p>
              <button onClick={toggleCart} className="text-sm font-bold underline">Verder winkelen</button>
            </div>
          ) : (
            <ul className="space-y-6">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4">
                  
                  {/* Image */}
                  <div className="w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 border" style={{ borderColor: 'var(--outline-variant)' }}>
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs opacity-50">No Img</div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold leading-tight">{item.name}</h3>
                      <p className="text-sm opacity-70 mt-1">€{item.price.toFixed(2)}</p>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-3 rounded-md px-2 py-1" style={{ backgroundColor: 'var(--surface-variant)' }}>
                        <button 
                          onClick={() => addToCart({ ...item, quantity: -1 })}
                          className="w-6 h-6 flex items-center justify-center text-lg leading-none hover:opacity-70"
                          disabled={item.quantity <= 1}
                        >-</button>
                        <span className="text-sm font-medium w-4 text-center">{item.quantity}</span>
                        <button 
                          onClick={() => addToCart({ ...item, quantity: 1 })}
                          className="w-6 h-6 flex items-center justify-center text-lg leading-none hover:opacity-70"
                        >+</button>
                      </div>
                      
                      <button 
                        onClick={() => removeFromCart(item.id)}
                        className="text-xs font-medium opacity-50 hover:text-red-600 hover:opacity-100 underline decoration-1 underline-offset-2"
                      >
                        Verwijderen
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer (Checkout) */}
        {items.length > 0 && (
          <div className="absolute bottom-0 left-0 w-full p-6 border-t bg-[var(--surface)]" style={{ borderColor: 'var(--outline-variant)' }}>
            <div className="flex justify-between items-center mb-4 text-lg font-bold">
              <span>Totaal</span>
              <span>€{cartTotal.toFixed(2)}</span>
            </div>
            <button 
              className="w-full py-3.5 rounded-lg font-bold text-lg transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
            >
              Afrekenen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}