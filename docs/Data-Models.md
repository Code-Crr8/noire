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

### Access Rules:

*   **Read:**
    *   admin → all companies
    *   company-moderator → only companies they are associated with
    *   (No user / Regular user → no access)
*   **Create/Update/Delete:**
    *   Only admin.

---

## 2. Media

The standard `upload` collection, now enhanced with automated LQIP generation.

*   **`alt`**: `text` (required) - Crucial for SEO and accessibility.
*   **`lqip`**: `text` - Low-Quality Image Placeholder.
    *   ***Note:*** *This is a Base64-encoded, tiny version of the image. It will be auto-generated on upload using a Payload `afterChange` hook and a library like `sharp`. This gives the frontend an instant, blurry placeholder to show while the full-resolution image loads.*
*   (Payload adds `filename`, `filesize`, `mimeType`, `url`, etc. automatically)

### Access Rules:

*   **Read:**
    *   admin → all media
    *   company-moderator / user → only media from their company
*   **Create:**
    *   admin / company-moderator
*   **Update/Delete:**
    *   admin → all media
    *   company-moderator → only media from their company

---

## 3. Pages

This is the core of the site-builder. Each document in this collection represents a unique page (like a Homepage or About Us page) for a specific company.

-   **`title`**: `text` (required, e.g., "Homepage", "About Us")
*   **`slug`**: `text` (required, indexed, e.g., "home", "about-us") - Used for routing.
*   **`company`**: `relationship` (has-one, to `Companies`, required) - Ensures this page belongs to a specific company.
*   **`layout`**: `blocks`
    *   ***Rationale:*** *This is the page builder. It's an array of "sections" that contain flexible grid-based layouts. Each section can contain multiple blocks arranged side-by-side or in various grid configurations.*
    *   **Available Blocks:**
        *   **Section Block (`section`)**: Container for grid-based layouts
            *   `gridConfig`: `select` (required)
                *   Options: `"1-col"`, `"2-col"`, `"3-col"`, `"4-col"`, `"2-1"`, `"1-2"`, `"1-1-1"`, `"custom"`
            *   `gap`: `select` (spacing between grid items)
                *   Options: `"none"`, `"small"`, `"medium"`, `"large"`
            *   `padding`: `group`
                *   `top`: `select` (Options: `"none"`, `"small"`, `"medium"`, `"large"`)
                *   `bottom`: `select` (Options: `"none"`, `"small"`, `"medium"`, `"large"`)
            *   `backgroundColor`: `text` (optional, hex color)
            *   `blocks`: `array` - Array of content blocks within this section
                *   `block`: `blocks` (nested blocks for grid items)

        *   **Hero Block (`hero`)**: For a big, impressive introduction.
            *   `headline`: `text`
            *   `subheadline`: `text`
            *   `alignment`: `select`
                *   Options: `"left"`, `"center"`, `"right"`
            *   `backgroundImage`: `relationship` (has-one, to `Media`)
            *   `overlay`: `group`
                *   `enabled`: `checkbox`
                *   `color`: `text` (hex color)
                *   `opacity`: `number` (0-100)
            *   `cta`: `group`
                *   `label`: `text` (e.g., "Shop Now")
                *   `href`: `text`
                *   `style`: `select`
                    *   Options: `"primary"`, `"secondary"`, `"outline"`

        *   **Content Block (`content`)**: For free-form text and images.
            *   `content`: `richText`
            *   `alignment`: `select`
                *   Options: `"left"`, `"center"`, `"right"`

        *   **Image Block (`image`)**: For standalone images
            *   `image`: `relationship` (has-one, to `Media`)
            *   `alt`: `text`
            *   `caption`: `text` (optional)
            *   `aspectRatio`: `select`
                *   Options: `"auto"`, `"1:1"`, `"4:3"`, `"16:9"`, `"3:2"`

        *   **Featured Products Block (`featuredProducts`)**: To showcase specific items.
            *   `headline`: `text` (optional)
            *   `products`: `relationship` (has-many, to `Products`)
            *   `displayStyle`: `select`
                *   Options: `"carousel"`, `"grid"`, `"list"`
            *   `showPagination`: `checkbox` (for carousel)
            *   `itemsPerRow`: `select` (for grid)
                *   Options: `"2"`, `"3"`, `"4"`, `"auto"`

        *   **Product Categories Block (`productCategories`)**: To display category grids
            *   `headline`: `text` (optional)
            *   `categories`: `relationship` (has-many, to `Categories`)
            *   `displayStyle`: `select`
                *   Options: `"grid"`, `"carousel"`
            *   `gridColumns`: `select`
                *   Options: `"2"`, `"3"`, `"4"`, `"auto"`

        *   **Call to Action Block (`cta`)**: A simple banner to drive engagement.
            *   `headline`: `text`
            *   `subheadline`: `text` (optional)
            *   `backgroundImage`: `relationship` (has-one, to `Media`)
            *   `backgroundColor`: `text` (hex color, used if no background image)
            *   `textColor`: `text` (hex color)
            *   `alignment`: `select`
                *   Options: `"left"`, `"center"`, `"right"`
            *   `button`: `group`
                *   `label`: `text`
                *   `href`: `text`
                *   `style`: `select`
                    *   Options: `"primary"`, `"secondary"`, `"outline"`

        *   **Spacer Block (`spacer`)**: For adding vertical space
            *   `height`: `select`
                *   Options: `"small"`, `"medium"`, `"large"`, `"xlarge"`

        *   **Navigation Block (`navigation`)**: For in-page navigation or menus
            *   `links`: `array`
                *   `label`: `text`
                *   `href`: `text`
                *   `isExternal`: `checkbox`
            *   `style`: `select`
                *   Options: `"horizontal"`, `"vertical"`, `"pills"`, `"underline"`

