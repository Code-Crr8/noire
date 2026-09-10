# Google Analytics (GA4) — Cuisine Clément

This file documents the Google Analytics setup used by the Cuisine Clément Next.js app.

## Configuration
- Set the company's GA4 Measurement ID (e.g. `G-XXXXXXXXXX`) in the `GA4 Measurement ID` field in the Payload `Companies` collection.
- The storefront loads the company-specific ID through `/api/store/theme`; `NEXT_PUBLIC_GA_ID` is no longer used.

## What is installed
- `src/components/analytics/CookieConsentProvider.tsx` — shows a cookie consent banner, blocks GA until analytics consent is granted, and exposes an optional footer privacy settings link.
- `src/components/analytics/GoogleAnalytics.tsx` — injects `gtag.js` and configures GA for SPA routing only after explicit analytics consent.

- `src/components/blocks/FooterBlock.tsx` — optional footer block that can show text and a privacy settings button.
- `src/components/analytics/useProductAnalytics.tsx` — hook that sends `view_item` (on visibility), hover engagement, and `select_item` (on click).
- `src/components/analytics/PurchaseTracker.tsx` — sends `purchase` events on the success page; falls back to the local cart (`cuisine_cart`) when URL params are absent.
- `src/components/analytics/gtag.ts` — helper `gtagEvent()` for sending events.

## Events implemented
- `view_item` — fired when product card becomes visible (IntersectionObserver).
- `view_item` (engagement: 'hover') — fired on product hover.
- `select_item` — fired when user clicks a product card/link.
- `add_to_cart` — fired when user adds a product to cart (from `AddToCartControl`).
- `purchase` — fired on the success page; uses URL params or the saved cart as fallback.

## SPA behavior
The GA integration uses `send_page_view: false` on initial config and manually calls `gtag('config', GA_ID, { page_path })` on client navigation. This avoids duplicate page_view events in Next.js client routing.

The app also shows a consent banner before analytics are enabled. Google Analytics is not loaded until the user explicitly accepts cookies.

## How to verify locally
1. Start the dev server: `pnpm dev` (in the workspace root).
2. Open the site, open DevTools → Network, filter `g/collect` or search for `gtag/js?id=`.
3. In the console, check `!!window.gtag` and try:
   ```js
   window.gtag('event', 'test_event', { value: 1 })
   ```
4. Use GA4 Realtime or DebugView (if you enable debug mode) to see incoming events.

## Next improvements (optional)
- Add `item_category`, `currency` and additional item-level fields to payloads.
- Implement server-side Measurement Protocol for resilient purchase delivery (avoids ad-blockers).

If you want I can add any of the optional improvements above.
