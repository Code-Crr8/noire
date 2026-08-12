"use client";

import Link from 'next/link';
import { useEffect } from 'react';
// import { useCart } from '@/providers/CartProvider'; // Uncomment if you have a cart provider
import PurchaseTracker from '@/components/analytics/PurchaseTracker';

export function SuccessContent() {
  // const { clearCart } = useCart();

  useEffect(() => {
    // Clear the cart when the user lands here
    // clearCart();
    localStorage.removeItem('payload-cart'); // Simple fallback if you use localstorage
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ backgroundColor: 'var(--md-sys-color-background)', color: 'var(--md-sys-color-on-background)' }}
    >
      <div
        className="max-w-md w-full p-8 rounded-2xl shadow-lg text-center border"
        style={{ backgroundColor: 'var(--md-sys-color-surface)', borderColor: 'var(--md-sys-color-outline-variant)' }}
      >
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
          style={{ backgroundColor: 'color-mix(in srgb, var(--md-sys-color-primary) 15%, var(--md-sys-color-surface))' }}
        >
          <svg
            className="w-8 h-8"
            style={{ color: 'var(--md-sys-color-primary)' }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="text-3xl font-bold mb-4" style={{ color: 'var(--md-sys-color-on-surface)' }}>
          Betaling geslaagd!
        </h1>
        <p className="mb-8" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
          Bedankt voor je bestelling. We hebben je een bevestigingsmail gestuurd.
        </p>

        <div className="space-y-3">
          <Link
            href="/orders"
            className="block w-full py-3 rounded-lg font-semibold hover:opacity-90 transition"
            style={{ backgroundColor: 'var(--md-sys-color-primary)', color: 'var(--md-sys-color-on-primary)' }}
          >
            Bekijk mijn bestelling
          </Link>
          <Link
            href="/"
            className="block w-full font-medium transition hover:opacity-80"
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            Verder winkelen
          </Link>
        </div>
      </div>
        <PurchaseTracker />
    </div>
  );
}