"use client";

import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { OrdersModal } from './OrdersModal';
import { useCart } from '@/providers/CartProvider';
import PurchaseTracker from '@/components/analytics/PurchaseTracker';

export function OrderSuccessManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false);
  const [guestSessionId, setGuestSessionId] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const { clearCart } = useCart();
  
  // 🛑 FIX: Use a Ref to track if we already processed this URL
  // Refs do not trigger re-renders when changed.
  const hasProcessed = useRef(false);

  useEffect(() => {
    const successParam = searchParams.get('payment_success');
    const cancelParam = searchParams.get('payment_canceled');
    const sessionIdParam = searchParams.get('session_id');

    // If we already handled this page load, stop immediately.
    if (hasProcessed.current) return;

    // 1. SUCCESS FLOW
    if (successParam === 'true') {
      console.log("💰 Processing Payment Success...");
      hasProcessed.current = true; // Mark as done immediately

      setIsOpen(true);
      setIsSuccess(true);
      setIsCancelled(false);
      
      if (sessionIdParam) {
        setGuestSessionId(sessionIdParam);
      }

      // Clear the cart
      clearCart();
      
      // Clean URL (Remove params)
      const newUrl = window.location.pathname;
      window.history.replaceState(null, '', newUrl);
    }
    
    // 2. CANCEL FLOW
    else if (cancelParam === 'true') {
      console.log("🛑 Processing Payment Cancel...");
      hasProcessed.current = true; // Mark as done immediately

      setIsOpen(true);
      setIsSuccess(false);
      setIsCancelled(true);
      
      // Clean URL
      const newUrl = window.location.pathname;
      window.history.replaceState(null, '', newUrl);
    }

  }, [searchParams, clearCart]);

  return (
    <>
      <PurchaseTracker />
      <OrdersModal 
        isOpen={isOpen} 
        onClose={() => setIsOpen(false)} 
        isSuccess={isSuccess}
        isCancelled={isCancelled}
        guestSessionId={guestSessionId}
      />
    </>
  );
}