### Grid Configuration Examples

The `gridConfig` field in Section blocks supports these layouts:

- **`"1-col"`**: Single full-width column
- **`"2-col"`**: Two equal columns (50% / 50%)
- **`"3-col"`**: Three equal columns (33% / 33% / 33%)
- **`"4-col"`**: Four equal columns (25% / 25% / 25% / 25%)
- **`"2-1"`**: Two-thirds + one-third (66% / 33%)
- **`"1-2"`**: One-third + two-thirds (33% / 66%)
- **`"1-1-1"`**: Three equal columns optimized for content
- **`"custom"`**: Allows for custom CSS grid template definition

### Example Page Structure

```json
{
  "title": "Homepage",
  "slug": "home",
  "company": "company_id",
  "layout": [
    {
      "blockType": "section",
      "gridConfig": "1-col",
      "padding": { "top": "none", "bottom": "medium" },
      "blocks": [
        {
          "blockType": "hero",
          "headline": "Headline goes here.",
          "subheadline": "Subhead goes here.",
          "alignment": "center",
          "cta": {
            "label": "Shop now.",
            "href": "/shop",
            "style": "primary"
          }
        }
      ]
    },
    {
      "blockType": "section",
      "gridConfig": "1-col",
      "gap": "medium",
      "padding": { "top": "medium", "bottom": "medium" },
      "blocks": [
        {
          "blockType": "featuredProducts",
          "headline": "Featured",
          "displayStyle": "carousel",
          "showPagination": true
        }
      ]
    },
    {
      "blockType": "section",
      "gridConfig": "4-col",
      "gap": "medium",
      "padding": { "top": "medium", "bottom": "large" },
      "blocks": [
        {
          "blockType": "productCategories",
          "gridColumns": "4"
        }
      ]
    }
  ]
}
```

#### Filtering & Access Control

*   **Company Filtering:** All queries to the `Pages` collection will be automatically filtered based on the `company` relationship, matching the company identifier provided in the request (e.g., from the subdomain). This ensures that one company cannot access the pages of another.
*   **Access Control:** Read access will be restricted to authenticated users belonging to the `company` the page is associated with, or potentially publicly accessible depending on the page's settings (TBD). Write access will be restricted to admin users or users within the company with appropriate permissions.

