"use client"

export function gtagEvent(name: string, params: Record<string, any> = {}) {
  if (typeof window === 'undefined') return
  const gtag = (window as any).gtag
  if (typeof gtag !== 'function') return
  try { gtag('event', name, params) } catch (e) { console.error('gtagEvent error', e) }
}

export default gtagEvent
