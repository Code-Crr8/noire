"use client"

import { useCart } from "@/providers/CartProvider"
import { useAuth } from "@/providers/AuthProvider"
import { useEffect, useMemo, useState } from "react"

interface ShippingMethod {
  id: string
  name: string
  price: number
  estimatedDelivery?: string
  carrier?: string
  serviceLevel?: string
}

interface ShippingAddress {
  street: string
  postalCode: string
  city: string
  country: string
  state?: string
  email?: string
  phone?: string
}

const DEFAULT_SHIPPING_ADDRESS: ShippingAddress = {
  street: '',
  postalCode: '',
  city: '',
  country: '',
  state: '',
  email: '',
  phone: '',
}

const DEFAULT_CONTACT = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
}

const normalizeMethod = (method: any): ShippingMethod => ({
  id: String(method.id ?? method.object_id ?? `${method.provider ?? 'rate'}_${method.servicelevel_name ?? method.servicelevel?.name ?? method.name ?? 'shipping'}`),
  name:
    method.name ||
    [method.provider, method.servicelevel_name || method.servicelevel?.name]
      .filter(Boolean)
      .join(' ')
      .trim() ||
    'Verzendmethode',
  price: Number(method.price ?? method.amount ?? 0),
  estimatedDelivery:
    method.estimatedDelivery ??
    (method.estimated_days ? `~${method.estimated_days} dagen` : undefined),
  carrier: method.provider,
  serviceLevel: method.servicelevel_name ?? method.servicelevel?.name,
})

