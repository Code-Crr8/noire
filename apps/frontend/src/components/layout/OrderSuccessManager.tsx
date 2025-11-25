"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { OrdersModal } from '@/components/layout/OrdersModal'; // Adjust path
import { useCart } from '@/providers/CartProvider';

export function OrderSuccessManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false); // <--- NEW STATE
  
  const searchParams = useSearchParams();
  const { clearCart } = useCart();

  useEffect(() => {
    // Scenario A: Success
    if (searchParams.get('payment_success') === 'true') {
      setIsOpen(true);
      setIsSuccess(true);
      setIsCancelled(false);
      clearCart();
      window.history.replaceState(null, '', window.location.pathname);
    }
    
    // Scenario B: Cancelled / Failed
    if (searchParams.get('payment_canceled') === 'true') {
      setIsOpen(true);
      setIsSuccess(false);
      setIsCancelled(true); // <--- Trigger Red Banner
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [searchParams, clearCart]);

  return (
    <OrdersModal 
      isOpen={isOpen} 
      onClose={() => setIsOpen(false)} 
      isSuccess={isSuccess}
      isCancelled={isCancelled} // <--- Pass it
    />
  );
}