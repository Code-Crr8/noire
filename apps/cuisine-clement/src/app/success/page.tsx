"use client";

import Link from 'next/link';
import { useEffect } from 'react';
// import { useCart } from '@/providers/CartProvider'; // Uncomment if you have a cart provider

export default function SuccessPage() {
  // const { clearCart } = useCart();

  useEffect(() => {
    // Clear the cart when the user lands here
    // clearCart(); 
    localStorage.removeItem('payload-cart'); // Simple fallback if you use localstorage
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-lg text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Payment Successful!</h1>
        <p className="text-gray-600 mb-8">
          Thank you for your order. We have sent a confirmation email to you.
        </p>

        <div className="space-y-3">
          <Link 
            href="/orders" 
            className="block w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-opacity-90 transition"
          >
            View My Order
          </Link>
          <Link 
            href="/" 
            className="block w-full text-gray-500 hover:text-gray-700 font-medium transition"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}