export function CheckoutSummary() {
  const { items, cartTotal, syncStock, clearCart } = useCart()
  const { user } = useAuth()

  const [isLoaded, setIsLoaded] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([])
  const [selectedShippingId, setSelectedShippingId] = useState<string | null>(null)
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>(DEFAULT_SHIPPING_ADDRESS)
  const [contact, setContact] = useState({ ...DEFAULT_CONTACT })
  const [shippingError, setShippingError] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [shippingLoading, setShippingLoading] = useState(false)

  const selectedShippingMethod = useMemo(() => {
    if (!shippingMethods.length) return null
    if (selectedShippingId) {
      return shippingMethods.find((method) => method.id === selectedShippingId) || null
    }
    return shippingMethods.find((method) => method.estimatedDelivery?.includes('Gratis')) ?? shippingMethods[0]
  }, [selectedShippingId, shippingMethods])

  const shippingTotal = selectedShippingMethod?.price ?? 0
  const totalWithShipping = cartTotal + shippingTotal

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'

  useEffect(() => {
    setIsLoaded(true)
    if (user?.email) {
      setContact((prev) => ({ ...prev, email: user.email }))
    }

    const loadMethods = async () => {
      try {
        const res = await fetch(`${baseUrl}/api/store/shipping-methods`)
        if (!res.ok) throw new Error('Unable to load shipping methods')
        const json = await res.json()
        const methods = (json.methods ?? []).map(normalizeMethod)
        setShippingMethods(methods)
        if (methods.length > 0) {
          setSelectedShippingId(methods[0].id)
        }
      } catch (error) {
        console.error('Shipping methods load failed:', error)
      }
    }

    loadMethods()
  }, [baseUrl, user?.email])

  const handleAddressChange = (field: keyof ShippingAddress, value: string) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }))
  }

  const calculateShippoRates = async () => {
    setShippingError(null)
    if (!shippingAddress.street || !shippingAddress.postalCode || !shippingAddress.city || !shippingAddress.country) {
      setShippingError('Vul alstublieft een volledig afleveradres in om verzendopties te berekenen.')
      return
    }

    setShippingLoading(true)

    try {
      const res = await fetch(`${baseUrl}/api/store/shipping-methods`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addressTo: shippingAddress, items }),
      })

      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error || 'Verzendprijzen konden niet worden opgehaald.')
      }

      const json = await res.json()
      const methods = (json.methods ?? []).map(normalizeMethod)
      if (methods.length === 0) {
        throw new Error('Geen verzendmethodes gevonden. Controleer de configuratie.')
      }
      setShippingMethods(methods)
      setSelectedShippingId(methods[0].id)
    } catch (error: any) {
      setShippingError(error?.message || 'Kon verzendopties niet laden.')
    } finally {
      setShippingLoading(false)
    }
  }

  const handlePayment = async () => {
    if (items.length === 0) return
    if (!selectedShippingMethod) {
      setCheckoutError('Selecteer eerst een verzendmethode.')
      return
    }
    if (!shippingAddress.street || !shippingAddress.postalCode || !shippingAddress.city || !shippingAddress.country) {
      setCheckoutError('Voer een volledig afleveradres in om verder te gaan.')
      return
    }
    if (!contact.email) {
      setCheckoutError('Voer een geldig e-mailadres in om verder te gaan.')
      return
    }

    setCheckoutError(null)
    setIsProcessing(true)

    try {
      const stripeItems = items.map((item) => ({
        id: item.id,
        quantity: item.quantity,
      }))

      const body = {
        items: stripeItems,
        customerEmail: contact.email,
        shippingMethod: selectedShippingMethod,
        shippingAddress,
      }

      const stripeRes = await fetch(`${baseUrl}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!stripeRes.ok) {
        const errData = await stripeRes.json()
        throw new Error(errData.error || 'Stripe initiatie mislukt.')
      }

      const stripeData = await stripeRes.json()
      if (stripeData.url) {
        clearCart()
        window.location.href = stripeData.url
      } else {
        throw new Error('Geen betalings-URL ontvangen van Stripe.')
      }
    } catch (error: any) {
      console.error(error)
      setCheckoutError(error.message || 'Er ging iets mis tijdens het afrekenen.')
      setIsProcessing(false)
    }
  }

  if (!isLoaded) return <div className="p-4 opacity-50">Laden...</div>

  if (items.length === 0) {
    return <p className="opacity-60">Je winkelmandje is leeg.</p>
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
      <div className="space-y-8">
        <section className="space-y-4 p-6 rounded-2xl border bg-[var(--surface)]" style={{ borderColor: 'var(--outline-variant)' }}>
          <h2 className="text-lg font-semibold">Contactgegevens</h2>
          <div className="grid grid-cols-2 gap-4">
            <input
              value={contact.firstName}
              onChange={(e) => setContact((prev) => ({ ...prev, firstName: e.target.value }))}
              type="text"
              placeholder="Voornaam"
              className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
            />
            <input
              value={contact.lastName}
              onChange={(e) => setContact((prev) => ({ ...prev, lastName: e.target.value }))}
              type="text"
              placeholder="Achternaam"
              className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
            />
          </div>
          <input
            value={contact.email}
            onChange={(e) => setContact((prev) => ({ ...prev, email: e.target.value }))}
            type="email"
            placeholder="Emailadres"
            className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
          />
          <input
            value={contact.phone}
            onChange={(e) => setContact((prev) => ({ ...prev, phone: e.target.value }))}
            type="tel"
            placeholder="Telefoonnummer"
            className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
          />
        </section>

        <section className="space-y-4 p-6 rounded-2xl border bg-[var(--surface)]" style={{ borderColor: 'var(--outline-variant)' }}>
          <h2 className="text-lg font-semibold">Leveradres</h2>
          <input
            value={shippingAddress.street}
            onChange={(e) => handleAddressChange('street', e.target.value)}
            type="text"
            placeholder="Straat en huisnummer"
            className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
          />
          <div className="grid grid-cols-3 gap-4">
            <input
              value={shippingAddress.postalCode}
              onChange={(e) => handleAddressChange('postalCode', e.target.value)}
              type="text"
              placeholder="Postcode"
              className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
            />
            <input
              value={shippingAddress.city}
              onChange={(e) => handleAddressChange('city', e.target.value)}
              type="text"
              placeholder="Stad"
              className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
            />
            <input
              value={shippingAddress.country}
              onChange={(e) => handleAddressChange('country', e.target.value)}
              type="text"
              placeholder="Land"
              className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all"
            />
          </div>
          <button
            type="button"
            onClick={calculateShippoRates}
            disabled={shippingLoading}
            className="mt-2 py-3 px-4 rounded-lg font-semibold bg-[var(--primary)] text-[var(--on-primary)] w-full hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {shippingLoading ? 'Verzendopties bijwerken…' : 'Verzendopties berekenen'}
          </button>
          {shippingError && <p className="text-sm text-red-600">{shippingError}</p>}
        </section>
      </div>

      <div className="space-y-6 p-6 rounded-2xl border bg-[var(--surface)]" style={{ borderColor: 'var(--outline-variant)' }}>
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Bestellingsoverzicht</h2>
          {items.map((item) => (
            <div key={item.id} className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded bg-gray-100 overflow-hidden border" style={{ borderColor: 'var(--outline-variant)' }}>
                  {item.image && <img src={item.image} className="w-full h-full object-cover" alt={item.name} />}
                </div>
                <div>
                  <span className="font-bold block">{item.name}</span>
                  <span className="text-xs opacity-60">Aantal: {item.quantity}</span>
                </div>
              </div>
              <span className="font-medium">€{(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <section className="space-y-4 p-4 rounded-2xl border bg-white/50" style={{ borderColor: 'var(--outline-variant)' }}>
          <h3 className="text-lg font-semibold">Kies een verzendmethode</h3>
          {shippingMethods.length === 0 ? (
            <p className="text-sm opacity-70">Laad eerst verzendmethodes of gebruik de knop om Shippo-rates te berekenen.</p>
          ) : (
            <div className="space-y-3">
              {shippingMethods.map((method) => (
                <label
                  key={method.id}
                  className={`flex flex-col gap-2 rounded-2xl p-4 border ${selectedShippingId === method.id ? 'border-[var(--primary)] bg-[var(--primary)]/10' : 'border-[var(--outline)]'} cursor-pointer transition-all`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold">{method.name}</div>
                      {method.estimatedDelivery && <p className="text-xs opacity-70">{method.estimatedDelivery}</p>}
                    </div>
                    <span className="text-sm font-semibold">€{method.price.toFixed(2)}</span>
                  </div>
                  <input
                    type="radio"
                    name="shippingMethod"
                    checked={selectedShippingId === method.id}
                    onChange={() => setSelectedShippingId(method.id)}
                    className="h-4 w-4 text-[var(--primary)]"
                  />
                </label>
              ))}
            </div>
          )}
        </section>

        <div className="border-t pt-4 space-y-2" style={{ borderColor: 'var(--outline-variant)' }}>
          <div className="flex justify-between text-sm opacity-70">
            <span>Subtotaal</span>
            <span>€{cartTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm opacity-70">
            <span>Verzending</span>
            <span>€{shippingTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xl font-bold mt-4 pt-4 border-t" style={{ borderColor: 'var(--outline-variant)' }}>
            <span>Totaal</span>
            <span style={{ color: 'var(--primary)' }}>€{totalWithShipping.toFixed(2)}</span>
          </div>
        </div>

        {checkoutError && <p className="text-sm text-red-600">{checkoutError}</p>}

        <button
          onClick={handlePayment}
          disabled={isProcessing || !selectedShippingMethod}
          className="w-full mt-4 py-4 rounded-lg font-bold text-lg transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
        >
          {isProcessing ? 'Verwerken...' : 'Betalen & Bestellen'}
        </button>
      </div>
    </div>
  )
}
