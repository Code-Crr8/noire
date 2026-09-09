"use client";

import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { getMediaUrl } from '@/lib/media';
import { useAuth } from '@/providers/AuthProvider';
import { gtagEvent } from '@/components/analytics/gtag';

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
      media?: Array<{ url: string }>;
    };
    quantity?: number;
    price: number;
    purchaseDetails?: Array<{ quantity: number }>;
  }>;
}

interface OrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSuccess?: boolean;
  isCancelled?: boolean;
  guestSessionId?: string | null;
}

export function OrdersModal({ 
  isOpen, 
  onClose, 
  isSuccess = false, 
  isCancelled = false,
  guestSessionId = null 
}: OrdersModalProps) {
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      
      console.log("🟢 Modal Opened. User:", user?.email, "GuestID:", guestSessionId);
      fetchOrders();

      if (isSuccess) {
        let attempts = 0;
        const poll = setInterval(() => {
          attempts++;
          if (attempts > 3) clearInterval(poll);
          console.log(`🔄 Polling attempt ${attempts}...`);
          fetchOrders();
        }, 1500);
        pollingRef.current = poll;
      }
    } else {
      document.body.style.overflow = 'unset';
      if (pollingRef.current) clearInterval(pollingRef.current);
    }

    return () => {
      document.body.style.overflow = 'unset';
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [isOpen, isSuccess, guestSessionId, user]); 

  const fetchOrders = async () => {
    if (!user && !guestSessionId) {
      console.log("⛔ No User and No GuestID. Stopping fetch.");
      setLoading(false);
      return;
    }

    try {
      const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
      let data;

      // 1. GUEST FLOW
      if (guestSessionId) {
        const url = `${baseUrl}/api/guest-order?session_id=${guestSessionId}`;
        console.log("🔍 Fetching Guest Order from:", url);
        
        const res = await fetch(url);
        if (!res.ok) {
           console.warn(`❌ Guest Fetch Failed: ${res.status}`);
           return; 
        }
        const singleOrder = await res.json();
        console.log("✅ Guest Order Found:", singleOrder.id);
        data = { docs: [singleOrder] };

        // Send enriched GA4 purchase event with true DB order total and items
        if (typeof window !== 'undefined' && guestSessionId && singleOrder) {
          const trackerKey = `ga4_purchase_sent_${guestSessionId}`;
          if (!sessionStorage.getItem(trackerKey)) {
            sessionStorage.setItem(trackerKey, '1');
            try {
              const items = (singleOrder.items || []).map((it: any) => ({
                item_id: String(it.product?.id || it.id || ''),
                item_name: it.product?.name || it.name || 'Product',
                price: Number(it.price || 0),
                quantity: Number(it.quantity || 1),
              }));
              const value = Number(singleOrder.total || 0);
              gtagEvent('purchase', {
                transaction_id: String(singleOrder.id || guestSessionId),
                value,
                currency: 'EUR',
                items,
              });
              console.log('🎯 Sent Enriched GA4 Purchase Event:', { transaction_id: singleOrder.id, value, items });
            } catch (e) {
              console.error('Failed to send enriched GA4 purchase event', e);
            }
          }
        }
      } 
      
      // 2. USER FLOW
      else if (user) {
        console.log("🔍 Fetching User Orders...");
        const res = await fetch(`${baseUrl}/api/orders?where[orderedBy][equals]=${user.id}&depth=2&sort=-createdAt`, {
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });
        if (!res.ok) throw new Error("User fetch failed");
        data = await res.json();
      }

      if (data && data.docs) {
        const validOrders = data.docs.filter((o: any) => 
          o && o.items && o.items.length > 0 && o.total !== undefined
        );
        setOrders(validOrders);
      }
      setLoading(false);

    } catch (error) {
      console.error("💥 Fetch Error:", error);
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[999] flex items-center justify-center bg-black/40 backdrop-blur-md transition-all duration-300"
      onClick={onClose}
    >
      <div 
        className="bg-white w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col relative m-4"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* HEADERS */}
        {isSuccess && (
          <div className="bg-emerald-50 px-8 py-6 border-b border-emerald-100 flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-1">
              <svg className="w-5 h-5 text-emerald-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900">Bedankt voor uw bestelling.</h3>
              <p className="text-emerald-800/80 text-sm mt-1">De betaling is succesvol verwerkt.</p>
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="bg-red-50 px-8 py-6 border-b border-red-100 flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-1">
              <svg className="w-5 h-5 text-red-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-900">Betaling geannuleerd</h3>
              <p className="text-red-800/80 text-sm mt-1">De betaling is niet afgerond.</p>
            </div>
          </div>
        )}

        <div className="px-6 py-4 border-b flex justify-between items-center bg-white sticky top-0 z-10">
          <h2 className="text-xl font-bold text-gray-900">
            {isSuccess ? 'Besteloverzicht' : isCancelled ? 'Betaling mislukt' : 'Mijn Bestellingen'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* LIST */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 custom-scrollbar">
          {loading && orders.length === 0 ? (
             <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>
          ) : orders.length === 0 ? (
            <div className="text-center py-10 text-gray-500"><p>Geen bestellingen gevonden.</p></div>
          ) : (
            <div className="space-y-4">
              {orders.map((order, index) => {
                const isNewest = isSuccess && index === 0;
                return (
                  <div key={order.id} className={`bg-white rounded-xl border p-5 shadow-sm transition-all ${isNewest ? 'ring-2 ring-emerald-500/20 border-emerald-500/50' : 'border-gray-200'}`}>
                    <div className="flex justify-between items-start mb-4 pb-4 border-b border-dashed border-gray-200">
                      <div>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bestelnummer</span>
                        <p className="font-mono font-bold text-sm text-gray-800">{order.orderNumber || 'Pending...'}</p>
                      </div>
                      <div className="text-right flex flex-col items-end gap-1">
                         <StatusBadge status={order.status} />
                         <p className="text-xs text-gray-400">{order.orderDate ? new Date(order.orderDate).toLocaleDateString('nl-NL') : ''}</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      {order.items && order.items.length > 0 ? (
                        order.items.map((item, idx) => {
                          let imgUrl = '/placeholder.png';
                          const rawUrl = item.product?.media?.[0]?.url;
                          if (rawUrl) imgUrl = getMediaUrl(rawUrl);
                          const qty = item.quantity || item.purchaseDetails?.[0]?.quantity || 1;
                          const itemName = item.product?.name || 'Unknown Product';
                          return (
                            <div key={idx} className="flex gap-4 items-center">
                              <div className="relative w-12 h-12 rounded border bg-gray-100 overflow-hidden shrink-0">
                                <Image src={imgUrl} alt={itemName} fill className="object-cover" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate text-gray-900">{itemName}</p>
                                <p className="text-xs text-gray-500">{qty} x €{item.price?.toFixed(2)}</p>
                              </div>
                              <p className="text-sm font-bold text-gray-900">€{(item.price * qty).toFixed(2)}</p>
                            </div>
                          )
                        })
                      ) : <p className="text-sm text-red-500">Items laden...</p>}
                    </div>
                    <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center bg-gray-50 -mx-5 -mb-5 px-5 py-4 rounded-b-xl">
                      <span className="text-sm font-medium text-gray-600">Totaal betaald</span>
                      <span className="font-bold text-lg text-gray-900">€{order.total?.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER */}
        {isSuccess && (
          <div className="p-4 border-t bg-white">
            <button onClick={onClose} className="w-full py-3 rounded-lg font-bold text-white transition-opacity hover:opacity-90 bg-black">Verder winkelen</button>
          </div>
        )}
        {isCancelled && (
           <div className="p-4 border-t bg-white">
            <button onClick={onClose} className="w-full py-3 rounded-lg font-bold text-white bg-gray-900">Terug naar winkelmandje</button>
          </div>
        )}

      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: any = { paid: 'bg-green-100 text-green-800 border-green-200', pending: 'bg-yellow-100 text-yellow-800 border-yellow-200', cancelled: 'bg-red-100 text-red-800 border-red-200' };
  const label: any = { paid: 'Betaald', pending: 'In afwachting', cancelled: 'Geannuleerd' };
  return <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${styles[status] || 'bg-gray-100 text-gray-800'}`}>{label[status] || status}</span>;
}