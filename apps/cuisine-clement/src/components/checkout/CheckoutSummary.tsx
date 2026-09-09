"use client"

import { useCart } from "@/providers/CartProvider"
import { useAuth } from "@/providers/AuthProvider"
import { useEffect, useMemo, useState, useCallback, useRef } from "react"
import { gtagEvent } from "@/components/analytics/gtag"

interface ShippingMethod {
  id: string
  name: string
  price: number
  estimatedDelivery?: string
  carrier?: string
}

interface BillingDetails {
  firstName: string
  lastName: string
  company: string
  vatNumber: string
  country: string
  street: string
  apartment: string
  postalCode: string
  city: string
  phone: string
  email: string
}

interface ShippingAddress {
  street: string
  apartment: string
  postalCode: string
  city: string
  country: string
}

const DEFAULT_BILLING: BillingDetails = {
  firstName: '',
  lastName: '',
  company: '',
  vatNumber: '',
  country: 'België',
  street: '',
  apartment: '',
  postalCode: '',
  city: '',
  phone: '',
  email: '',
}

const normalizeMethod = (method: any): ShippingMethod => ({
  id: String(method.id ?? method.object_id ?? `${method.provider ?? 'rate'}_${method.name ?? 'shipping'}`),
  name: method.name || 'Verzendmethode',
  price: Number(method.price ?? method.amount ?? 0),
  estimatedDelivery: method.estimatedDelivery ?? method.delivery_time ?? undefined,
  carrier: method.carrier,
})

// Shared style helpers — all colors reference --md-sys-color-* tokens directly,
// same pattern as ProductFilterBlock. No local alias layer, no global CSS classes.
const fieldStyle = {
  backgroundColor: 'var(--md-sys-color-surface)',
  borderColor: 'var(--md-sys-color-outline)',
  color: 'var(--md-sys-color-on-surface)',
}

const panelStyle = {
  backgroundColor: 'var(--md-sys-color-surface-container-low)',
  borderColor: 'var(--md-sys-color-outline-variant)',
  color: 'var(--md-sys-color-on-surface)',
}

const inputClasses = "p-3 rounded-lg border w-full outline-none transition-all text-sm focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"

