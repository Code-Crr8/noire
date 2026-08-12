"use client"
import { useEffect } from 'react'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || ''

function sendPurchaseEvent(payload: any) {
  if (!GA_ID) return
  if (typeof window === 'undefined') return
  const gtag = (window as any).gtag
  if (typeof gtag !== 'function') return
  try {
    gtag('event', 'purchase', payload)
    console.debug('GA purchase event sent', payload)
  } catch (e) {
    console.error('Failed to send GA purchase event', e)
  }
}

export default function PurchaseTracker() {
  useEffect(() => {
    if (!GA_ID) return

    const trySend = () => {
      const params = new URLSearchParams(window.location.search)
      const transaction_id = params.get('order_id') || params.get('transaction_id') || params.get('tid')
      const valueStr = params.get('total') || params.get('value')
      const currency = params.get('currency') || 'EUR'
      let value = valueStr ? Number(valueStr) : undefined

      let items: any[] | undefined
      const itemsParam = params.get('items')
      if (itemsParam) {
        try { items = JSON.parse(itemsParam) } catch (e) { items = undefined }
      }

        // If no items provided in URL, try to read from local cart
        if (!items) {
          try {
            const saved = localStorage.getItem('cuisine_cart')
            if (saved) {
              const parsed = JSON.parse(saved)
              if (Array.isArray(parsed) && parsed.length > 0) {
                items = parsed.map((it: any) => ({ item_id: String(it.id), item_name: it.name, quantity: it.quantity, price: it.price }))
                if (typeof value === 'undefined') {
                  value = parsed.reduce((s: number, it: any) => s + (it.price * (it.quantity || 1)), 0)
                }
              }
            }
          } catch (e) {
            console.warn('Could not read cart for purchase event', e)
          }
        }

        // If we have nothing useful, skip sending to avoid noise
        if (!transaction_id && typeof value === 'undefined' && !items) return

      const payload: any = {
        transaction_id,
        currency,
      }
      if (typeof value === 'number' && !Number.isNaN(value)) payload.value = value
      if (items) payload.items = items

      sendPurchaseEvent(payload)
    }

    // Try immediately; if gtag isn't ready, retry shortly
    if ((window as any).gtag) {
      trySend()
    } else {
      const t = setTimeout(() => {
        trySend()
      }, 1000)
      return () => clearTimeout(t)
    }
  }, [])

  return null
}
