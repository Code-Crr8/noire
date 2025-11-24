"use client";

import { useCart } from "@/providers/CartProvider";
import { useEffect, useState } from "react";

export function CheckoutSummary() {
  const { items, cartTotal, syncStock } = useCart(); 
  const [isLoaded, setIsLoaded] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const handlePayment = async () => {
    setIsValidating(true);

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
      
      // FIX: Updated path to /validation
      const res = await fetch(`${baseUrl}/api/store/checkout/validation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }) 
      });

      if (!res.ok) {
        throw new Error(`Server Error: ${res.status}`);
      }

      const result = await res.json();

         if (!result.valid) {
        
        // 1. AUTO-CORRECT THE CART
        if (result.adjustments && Array.isArray(result.adjustments)) {
          result.adjustments.forEach((adj: any) => {
            // Updates the cart state immediately
            syncStock(adj.id, adj.newStock);
          });
        }

        // 2. Tell the user
        alert(`⚠️ ${result.errors[0]}\n\nWe hebben je winkelmandje automatisch aangepast.`);
        
        setIsValidating(false);
        return;
      }

      alert("✅ Voorraad gereserveerd! Doorsturen naar betaling...");
      
    } catch (e) {
      console.error(e);
      alert("Er ging iets mis.");
      setIsValidating(false);
    }
  };

  if (!isLoaded) return <div className="p-4 opacity-50">Laden...</div>;

  if (items.length === 0) {
    return <p className="opacity-60">Je winkelmandje is leeg.</p>;
  }

  return (
    <div>
      {/* Item List */}
      <div className="space-y-4 mb-6 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
        {items.map((item) => (
          <div key={item.id} className="flex justify-between items-center text-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded bg-gray-100 overflow-hidden border" style={{ borderColor: 'var(--outline-variant)' }}>
                {item.image && <img src={item.image} className="w-full h-full object-cover" />}
              </div>
              <div>
                <span className="font-bold block">{item.name}</span>
                <span className="text-xs opacity-60">Aantal: {item.quantity}</span>
              </div>
            </div>
            <span className="font-medium">€{(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="border-t pt-4 space-y-2" style={{ borderColor: 'var(--outline-variant)' }}>
        <div className="flex justify-between text-sm opacity-70">
          <span>Subtotaal</span>
          <span>€{cartTotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm opacity-70">
          <span>Levering</span>
          <span>Gratis</span>
        </div>
        <div className="flex justify-between text-xl font-bold mt-4 pt-4 border-t" style={{ borderColor: 'var(--outline-variant)' }}>
          <span>Totaal</span>
          <span style={{ color: 'var(--primary)' }}>€{cartTotal.toFixed(2)}</span>
        </div>
      </div>

      {/* Action Button */}
      <button 
        onClick={handlePayment}
        disabled={isValidating}
        className="w-full mt-8 py-4 rounded-lg font-bold text-lg transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
      >
        {isValidating ? 'Voorraad controleren...' : 'Betalen & Bestellen'}
      </button>
    </div>
  );
}