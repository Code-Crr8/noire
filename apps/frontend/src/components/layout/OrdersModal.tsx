"use client";

import { useEffect, useState } from 'react';
import Image from 'next/image';

// --- Types ---
interface Order {
  id: string;
  orderNumber: string;
  orderDate: string;
  status: string;
  total: number;
  items: Array<{
    product: {
      id: number;
      name: string;
      slug: string;
      media?: Array<{ url: string }>;
    };
    // Quantity can be at root or inside purchaseDetails depending on schema version
    quantity?: number;
    price: number;
    purchaseDetails?: Array<{ quantity: number }>;
  }>;
}

interface OrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
    isSuccess?: boolean; // New Prop
    isCancelled?: boolean;
}

export function OrdersModal({ isOpen, onClose, isSuccess = false, isCancelled = false }: OrdersModalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Prevent background scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      fetchOrders();
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // 2. Fetch Logic
  const fetchOrders = async () => {
    setLoading(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
      
      // ⚠️ HARDCODED USER ID FOR DEMO
      // In a real app, use: const { user } = useAuth(); const userId = user?.id;
      const userId = 2; 

      const res = await fetch(`${baseUrl}/api/orders?where[orderedBy][equals]=${userId}&depth=2&sort=-createdAt`);
      
      if (!res.ok) throw new Error("Failed to fetch");
      
      const data = await res.json();
      setOrders(data.docs || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[999] flex items-center justify-center bg-black/40 backdrop-blur-md transition-opacity duration-300"
      onClick={onClose}
    >
      <div 
        className="bg-white w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col relative m-4"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* --- PROFESSIONAL SUCCESS BANNER --- */}
        {isSuccess && (
          <div className="bg-emerald-50 px-8 py-6 border-b border-emerald-100 flex items-start gap-4">
            {/* Elegant Check Icon */}
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-1">
              <svg className="w-5 h-5 text-emerald-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900">Bedankt voor uw bestelling.</h3>
              <p className="text-emerald-800/80 text-sm mt-1">
                De betaling is succesvol verwerkt. Een bevestiging is verzonden naar uw e-mailadres.
              </p>
            </div>
          </div>
        )}
         {isCancelled && (
          <div className="bg-red-50 px-8 py-6 border-b border-red-100 flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-1">
              <svg className="w-5 h-5 text-red-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-900">Betaling geannuleerd</h3>
              <p className="text-red-800/80 text-sm mt-1">
                De betaling is niet afgerond. Er is niets van uw rekening afgeschreven.
              </p>
            </div>
          </div>
        )}
        {/* ----------------------------------- */}

        {/* Header */}
        <div className="px-6 py-4 border-b flex justify-between items-center bg-white sticky top-0 z-10">
          <h2 className="text-xl font-bold" style={{ color: 'var(--on-surface)' }}>
            {/* Change Title based on state */}
            {isSuccess ? 'Besteloverzicht' : isCancelled ? 'Betaling mislukt' : 'Mijn Bestellingen'}
          </h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 custom-scrollbar">
          {/* ... existing loading/empty checks ... */}

          <div className="space-y-4">
            {orders.map((order, index) => {
              // Highlight the first order if this is a success state
              const isNewest = isSuccess && index === 0;
              
              return (
                <div 
                  key={order.id} 
                  className={`bg-white rounded-xl border p-5 shadow-sm transition-all 
                    ${isNewest ? 'ring-2 ring-emerald-500/20 border-emerald-500/50' : 'border-gray-200'}
                  `}
                >
                  {/* ... Existing Order Item Content ... */}
                   {/* (Keep your existing code here for mapping items) */}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Action (Only on Success) */}
        {isSuccess && (
          <div className="p-4 border-t bg-white">
            <button 
              onClick={onClose}
              className="w-full py-3 rounded-lg font-bold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              Verder winkelen
            </button>
          </div>
        )}
         {isCancelled && (
           <div className="p-4 border-t bg-white">
            <button 
              onClick={onClose} // Just close, so they are back in the app (probably with items still in cart)
              className="w-full py-3 rounded-lg font-bold text-white transition-opacity hover:opacity-90 bg-gray-900"
            >
              Terug naar winkelmandje
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
// Helper Badge Component
function StatusBadge({ status }: { status: string }) {
  const styles: any = {
    paid: 'bg-green-100 text-green-800 border border-green-200',
    pending: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
    cancelled: 'bg-red-100 text-red-800 border border-red-200',
  };
  
  const label: any = {
    paid: 'Betaald',
    pending: 'In afwachting',
    cancelled: 'Geannuleerd'
  };

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${styles[status] || 'bg-gray-100 text-gray-800 border'}`}>
      {label[status] || status}
    </span>
  );
}