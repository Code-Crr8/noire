"use client"
import { useCallback, useEffect } from 'react'
import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { useCookieConsent } from '@/components/analytics/CookieConsentProvider'

function initializeGA(measurementId: string, url: string) {
  if (typeof window === 'undefined' || !(window as any).gtag) return
  const gtag = (window as any).gtag
  try {
    gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'granted',
    })
    gtag('config', measurementId, {
      send_page_view: false,
      page_path: url,
      transport_url: 'https://www.google-analytics.com',
    })
    gtag('event', 'page_view', { page_path: url })
  } catch (error) {
    console.warn('[GA] initialization failed', error)
  }
}

export default function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { consent } = useCookieConsent()

  const url = pathname + (searchParams ? `?${searchParams.toString()}` : '')

  const handleScriptLoad = useCallback(() => {
    if (!measurementId || consent !== 'granted') return
    initializeGA(measurementId, url)
  }, [consent, measurementId, url])

  useEffect(() => {
    if (!measurementId) return
    if (consent !== 'granted') return

    if (typeof window !== 'undefined' && (window as any).gtag) {
      initializeGA(measurementId, url)
    }
  }, [consent, measurementId, url])

  if (!measurementId || consent !== 'granted') return null

  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        onLoad={handleScriptLoad}
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);} 
          gtag('js', new Date());
          gtag('config', '${measurementId}', {
            send_page_view: false,
            transport_url: 'https://www.google-analytics.com'
          });`}
      </Script>
    </>
  )
}
