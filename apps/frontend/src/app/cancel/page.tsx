'use client';

import Link from 'next/link';

export default function CancelPage() {
  return (
    // 1. Background: Uses 'bg-background' instead of 'bg-gray-50'
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      
      {/* 
         2. Card: Uses 'bg-surface-container-low' (The correct M3 card color) 
         Added 'border-outline-variant' for definition on low-contrast screens
      */}
      <div className="max-w-md w-full bg-surface-container-low p-8 rounded-3xl shadow-sm border border-outline-variant text-center">
        
        {/* 
           3. Error Icon: Uses 'bg-error-container' and 'text-on-error-container'
           This ensures the red matches the exact red defined in the theme.
        */}
        <div className="w-16 h-16 bg-error-container rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-on-error-container" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        
        {/* 4. Text: Uses 'text-on-surface' for high contrast */}
        <h1 className="text-2xl font-bold text-on-surface mb-4">Payment Cancelled</h1>
        
        {/* 5. Subtext: Uses 'text-on-surface-variant' (M3 standard for description text) */}
        <p className="text-on-surface-variant mb-8">
          You have not been charged. You can try again whenever you are ready.
        </p>

        {/* 
           6. Button: Uses 'bg-primary' and 'text-on-primary'
           Rounded-full is the standard M3 button shape.
        */}
        <Link 
          href="/cart" 
          className="block w-full bg-primary text-on-primary py-3 rounded-full font-semibold hover:opacity-90 transition-opacity"
        >
          Return to Cart
        </Link>
      </div>
    </div>
  );
}