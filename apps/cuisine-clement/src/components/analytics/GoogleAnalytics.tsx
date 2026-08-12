"use client"
import { Suspense, useCallback, useEffect } from 'react'
import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { useCookieConsent } from '@/components/analytics/CookieConsentProvider'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || ''

function initializeGA(url: string) {
  if (typeof window === 'undefined' || !(window as any).gtag) return
  const gtag = (window as any).gtag
  try {
    gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'granted',
    })
    gtag('config', GA_ID, { send_page_view: false, page_path: url })
    gtag('event', 'page_view', { page_path: url })
  } catch (error) {
    console.warn('[GA] initialization failed', error)
  }
}

function GoogleAnalyticsInner() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { consent } = useCookieConsent()

  const url = pathname + (searchParams ? `?${searchParams.toString()}` : '')

  const handleScriptLoad = useCallback(() => {
    if (!GA_ID || consent !== 'granted') return
    initializeGA(url)
  }, [consent, url])

  useEffect(() => {
    if (!GA_ID) return
    if (consent !== 'granted') return

    if (typeof window !== 'undefined' && (window as any).gtag) {
      initializeGA(url)
    }
  }, [consent, url])

  if (!GA_ID || consent !== 'granted') return null

  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        onLoad={handleScriptLoad}
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);} 
          gtag('js', new Date());
          gtag('config', '${GA_ID}', { send_page_view: false });`}
      </Script>
    </>
  )
}

export default function GoogleAnalytics() {
  return (
    <Suspense fallback={null}>
      <GoogleAnalyticsInner />
    </Suspense>
  )
}
