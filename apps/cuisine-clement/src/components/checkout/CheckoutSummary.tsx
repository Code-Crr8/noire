"use client";

import { useCart } from "@/providers/CartProvider";
import { useAuth } from "@/providers/AuthProvider"; // 1. Import Auth
import { useEffect, useState } from "react";

export function CheckoutSummary() {
  const { items, cartTotal, syncStock } = useCart();
  const { user } = useAuth(); // 2. Get the logged-in user
  
  const [isLoaded, setIsLoaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
      
      // ---------------------------------------------------------
      // STEP 1: Validate Stock
      // ---------------------------------------------------------
      const validationRes = await fetch(`${baseUrl}/api/store/checkout/validation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }) 
      });

      if (!validationRes.ok) throw new Error(`Validation Error: ${validationRes.status}`);

      const validationResult = await validationRes.json();

      if (!validationResult.valid) {
        if (validationResult.adjustments && Array.isArray(validationResult.adjustments)) {
          validationResult.adjustments.forEach((adj: any) => {
            syncStock(adj.id, adj.newStock);
          });
        }
        alert(`⚠️ ${validationResult.errors[0]}\n\nWe hebben je winkelmandje automatisch aangepast.`);
        setIsProcessing(false);
        return; 
      }

      // ---------------------------------------------------------
      // STEP 2: Create Stripe Session
      // ---------------------------------------------------------
      
      const stripeItems = items.map((item) => ({
        id: item.id,
        quantity: item.quantity
      }));

      const stripeRes = await fetch(`${baseUrl}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          items: stripeItems,
          successUrl: `${window.location.origin}/success`, // (Note: Backend actually handles the redirect logic now)
          cancelUrl: `${window.location.origin}/cart`, 
          
          // 3. SEND USER EMAIL (If logged in)
          // If user is null, send undefined. Stripe will ask the user to type it manually.
          customerEmail: user?.email || undefined 
        })
      });

      if (!stripeRes.ok) {
        const errData = await stripeRes.json();
        throw new Error(errData.error || "Stripe initiation failed");
      }

      const stripeData = await stripeRes.json();

      if (stripeData.url) {
        // ---------------------------------------------------------
        // STEP 3: Redirect to Stripe
        // ---------------------------------------------------------
        window.location.href = stripeData.url;
      } else {
        throw new Error("No payment URL received from Stripe");
      }

    } catch (e: any) {
      console.error(e);
      alert(`Er ging iets mis: ${e.message}`);
      setIsProcessing(false);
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
                {item.image && <img src={item.image} className="w-full h-full object-cover" alt={item.name} />}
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
        disabled={isProcessing}
        className="w-full mt-8 py-4 rounded-lg font-bold text-lg transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
      >
        {isProcessing ? 'Verwerken...' : 'Betalen & Bestellen'}
      </button>
    </div>
  );
}