export function CheckoutSummary() {
  const { items, cartTotal, clearCart } = useCart()
  const { user } = useAuth()

  const [isLoaded, setIsLoaded] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  // Billing & shipping
  const [billing, setBilling] = useState<BillingDetails>(DEFAULT_BILLING)
  const [shipToDifferentAddress, setShipToDifferentAddress] = useState(false)
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    street: '', apartment: '', postalCode: '', city: '', country: 'België',
  })
  const [createAccount, setCreateAccount] = useState(false)
  const [orderNotes, setOrderNotes] = useState('')

  // Shipping methods
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([])
  const [selectedShippingId, setSelectedShippingId] = useState<string | null>(null)
  const [shippingCalculated, setShippingCalculated] = useState(false)
  const [shippingLoading, setShippingLoading] = useState(false)
  const [shippingError, setShippingError] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)

  // Track address changes to reset shipping
  const prevAddressRef = useRef<string>('')

  const selectedShippingMethod = useMemo(() => {
    if (!shippingMethods.length) return null
    if (selectedShippingId) {
      return shippingMethods.find((m) => m.id === selectedShippingId) || null
    }
    return shippingMethods[0]
  }, [selectedShippingId, shippingMethods])

  const shippingTotal = selectedShippingMethod?.price ?? 0
  const totalWithShipping = cartTotal + shippingTotal

  const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

  // Get the active delivery address (billing or separate shipping)
  const activeDeliveryAddress = useMemo(() => {
    if (shipToDifferentAddress) {
      return shippingAddress
    }
    return {
      street: billing.street,
      apartment: billing.apartment,
      postalCode: billing.postalCode,
      city: billing.city,
      country: billing.country,
    }
  }, [shipToDifferentAddress, shippingAddress, billing.street, billing.apartment, billing.postalCode, billing.city, billing.country])

  // Serialize address for change detection
  const addressFingerprint = useMemo(() => {
    const addr = activeDeliveryAddress
    return `${addr.street}|${addr.postalCode}|${addr.city}|${addr.country}`
  }, [activeDeliveryAddress])

  // Reset shipping when address changes
  useEffect(() => {
    if (prevAddressRef.current && prevAddressRef.current !== addressFingerprint) {
      setShippingCalculated(false)
      setShippingMethods([])
      setSelectedShippingId(null)
      setShippingError(null)
    }
    prevAddressRef.current = addressFingerprint
  }, [addressFingerprint])

  useEffect(() => {
    setIsLoaded(true)
    if (user?.email) {
      setBilling((prev) => ({ ...prev, email: user.email }))
    }
  }, [user?.email])

  const isAddressComplete = useCallback(() => {
    const addr = activeDeliveryAddress
    return !!(addr.street && addr.postalCode && addr.city && addr.country)
  }, [activeDeliveryAddress])

  const calculateShippingRates = async () => {
    setShippingError(null)

    if (!isAddressComplete()) {
      setShippingError('Vul een volledig afleveradres in om verzendopties te berekenen.')
      return
    }

    setShippingLoading(true)

    try {
      const addr = activeDeliveryAddress
      const res = await fetch(`${baseUrl}/api/store/shipping-methods`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          addressTo: {
            street: addr.street,
            postalCode: addr.postalCode,
            city: addr.city,
            country: addr.country,
          },
          items,
        }),
      })

      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error || 'Verzendprijzen konden niet worden opgehaald.')
      }

      const json = await res.json()
      const methods = (json.methods ?? []).map(normalizeMethod)

      if (methods.length === 0) {
        throw new Error('Geen verzendmethodes gevonden voor dit adres.')
      }

      setShippingMethods(methods)
      setSelectedShippingId(methods[0].id)
      setShippingCalculated(true)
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
    if (!billing.email) {
      setCheckoutError('Voer een geldig e-mailadres in.')
      return
    }

    setCheckoutError(null)
    setIsProcessing(true)

    try {
      const stripeItems = items.map((item) => ({
        id: item.id,
        quantity: item.quantity,
      }))

      const addr = activeDeliveryAddress

      const body = {
        items: stripeItems,
        customerEmail: billing.email,
        shippingMethod: selectedShippingMethod,
        shippingAddress: {
          street: addr.street,
          postalCode: addr.postalCode,
          city: addr.city,
          country: addr.country,
        },
        billing: {
          firstName: billing.firstName,
          lastName: billing.lastName,
          company: billing.company,
          vatNumber: billing.vatNumber,
          phone: billing.phone,
        },
        orderNotes,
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
        // Save pending purchase payload for GA4 before clearing cart & redirecting
        try {
          const pendingPurchase = {
            transaction_id: `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            value: shippingCalculated ? totalWithShipping : cartTotal,
            currency: 'EUR',
            items: items.map((item) => ({
              item_id: String(item.id),
              item_name: item.name,
              price: item.price,
              quantity: item.quantity,
            })),
          }
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('pending_ga4_purchase', JSON.stringify(pendingPurchase))
          }
          gtagEvent('begin_checkout', {
            currency: 'EUR',
            value: shippingCalculated ? totalWithShipping : cartTotal,
            items: pendingPurchase.items,
          })
        } catch (e) {
          console.warn('Failed to store pending GA4 purchase', e)
        }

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

  const updateBilling = (field: keyof BillingDetails, value: string) => {
    setBilling((prev) => ({ ...prev, [field]: value }))
  }

  const updateShipping = (field: keyof ShippingAddress, value: string) => {
    setShippingAddress((prev) => ({ ...prev, [field]: value }))
  }

  if (!isLoaded) return <div className="p-4 opacity-50">Laden...</div>

  if (items.length === 0) {
    return <p className="opacity-60">Je winkelmandje is leeg.</p>
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
      {/* LEFT COLUMN: Billing & Shipping Form */}
      <div className="space-y-8">
        {/* Factuurgegevens */}
        <section className="space-y-4 p-6 rounded-xl border shadow-sm" style={panelStyle}>
          <h2 className="text-lg font-semibold">Factuurgegevens</h2>

          <div className="grid grid-cols-2 gap-4">
            <input
              value={billing.firstName}
              onChange={(e) => updateBilling('firstName', e.target.value)}
              type="text"
              placeholder="Voornaam *"
              className={inputClasses}
              style={fieldStyle}
            />
            <input
              value={billing.lastName}
              onChange={(e) => updateBilling('lastName', e.target.value)}
              type="text"
              placeholder="Achternaam *"
              className={inputClasses}
              style={fieldStyle}
            />
          </div>

          <input
            value={billing.company}
            onChange={(e) => updateBilling('company', e.target.value)}
            type="text"
            placeholder="Bedrijfsnaam (optioneel)"
            className={inputClasses}
            style={fieldStyle}
          />

          <input
            value={billing.vatNumber}
            onChange={(e) => updateBilling('vatNumber', e.target.value)}
            type="text"
            placeholder="BTW nummer (optioneel)"
            className={inputClasses}
            style={fieldStyle}
          />

          <input
            value={billing.country}
            onChange={(e) => updateBilling('country', e.target.value)}
            type="text"
            placeholder="Land/regio *"
            className={inputClasses}
            style={fieldStyle}
          />

          <input
            value={billing.street}
            onChange={(e) => updateBilling('street', e.target.value)}
            type="text"
            placeholder="Straat en huisnummer *"
            className={inputClasses}
            style={fieldStyle}
          />

          <input
            value={billing.apartment}
            onChange={(e) => updateBilling('apartment', e.target.value)}
            type="text"
            placeholder="Appartement, suite, unit enz. (optioneel)"
            className={inputClasses}
            style={fieldStyle}
          />

          <div className="grid grid-cols-2 gap-4">
            <input
              value={billing.postalCode}
              onChange={(e) => updateBilling('postalCode', e.target.value)}
              type="text"
              placeholder="Postcode *"
              className={inputClasses}
              style={fieldStyle}
            />
            <input
              value={billing.city}
              onChange={(e) => updateBilling('city', e.target.value)}
              type="text"
              placeholder="Plaats *"
              className={inputClasses}
              style={fieldStyle}
            />
          </div>

          <input
            value={billing.phone}
            onChange={(e) => updateBilling('phone', e.target.value)}
            type="tel"
            placeholder="Telefoon"
            className={inputClasses}
            style={fieldStyle}
          />

          <input
            value={billing.email}
            onChange={(e) => updateBilling('email', e.target.value)}
            type="email"
            placeholder="E-mailadres *"
            className={inputClasses}
            style={fieldStyle}
          />
        </section>

        {/* Account aanmaken */}
        <label className="flex items-center gap-3 px-6 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={createAccount}
            onChange={(e) => setCreateAccount(e.target.checked)}
            className="w-4 h-4"
            style={{ accentColor: 'var(--md-sys-color-primary)' }}
          />
          <span className="text-sm">Een account aanmaken?</span>
        </label>

        {/* Verzenden naar ander adres */}
        <section className="space-y-4 p-6 rounded-xl border shadow-sm" style={panelStyle}>
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={shipToDifferentAddress}
              onChange={(e) => setShipToDifferentAddress(e.target.checked)}
              className="w-4 h-4"
              style={{ accentColor: 'var(--md-sys-color-primary)' }}
            />
            <span className="font-semibold">Verzenden naar een ander adres?</span>
          </label>

          {shipToDifferentAddress && (
            <div className="space-y-4 pt-2">
              <input
                value={shippingAddress.country}
                onChange={(e) => updateShipping('country', e.target.value)}
                type="text"
                placeholder="Land/regio *"
                className={inputClasses}
                style={fieldStyle}
              />
              <input
                value={shippingAddress.street}
                onChange={(e) => updateShipping('street', e.target.value)}
                type="text"
                placeholder="Straat en huisnummer *"
                className={inputClasses}
                style={fieldStyle}
              />
              <input
                value={shippingAddress.apartment}
                onChange={(e) => updateShipping('apartment', e.target.value)}
                type="text"
                placeholder="Appartement, suite, unit enz. (optioneel)"
                className={inputClasses}
                style={fieldStyle}
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  value={shippingAddress.postalCode}
                  onChange={(e) => updateShipping('postalCode', e.target.value)}
                  type="text"
                  placeholder="Postcode *"
                  className={inputClasses}
                  style={fieldStyle}
                />
                <input
                  value={shippingAddress.city}
                  onChange={(e) => updateShipping('city', e.target.value)}
                  type="text"
                  placeholder="Plaats *"
                  className={inputClasses}
                  style={fieldStyle}
                />
              </div>
            </div>
          )}
        </section>

        {/* Bestelnotities */}
        <section className="space-y-4 p-6 rounded-xl border shadow-sm" style={panelStyle}>
          <h2 className="text-lg font-semibold">Bestelnotities</h2>
          <textarea
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value)}
            placeholder="Notities over je bestelling, bijv. speciale bezorginstructies."
            rows={4}
            className={`${inputClasses} resize-none`}
            style={fieldStyle}
          />
        </section>
      </div>

      {/* RIGHT COLUMN: Order Summary */}
      <div className="space-y-6 p-6 rounded-xl border shadow-sm h-fit lg:sticky lg:top-8" style={panelStyle}>
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Bestellingsoverzicht</h2>
          {items.map((item) => (
            <div key={item.id} className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded overflow-hidden border flex-shrink-0"
                  style={{ backgroundColor: 'var(--md-sys-color-surface)', borderColor: 'var(--md-sys-color-outline-variant)' }}
                >
                  {item.image && <img src={item.image} className="w-full h-full object-cover" alt={item.name} />}
                </div>
                <div>
                  <span className="font-bold block">{item.name}</span>
                  <span className="text-xs" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>Aantal: {item.quantity}</span>
                </div>
              </div>
              <span className="font-medium">€{(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t pt-4 space-y-2" style={{ borderColor: 'var(--md-sys-color-outline-variant)' }}>
          <div className="flex justify-between text-sm" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            <span>Subtotaal</span>
            <span>€{cartTotal.toFixed(2)}</span>
          </div>
          {shippingCalculated && selectedShippingMethod && (
            <div className="flex justify-between text-sm" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              <span>Verzending</span>
              <span className={shippingTotal === 0 ? 'font-bold' : undefined}>
                {shippingTotal === 0 ? 'Free' : `€${shippingTotal.toFixed(2)}`}
              </span>
            </div>
          )}
          <div className="flex justify-between text-xl font-bold mt-4 pt-4 border-t" style={{ borderColor: 'var(--md-sys-color-outline-variant)' }}>
            <span>Totaal</span>
            <span style={{ color: 'var(--md-sys-color-primary)' }}>
              €{shippingCalculated ? totalWithShipping.toFixed(2) : cartTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Shipping Methods (shown after calculation) */}
        {shippingCalculated && shippingMethods.length > 0 && (
          <section className="space-y-3 p-4 rounded-xl border" style={panelStyle}>
            <h3 className="text-base font-semibold">Verzendmethode</h3>
            <div className="space-y-2">
              {shippingMethods.map((method) => (
                <label
                  key={method.id}
                  className="flex items-center justify-between gap-4 rounded-lg p-3 border cursor-pointer transition-all"
                  style={{
                    borderColor: selectedShippingId === method.id
                      ? 'var(--md-sys-color-primary)'
                      : 'var(--md-sys-color-outline)',
                    backgroundColor: selectedShippingId === method.id
                      ? 'color-mix(in srgb, var(--md-sys-color-primary) 10%, var(--md-sys-color-surface))'
                      : 'var(--md-sys-color-surface)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={selectedShippingId === method.id}
                      onChange={() => setSelectedShippingId(method.id)}
                      className="h-4 w-4"
                      style={{ accentColor: 'var(--md-sys-color-primary)' }}
                    />
                    <div>
                      <div className="font-semibold text-sm">{method.name}</div>
                      {method.estimatedDelivery && (
                        <p className="text-xs" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>{method.estimatedDelivery}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-semibold whitespace-nowrap">
                    {method.price === 0 ? <strong>Free</strong> : `€${method.price.toFixed(2)}`}
                  </span>
                </label>
              ))}
            </div>
          </section>
        )}

        {/* Errors */}
        {shippingError && <p className="text-sm font-medium" style={{ color: 'var(--md-sys-color-error)' }}>{shippingError}</p>}
        {checkoutError && <p className="text-sm font-medium" style={{ color: 'var(--md-sys-color-error)' }}>{checkoutError}</p>}

        {/* Single action button: Calculate shipping → then Pay */}
        {!shippingCalculated ? (
          <button
            type="button"
            onClick={calculateShippingRates}
            disabled={shippingLoading || !isAddressComplete()}
            className="w-full py-4 rounded-full font-bold text-lg transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            style={{ backgroundColor: 'var(--md-sys-color-primary)', color: 'var(--md-sys-color-on-primary)' }}
          >
            {shippingLoading ? 'Verzendopties berekenen…' : 'Verzendopties berekenen'}
          </button>
        ) : (
          <button
            onClick={handlePayment}
            disabled={isProcessing || !selectedShippingMethod}
            className="w-full py-4 rounded-full font-bold text-lg transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            style={{ backgroundColor: 'var(--md-sys-color-primary)', color: 'var(--md-sys-color-on-primary)' }}
          >
            {isProcessing ? 'Verwerken...' : 'Betalen & Bestellen'}
          </button>
        )}

        {!shippingCalculated && !isAddressComplete() && (
          <p className="text-xs text-center" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>Vul je adresgegevens in om verzendopties te berekenen.</p>
        )}
      </div>
    </div>
  )
}