#### Frontend Implementation Notes

The frontend should render sections as CSS Grid containers with the appropriate `grid-template-columns` based on the `gridConfig`. This allows for:

1. **Responsive Design**: Grid configurations can be adjusted for different breakpoints
2. **Flexible Layouts**: Content blocks can be arranged side-by-side or stacked
3. **Consistent Spacing**: Gap and padding settings ensure uniform spacing
4. **Visual Hierarchy**: Different section configurations create visual interest

The Section block acts as a container that defines the grid structure, while the nested blocks provide the actual content. This separation allows for maximum flexibility while maintaining a clean, organized structure.


## 4. Users

This collection manages user accounts and roles.

### Access Rules:

*   **Read:**
    *   `admin` → `all users`
    *   `authenticated` → their own user profile
    *   `Customers` -> none
*   **Create:**
    *   `All` (for self-registration)
     *   `Customers` -> none
*   **Update:**
    *   `admin` → `all users`
    *   `authenticated` → their own user profile
     *   `Customers` -> none
*   **Delete:**
    *   Only `admin`.
     *   `Customers` -> none

---

## 5. Categories

This collection defines product categories for organizing the catalog.

### Access Rules:

*   **Read:**
    *   All authenticated users and public.
*   **Create/Update/Delete:**
    *   Only admin.

---

## 6. Posts

This collection is likely for blog posts or articles.

### Access Rules:

*   **Read:**
    *   All authenticated users and public (for published posts).
*   **Create/Update/Delete:**
    *   Only admin.

---

## 7. Orders Collection

This collection stores information about customer orders.

### Each order references:

*   user (relationship to Users collection - customer who placed it)
*   items (array of objects, each with:)
    *   product (relationship to Products collection)
    *   quantity (number)
    *   priceAtPurchase (number - price at the time of order)

### Access Rules:

*   **Read:**
    *   admin → all orders
    *   company-moderator → orders that include products from their company
    *   customer → only their own orders
*   **Create:**
    *   Only customer role (via checkout flow)
*   **Update/Delete:**
    *   Only admin.

---

## 8. Products Collection

This collection stores information about the products available for purchase.

### Each product references:

*   category (relationship to Categories collection)
*   media (relationship to Media collection - for product images)

### Access Rules:

*   **Read:**
    *   All authenticated users and public (for browsing)
*   **Create/Update/Delete:**
    *   admin → all products
    *   company-moderator → products from their company

---

## 9. Header Collection

This collection defines the main navigation for each company's storefront.

### Fields:

*   **`company`**: `relationship` (has-one, to `Companies`, required, unique) - Links to the company this header belongs to.
*   **`navItems`**: `blocks` - Configurable navigation items.
    *   **Available Blocks:**
        *   **Link (`link`)**: A standard navigation link.
            *   `label`: `text` (required)
            *   `href`: `text` (required)
        *   **Cart Icon (`cartIcon`)**: A special component that renders the cart icon.
            *   `href`: `text` (required) - The URL to the cart page (e.g., `/cart`).
        *   **Login Button (`loginButton`)**: A special component for user authentication.
            *   `label`: `text` (required, e.g., "Log In")

### Access Rules (from code):

*   **Read:**
    *   admin → all headers
    *   company-moderator / user → only headers from their company
*   **Create/Update/Delete:**
    *   Only admin.

---

## 10. Footer Collection

This collection defines the footer navigation and content for each company's storefront.

### Fields:

*   **`company`**: `relationship` (has-one, to `Companies`, required, unique) - Links to the company this footer belongs to.
*   **`footerNavigation`**: `array` - Configurable footer links.
    *   **Fields within array items:**
        *   `label`: `text` (required)
        *   `href`: `text` (required)

### Access Rules:

*   **Read:**
    *   admin → all footers
    *   company-moderator / user → only footers from their company
*   **Create/Update/Delete:**
    *   Only admin.

---

## Globals

Globals are for single-instance, site-wide data.

### Site Settings (Global)

(This section is now empty as Header and Footer are collections.)
