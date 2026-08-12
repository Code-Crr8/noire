"use client"
import { useEffect, useRef, useState } from 'react'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || ''

function sendEvent(name: string, params: Record<string, any>) {
  if (!GA_ID) return
  if (typeof window === 'undefined') return
  const gtag = (window as any).gtag
  if (typeof gtag !== 'function') return
  try {
    gtag('event', name, params)
  } catch (e) {
    console.error('gtag event error', e)
  }
}

export default function useProductAnalytics(product?: { id?: string | number; name?: string; slug?: string; price?: number | null }) {
  const ref = useRef<HTMLElement | null>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (!ref.current || !product) return

    const el = ref.current
    let obs: IntersectionObserver | null = null

    try {
      obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !seen) {
            setSeen(true)
            sendEvent('view_item', {
              items: [{ item_id: String(product.id || ''), item_name: product.name || '', price: product.price }],
              page_location: window.location.href,
            })
          }
        })
      }, { threshold: 0.5 })
      obs.observe(el)
    } catch (e) {
      // IntersectionObserver not supported
      if (!seen) {
        setSeen(true)
        sendEvent('view_item', {
          items: [{ item_id: String(product.id || ''), item_name: product.name || '', price: product.price }],
          page_location: typeof window !== 'undefined' ? window.location.href : undefined,
        })
      }
    }

    return () => { if (obs && el) obs.unobserve(el) }
  }, [product, seen])

  const onHover = () => {
    if (!product) return
    sendEvent('view_item', {
      engagement: 'hover',
      items: [{ item_id: String(product.id || ''), item_name: product.name || '', price: product.price }],
    })
  }

  const onClick = () => {
    if (!product) return
    sendEvent('select_item', {
      items: [{ item_id: String(product.id || ''), item_name: product.name || '', price: product.price }],
      page_location: typeof window !== 'undefined' ? window.location.href : undefined,
    })
  }

  return { ref, onHover, onClick }
}
