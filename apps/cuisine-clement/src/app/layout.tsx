import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from '@/providers/CartProvider';
import { AuthProvider } from "@/providers/AuthProvider";
import { ThemeClientProvider } from '@/providers/ThemeClientProvider';
import { CartDrawer } from '@/components/layout/CartDrawer';
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics';
import { CookieConsentProvider } from '@/components/analytics/CookieConsentProvider';
// Ideally add a Toast/Notification provider here for "Added to cart" messages
// import { Toaster } from "@/components/ui/sonner"; 

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cuisine Clément", // Set a better default title
  description: "Passie voor het pure",
};

async function getAnalyticsMeasurementId(): Promise<string> {
  const apiUrl = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
  try {
    const response = await fetch(`${apiUrl}/api/store/theme`, {
      headers: { API_KEY: process.env.API_KEY || '' },
      cache: 'no-store',
    })
    if (!response.ok) return ''
    const data = await response.json() as { measurementId?: unknown }
    return typeof data.measurementId === 'string' ? data.measurementId : ''
  } catch (error) {
    console.error('Analytics configuration fetch failed:', error)
    return ''
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const analyticsMeasurementId = await getAnalyticsMeasurementId()

  return (
    <html lang="nl" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} antialiased`}
        style={{ 
          // Set base font and background defaults to prevent FOUC (Flash of Unstyled Content)
          fontFamily: 'var(--font-inter), sans-serif', 
          backgroundColor: 'var(--md-sys-color-background, #FFF)',
          color: 'var(--md-sys-color-on-background, #000)'
        }}
      >
        <CookieConsentProvider>
          <AuthProvider>
            <Suspense fallback={null}>
              <GoogleAnalytics measurementId={analyticsMeasurementId} />
            </Suspense>
            <CartProvider>
              {/* Global Cart Drawer (Slide-out) */}
              <CartDrawer />
               <ThemeClientProvider>
            {/* 
               Children contains your Page.tsx.
               The Page.tsx will handle the <DynamicStyles /> and <FilterProvider>
               so we don't need them here.
            */}
            {children}
            </ThemeClientProvider>
            {/* <Toaster /> */}
          </CartProvider>
          </AuthProvider>
        </CookieConsentProvider>
      </body>
    </html>
  );
}