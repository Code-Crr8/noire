"use client"

import { createContext, useContext, useEffect, useMemo, useState } from 'react'

type ConsentState = 'granted' | 'denied' | 'unknown'

const COOKIE_NAME = 'cuisine_ga_consent'

function getCookie(name: string) {
  if (typeof document === 'undefined') return null
  const match = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.split('=')[1]) : null
}

function setCookie(name: string, value: string, days = 365) {
  if (typeof document === 'undefined') return
  const expires = new Date(Date.now() + days * 86400000).toUTCString()
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`
}

function ensureDataLayer() {
  if (typeof window === 'undefined') return
  const w = window as any
  w.dataLayer = w.dataLayer || []
  if (typeof w.gtag !== 'function') {
    w.gtag = function () {
      w.dataLayer.push(arguments)
    }
  }
}

function setDefaultConsent() {
  ensureDataLayer()
  ;(window as any).gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
  })
}

function updateConsentStorage(consent: ConsentState) {
  ensureDataLayer()
  ;(window as any).gtag('consent', 'update', {
    analytics_storage: consent,
    ad_storage: consent,
  })
}

interface CookieConsentContextValue {
  consent: ConsentState
  accept: () => void
  deny: () => void
  openConsentSettings: () => void
}

const CookieConsentContext = createContext<CookieConsentContextValue | undefined>(undefined)

export function useCookieConsent() {
  const context = useContext(CookieConsentContext)
  if (!context) {
    throw new Error('useCookieConsent must be used within CookieConsentProvider')
  }
  return context
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsent] = useState<ConsentState>('unknown')
  const [showBanner, setShowBanner] = useState(true)

  useEffect(() => {
    const saved = getCookie(COOKIE_NAME)
    if (saved === 'granted' || saved === 'denied') {
      console.debug('[GA consent] loaded saved consent', saved)
      setConsent(saved)
      setShowBanner(false)
      updateConsentStorage(saved)
    } else {
      console.debug('[GA consent] no saved consent, setting default denied')
      setDefaultConsent()
    }
  }, [])

  useEffect(() => {
    if (consent === 'unknown') return
    console.debug('[GA consent] updating consent to', consent)
    setCookie(COOKIE_NAME, consent)
    updateConsentStorage(consent)
  }, [consent])

  const accept = () => {
    setConsent('granted')
    setShowBanner(false)
  }
  const deny = () => {
    setConsent('denied')
    setShowBanner(false)
  }
  const openConsentSettings = () => setShowBanner(true)

  const value = useMemo(
    () => ({ consent, accept, deny, openConsentSettings }),
    [consent]
  )

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
      {showBanner && <CookieConsentBanner accept={accept} deny={deny} consent={consent} onClose={() => setShowBanner(false)} />}
    </CookieConsentContext.Provider>
  )
}

function CookieConsentBanner({
  accept,
  deny,
  consent,
  onClose,
}: {
  accept: () => void
  deny: () => void
  consent: ConsentState
  onClose: () => void
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 bg-surface-container-high border-t border-outline-variant p-4 shadow-xl text-on-surface">
      <div className="relative mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={onClose}
          className="absolute right-0 top-0 rounded-full p-2 text-sm opacity-80 hover:opacity-100"
          aria-label="Sluiten"
        >
          ✕
        </button>
        <div>
          <p className="font-semibold">Cookie toestemming</p>
          <p className="text-sm opacity-90">
            {consent === 'unknown'
              ? 'We gebruiken geen analytische of advertentie-cookies totdat je toestemming geeft. Google Analytics wordt pas geladen nadat je accepteert.'
              : 'Wijzig je voorkeuren voor analytische tracking. Marketingcookies worden niet geladen zonder toestemming.'}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            onClick={accept}
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:opacity-90"
          >
            Accepteren
          </button>
          <button
            onClick={deny}
            className="rounded-full border border-outline-variant bg-surface px-4 py-2 text-sm font-semibold transition hover:bg-surface-variant"
          >
            Weigeren
          </button>
        </div>
      </div>
    </div>
  )
}
