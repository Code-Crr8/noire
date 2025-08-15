# Data Models (Payload CMS Collections & Globals)

This document defines the structure of our data within Payload CMS. The architecture is designed to support a multi-tenant site-builder, allowing each company to define its own branding and page layouts.

## The "Initial Load" Concept & Page Building

A primary goal is to fetch all necessary data to render a page for a specific company in a single, cacheable API call. This includes that company's branding, site navigation, and the page's unique layout.

Crucially, requests to the backend will need to include a company identifier (e.g., a subdomain in the URL like `company1.ourplatform.com`, or a custom header) to ensure that only data relevant to that company is returned.

We achieve this with two key additions:

1.  A new **`Pages` collection** that uses a `blocks` field. This acts as a page builder, allowing users to dynamically assemble pages from a predefined set of components (e.g., Hero, Featured Products, CTA).
2.  An **`afterChange` hook** on the `Media` collection to automatically generate Low-Quality Image Placeholders (LQIP) for better front-end performance.
3.  Configuring Payload CMS access control and queries to automatically filter data based on the incoming company identifier.

When a user visits a page (e.g., a company's homepage), the front-end will make a single request to the `Pages` collection, filtering by the company and the page slug. This one response will contain everything needed to construct the page.

---

## 1. Companies

This collection represents the SaaS tenants—the companies using the platform. It holds their branding and core SaaS subscription info.

*   **`name`**: `text` (required, unique)
*   **`logo`**: `relationship` (has-one, to `Media`) - Company logo image.

#### SaaS Management Fields
*   **`stripeCustomerId`**: `text` (indexed, unique) - The ID from Stripe for billing this company.
*   **`stripeSubscriptionId`**: `text` (indexed, unique) - The ID of their active subscription.
*   **`subscriptionStatus`**: `select` (options: `trialing`, `active`, `past_due`, `cancelled`)
*   **`domain`**: `text` (unique) - For custom domain mapping (e.g., `shop.theircompany.com`).

#### Theming Fields
*   **`font`**: `text` - Name of the preferred font.
*   **`primaryColor`**, **`onPrimaryColor`**, **`secondaryColor`**, etc. - (All previous color fields remain here)

---

## 2. Media

The standard `upload` collection, now enhanced with automated LQIP generation.

*   **`alt`**: `text` (required) - Crucial for SEO and accessibility.
*   **`lqip`**: `text` - Low-Quality Image Placeholder.
    *   ***Note:*** *This is a Base64-encoded, tiny version of the image. It will be auto-generated on upload using a Payload `afterChange` hook and a library like `sharp`. This gives the frontend an instant, blurry placeholder to show while the full-resolution image loads.*
*   (Payload adds `filename`, `filesize`, `mimeType`, `url`, etc. automatically)

---

## 3. Pages

This is the core of the site-builder. Each document in this collection represents a unique page (like a Homepage or About Us page) for a specific company.

-   **`title`**: `text` (required, e.g., "Homepage", "About Us")
*   **`slug`**: `text` (required, indexed, e.g., "home", "about-us") - Used for routing.
*   **`company`**: `relationship` (has-one, to `Companies`, required) - Ensures this page belongs to a specific company.
*   **`layout`**: `blocks`
    *   ***Rationale:*** *This is the page builder. It's an array of "blocks" that the admin can add, remove, and reorder. Each block represents a component on the front-end.*
    *   **Available Blocks:**
        *   **Hero Block (`hero`)**: For a big, impressive introduction.
            *   `headline`: `text`
            *   `subheadline`: `text`
            *   `backgroundImage`: `relationship` (has-one, to `Media`)
            *   `cta`: `group`
                *   `label`: `text` (e.g., "Shop Now")
                *   `href`: `text`
        *   **Content Block (`content`)**: For free-form text and images.
            *   `columns`: `array`
                *   `content`: `richText`
        *   **Featured Products Block (`featuredProducts`)**: To showcase specific items.
            *   `headline`: `text`
            *   `products`: `relationship` (has-many, to `Products`)
        *   **Call to Action Block (`cta`)**: A simple banner to drive engagement.
            *   `headline`: `text`
            *   `button`: `group`
                *   `label`: `text`
                *   `href`: `text`

#### Filtering & Access Control

*   **Company Filtering:** All queries to the `Pages` collection will be automatically filtered based on the `company` relationship, matching the company identifier provided in the request (e.g., from the subdomain). This ensures that one company cannot access the pages of another.
*   **Access Control:** Read access will be restricted to authenticated users belonging to the `company` the page is associated with, or potentially publicly accessible depending on the page's settings (TBD). Write access will be restricted to admin users or users within the company with appropriate permissions.

---

(Sections 4-9 for Users, Categories, Products, Orders, Carts, and Promotions remain unchanged)

---

## Globals

Globals are for single-instance, site-wide data.

### Site Settings (Global)

*   **`mainNavigation`**: `blocks`
    *   ***Rationale:*** *Using a `blocks` field here instead of a simple `array` allows for defining different types of navigation items. This gives the CMS user the flexibility to mix standard text links with special components like a cart icon or a login button, all in one reorderable list.*
    *   **Available Blocks:**
        *   **Link (`link`)**: A standard navigation link.
            *   `label`: `text` (required)
            *   `href`: `text` (required)
        *   **Cart Icon (`cartIcon`)**: A special component that renders the cart icon.
            *   `href`: `text` (required) - The URL to the cart page (e.g., `/cart`).
        *   **Login Button (`loginButton`)**: A special component for user authentication.
            *   `label`: `text` (required, e.g., "Log In")
            *   *(Note: The link for this can be a static `/login` or it can trigger a frontend modal, giving you implementation flexibility.)*
*   **`footerNavigation`**: `array`
    *   **`label`**: `text` (required)
    *   **`href`**: `text` (required)