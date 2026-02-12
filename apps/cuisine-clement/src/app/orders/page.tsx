"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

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
    // Quantity might be here OR inside purchaseDetails
    quantity?: number; 
    price: number;
    purchaseDetails?: Array<{
        quantity: number;
        blockType?: string;
    }>;
  }>;
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
        
        // ⚠️ TEMPORARY: Hardcoded User ID '2'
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

    fetchOrders();
  }, []);

  if (loading) return <div className="p-10 text-center">Laden...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8" style={{ color: 'var(--on-surface)' }}>
        Mijn Bestellingen
      </h1>

      {orders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border">
          <p className="mb-4">Je hebt nog geen bestellingen geplaatst.</p>
          <Link href="/artikelen" className="text-primary font-bold hover:underline">
            Begin met winkelen
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div 
              key={order.id} 
              className="bg-white rounded-xl border overflow-hidden shadow-sm transition-shadow hover:shadow-md"
              style={{ borderColor: 'var(--outline-variant)' }}
            >
              {/* Order Header */}
              <div className="px-6 py-4 bg-gray-50 border-b flex flex-wrap justify-between items-center gap-4">
                <div>
                  <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Bestelnummer</p>
                  <p className="font-mono font-bold text-gray-900">{order.orderNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Datum</p>
                  <p className="text-gray-900">
                    {new Date(order.orderDate).toLocaleDateString('nl-NL', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Totaal</p>
                  <p className="font-bold" style={{ color: 'var(--primary)' }}>
                    €{order.total.toFixed(2)}
                  </p>
                </div>
                <div>
                  <StatusBadge status={order.status} />
                </div>
              </div>

              {/* Order Items */}
              <div className="p-6">
                <ul className="divide-y divide-gray-100">
                  {order.items.map((item, index) => {
                    // 1. Handle Image URL
                    let imgUrl = '/placeholder.png'; // Make sure you have a placeholder image in public folder
                    const rawUrl = item.product.media?.[0]?.url;
                    
                    if (rawUrl) {
                       imgUrl = rawUrl.startsWith('http') 
                        ? rawUrl 
                        : `${process.env.NEXT_PUBLIC_API_URL}${rawUrl}`;
                    }

                    // 2. FIX: Safely retrieve Quantity
                    // Checks top level first, then falls back to purchaseDetails block
                    const qty = item.quantity || item.purchaseDetails?.[0]?.quantity || 1;

                    return (
                      <li key={index} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                        <div className="relative w-16 h-16 rounded-md overflow-hidden bg-gray-100 border">
                          <Image 
                            src={imgUrl} 
                            alt={item.product.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{item.product.name}</h4>
                          <p className="text-sm text-gray-500">
                            €{item.price.toFixed(2)} x {qty}
                          </p>
                        </div>
                        <div className="font-medium text-gray-900">
                          €{(item.price * qty).toFixed(2)}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: any = {
    paid: 'bg-green-100 text-green-800 border-green-200',
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    cancelled: 'bg-red-100 text-red-800 border-red-200',
    shipped: 'bg-blue-100 text-blue-800 border-blue-200',
  };

  const label: any = {
    paid: 'Betaald',
    pending: 'In afwachting',
    cancelled: 'Geannuleerd',
    shipped: 'Verzonden',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
      {label[status] || status}
    </span>
  );
}