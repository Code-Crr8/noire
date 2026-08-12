"use client"

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || ''

export function gtagEvent(name: string, params: Record<string, any> = {}) {
  if (!GA_ID) return
  if (typeof window === 'undefined') return
  const gtag = (window as any).gtag
  if (typeof gtag !== 'function') return
  try { gtag('event', name, params) } catch (e) { console.error('gtagEvent error', e) }
}

export default gtagEvent
