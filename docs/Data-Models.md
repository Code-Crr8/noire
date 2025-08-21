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

**Fields**
- `name`: text (required, unique)
- `logo`: relationship (has-one, to Media) - Company logo image.

**SaaS Management Fields**
- `stripeCustomerId`: text (indexed, unique)
- `stripeSubscriptionId`: text (indexed, unique)
- `subscriptionStatus`: select (trialing, active, past_due, cancelled)
- `domain`: text (unique) - For custom domain mapping

**Theming Fields**
- `font`: text
- `primaryColor`, `onPrimaryColor`, `secondaryColor`, etc.

**Access Rules**
*   **Read**:
    *   `Admin`: Can read all company data.
    *   `Company Moderator` / `User`: Can read data for their own associated company.
*   **Create/Update/Delete**:
    *   `Admin Only`: Only admins can create, modify core settings of, or delete companies.

---

## 2. Media

The standard `upload` collection, now enhanced with automated Hashblur Image Placeholder generation.

*   **`alt`**: `text` (required) - Crucial for SEO and accessibility.
*   **`hashblur`**: `text` - Hashblur Image Placeholder and AVIF Conversion Note.
    *   ***Note:*** *Uploaded media will also be automatically converted to the modern and efficient AVIF format on upload for better performance and smaller file sizes.*
     ***Note:*** *Fallback format: WebP .*
*   (Payload adds `filename`, `filesize`, `mimeType`, `url`, etc. automatically, including potentially multiple URLs for different formats like the original and the AVIF version)

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can view media files, as they are needed for the public website.
*   **Create**:
    *   `Admin`: Can create media for any purpose.
    *   `Company Moderator` / `User`: Can upload media for their own company.
*   **Update/Delete**:
    *   `Admin`: Can manage all media.
    *   `Company Moderator` / `User`: Can manage media associated with their own company.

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

Additional Fields:

seoTitle: text (optional) – Custom title for search engines.

seoDescription: textarea (optional) – Meta description.

seoImage: relationship (to Media, optional) – OpenGraph / preview image.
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

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read published pages.
*   **Create/Update/Delete**:
    *   `Admin`: Can manage pages for any company.
    *   `Company Moderator`: Can manage pages for their own company.
    *   (`User` and `Customer` roles have no write access).

---

## 4. Users (Extended for Customers)

This collection manages user accounts and roles.

**Access Rules**
- Read:  
  - admin → all users  
  - authenticated → their own profile  
- Create: all (for self-registration)  
- Update:  
  - admin → all users  
  - authenticated → their own profile  
- Delete: only admin  

**Customer Profile Fields (New)**
- `addresses`: array  
  - street, city, state, postalCode, country  
  - isDefault: checkbox  
- `wishlist`: relationship (has-many, to Products)  
- `loyaltyPoints`: number (default: 0)  

**Access Rules**
*   **Read**:
    *   `Admin`: Can read all user profiles.
    *   `Company Moderator`: Can read profiles of `Users` and `Customers` associated with their company.
    *   `User`: Can read their own profile.
    *   `Customer`: Can read their own profile.
*   **Create**:
    *   `Public`: For `Customer` self-registration.
    *   `Admin`: Can create any type of user for any company.
    *   `Company Moderator`: Can create new `User` accounts for their own company.
*   **Update**:
    *   `Admin`: Can update any user.
    *   `Company Moderator`: Can update `Users` and `Customers` in their company.
    *   `User` / `Customer`: Can update their own profile.
*   **Delete**:
    *   `Admin Only`.

---

## 5. Categories

This collection defines product categories for organizing the catalog.

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read categories to browse the site.
*   **Create/Update/Delete**:
    *   `Admin`: Can manage categories for any company.
    *   `Company Moderator` / `User`: Can manage categories for their own company.



---

## 6. Posts

This collection is likely for blog posts or articles.

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read published posts.
*   **Create/Update/Delete**:
    *   `Admin`: Can manage posts for any company.
    *   `Company Moderator` / `User`: Can manage posts for their own company.

    
### Fields
    **SEO Fields (New)**
- `seoTitle`: text (optional)  
- `seoDescription`: textarea (optional)  
- `seoImage`: relationship (to Media, optional)  

---

## 7. Orders Collection (Revised)

This collection stores information about customer orders. It is designed to create a permanent, accurate record of each transaction, capturing the specific details of simple, weighted, and variable products at the moment of purchase.

### Top-Level Order Fields

*   **`orderNumber`**: `text` (required, unique, indexed)
    - A user-friendly ID for the order (e.g., "ORD-2023-0001"). This should be auto-generated by a `beforeValidate` hook to ensure uniqueness.
*   **`orderedBy`**: `relationship` (has-one, to `Users`, required)
    - The customer who placed the order.
*   **`orderDate`**: `date` (required)
    - A timestamp set to the moment the order was successfully placed.
*   **`items`**: `array` (required, see detailed structure below)
    - The list of items included in the order. This is the most critical field.
*   **`total`**: `number` (required)
    - The final total amount charged to the customer in the smallest currency unit (e.g., cents) to avoid floating-point issues.
*   **`status`**: `select` (required, default: `pending`)
    - The current state of the order in the fulfillment process.
    - Options: `pending`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`.
*   **`shippingAddress`**: `group`
    - A snapshot of the shipping address used for this order.
    - `street`: `text`
    - `city`: `text`
    - `state`: `text`
    - `postalCode`: `text`
    - `country`: `text`
*   **`paymentIntentID`**: `text` (indexed)
    - The unique transaction identifier from the payment gateway (e.g., Stripe Payment Intent ID). Essential for lookups and refunds.

### Order `items` Array Structure

Each object in this array is a detailed snapshot of a purchased item. This structure ensures that order history remains accurate even if the original products are changed or deleted.

*   **`product`**: `relationship` (has-one, to `Products`)
    - A reference to the original product document. This is useful for linking back to the product page but should **not** be the sole source of truth for order details.
*   **`productName`**: `text` (required)
    - A snapshot of the product's name at the time of purchase (e.g., "Ribeye Steak").
*   **`price`**: `number` (required)
    - The price snapshot. This is the price of a single unit: the price of the item, the price per 100g, or the price of the specific variant chosen. Stored in cents.
*   **`lineTotal`**: `number` (required)
    - The calculated total for this specific line item (`price` multiplied by quantity/weight factor). Stored in cents.
*   **`purchaseDetails`**: `blocks` (required, maxRows: 1)
    > ***Rationale:*** This block field cleanly separates the details for each product type, making the data unambiguous.

    #### Available Blocks:

    ##### Simple Item (`simpleItem`)
    *   ***Use Case:*** For tracking the purchase of a simple product.
    *   **Fields:**
        *   `quantity`: `number` (required) - The number of units purchased.
        *   `sku`: `text` - A snapshot of the product's SKU.

    ##### Weighted Item (`weightedItem`)
    *   ***Use Case:*** For tracking the purchase of a product sold by weight.
    *   **Fields:**
        *   `weight`: `number` (required) - The exact weight purchased by the customer.
        *   `unit`: `text` (required) - The unit of weight (e.g., "g", "kg").
        *   `sku`: `text` - A snapshot of the product's base SKU.

    ##### Variable Item (`variableItem`)
    *   ***Use Case:*** For tracking the purchase of a specific product variant.
    *   **Fields:**
        *   `variantName`: `text` (required) - A snapshot of the selected variant's name (e.g., "8-inch Round").
        *   `sku`: `text` - A snapshot of the variant's specific SKU.
        *   `quantity`: `number` (required, default: 1) - Typically 1, but allows for purchasing multiples of the same variant.


### Example Order Document

This example shows an order containing one of each product type, demonstrating how the `items` and `purchaseDetails` fields work together.

```json
{
  "orderNumber": "ORD-2023-1027",
  "orderedBy": "user_id_customer",
  "orderDate": "2023-10-27T10:00:00Z",
  "status": "processing",
  "total": 11245, // $112.45 stored in cents
  "items": [
    {
      "id": "item_id_1",
      "product": "product_id_steak",
      "productName": "Ribeye Steak",
      "price": 599, // price per 100g in cents
      "lineTotal": 2995, // 599 * 5 (since 500g / 100g = 5)
      "purchaseDetails": [
        {
          "blockType": "weightedItem",
          "weight": 500,
          "unit": "g",
          "sku": "BUTCH-RB-01"
        }
      ]
    },
    {
      "id": "item_id_2",
      "product": "product_id_cake",
      "productName": "Celebration Cake",
      "price": 6500, // price of the variant in cents
      "lineTotal": 6500,
      "purchaseDetails": [
        {
          "blockType": "variableItem",
          "variantName": "8-inch Round",
          "sku": "CAKE-8-RND",
          "quantity": 1
        }
      ]
    },
    {
      "id": "item_id_3",
      "product": "product_id_sourdough",
      "productName": "Artisan Sourdough Loaf",
      "price": 850, // price per loaf in cents
      "lineTotal": 1700, // 850 * 2
      "purchaseDetails": [
        {
          "blockType": "simpleItem",
          "quantity": 2,
          "sku": "BAKE-SD-01"
        }
      ]
    }
  ]
}
```

**Access Rules**
*   **Read**:
    *   `Admin`: Can read all orders.
    *   `Company Moderator` / `User`: Can read orders containing products from their company.
    *   `Customer`: Can read only their own orders.
*   **Create**:
    *   `Customer Only`: Orders are created programmatically during the checkout flow initiated by a customer.
*   **Update**:
    *   `Admin`: Can update any order.
    *   `Company Moderator` / `User`: Can update the status of orders for their company.
*   **Delete**:
    *   `Admin Only`: Orders are financial records and should generally not be deleted.

---


## 8. Products Collection (Revised)

This collection stores information about the products available for purchase. It's designed to handle different product types, such as simple items sold by unit, items sold by weight, and items with multiple selectable options (variants).

## Core Product Fields

These fields are common to all product types.

*   **`name`**: `text` (required)
    - The product name, e.g., "Ribeye Steak", "Sourdough Loaf".
*   **`slug`**: `text` (required, indexed, unique)
    - A URL-friendly version of the name, automatically generated from the name, e.g., "ribeye-steak".
*   **`company`**: `relationship` (has-one, to `Companies`, required)
    - Ensures this product belongs to a specific company.
*   **`description`**: `richText`
    - A detailed description of the product.
*   **`categories`**: `relationship` (has-many, to `Categories`)
    - The categories this product belongs to.
*   **`media`**: `relationship` (has-many, to `Media`)
    - Product images. The first image in the list can be used as the primary display image.
*   **`status`**: `select` (required, default: `draft`)
    - Options: `draft`, `published`

### Product Type & Pricing

This `blocks` field is the core of the solution. It allows you to choose a different set of fields depending on how the product is sold. This field should be configured with `maxRows: 1` to ensure a product can only be of one type.

*   **`productType`**: `blocks` (required, `maxRows: 1`)
    > ***Rationale:*** This allows content managers to define how a product is priced and sold. Is it a single item with a fixed price, something sold by weight, or an item with user-selectable options like size or flavor?

#### Available Blocks:

##### Simple Product (`simple`)
*   ***Use Case:*** For items sold as a single unit with a fixed price, like a loaf of bread, a single croissant, or a bottle of sauce.
*   **Fields:**
    *   `price`: `number` (required) - The price of the item.
    *   `sku`: `text` - Optional Stock Keeping Unit for inventory tracking.
    *   `stock`: `number` (required, default: 0) - How many units are available. Use `-1` for infinite stock.

##### Weighted Product (`weighted`)
*   ***Use Case:*** For items sold by weight, like steaks, ground beef, or deli meats. The final price is calculated based on the weight selected by the customer.
*   **Fields:**
    *   `pricePerUnit`: `number` (required) - The price for a single unit of weight (e.g., price per 100g or per kg).
    *   `unit`: `select` (required)
        - Options: `"g"`, `"kg"`, `"oz"`, `"lb"`
    *   `minOrderWeight`: `number` (optional) - The smallest amount a customer can order (in the selected `unit`).
    *   `weightIncrement`: `number` (optional) - The steps a customer can select in (e.g., 50g increments).
    *   `sku`: `text` - Optional base SKU.
    *   `stockInGrams`: `number` (required) - Total available stock measured in a consistent base unit (grams is recommended) to be converted on the frontend.

##### Variable Product (`variable`)
*   ***Use Case:*** For items with options that change the price, SKU, or image, like a "Celebration Cake" with Size and Frosting options, or a T-shirt with Size and Color options.
*   **Fields:**
    *   `variants`: `array` (required, minRows: 1)
        - **Fields within each variant row:**
            *   `name`: `text` (required) - A descriptive name for the variant, e.g., "Small / Chocolate Frosting", "8-inch Round".
            *   `price`: `number` (required) - The specific price for this variant.
            *   `sku`: `text` - The unique SKU for this variant.
            *   `stock`: `number` (required, default: 0) - The available stock for this specific variant.
            *   `image`: `relationship` (has-one, to `Media`) - An optional image that is specific to this variant.

### Example Data Structures

#### 1. A Simple Product (Sourdough Loaf)

```json
{
  "name": "Artisan Sourdough Loaf",
  "slug": "artisan-sourdough-loaf",
  "company": "company_id_baker",
  "status": "published",
  "productType": [
    {
      "blockType": "simple",
      "price": 8.50,
      "sku": "BAKE-SD-01",
      "stock": 50
    }
  ]
}
```

#### 2. A Weighted Product (Ribeye Steak)

```json
{
  "name": "Ribeye Steak",
  "slug": "ribeye-steak",
  "company": "company_id_butcher",
  "status": "published",
  "productType": [
    {
      "blockType": "weighted",
      "pricePerUnit": 5.99,
      "unit": "100g",
      "minOrderWeight": 200,
      "weightIncrement": 50,
      "sku": "BUTCH-RB-01",
      "stockInGrams": 25000
    }
  ]
}
```

#### 3. A Variable Product (Celebration Cake)

```json
{
  "name": "Celebration Cake",
  "slug": "celebration-cake",
  "company": "company_id_baker",
  "status": "published",
  "productType": [
    {
      "blockType": "variable",
      "variants": [
        {
          "id": "variant_id_1",
          "name": "6-inch Round",
          "price": 45.00,
          "sku": "CAKE-6-RND",
          "stock": 10
        },
        {
          "id": "variant_id_2",
          "name": "8-inch Round",
          "price": 65.00,
          "sku": "CAKE-8-RND",
          "stock": 8
        },
        {
          "id": "variant_id_3",
          "name": "10-inch Round",
          "price": 85.00,
          "sku": "CAKE-10-RND",
          "stock": 5
        }
      ]
    }
  ]
}
```

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read published products.
*   **Create/Update/Delete**:
    *   `Admin`: Can manage products for any company.
    *   `Company Moderator` / `User`: Can manage products for their own company.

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

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read header data to render the navigation.
*   **Create/Update/Delete**:
    *   `Admin`: Can manage headers for any company.
    *   `Company Moderator`: Can manage the header for their own company.

---

## 10. Footer Collection

This collection defines the footer navigation and content for each company's storefront.

### Fields:

*   **`company`**: `relationship` (has-one, to `Companies`, required, unique) - Links to the company this footer belongs to.
*   **`footerNavigation`**: `array` - Configurable footer links.
    *   **Fields within array items:**
        *   `label`: `text` (required)
        *   `href`: `text` (required)

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read footer data.
*   **Create/Update/Delete**:
    *   `Admin`: Can manage footers for any company.
    *   `Company Moderator`: Can manage the footer for their own company.

---

## 11. Cart Collection (New)

For persistent carts across sessions/devices.

**Fields**
- `user`: `relationship` (to `Users`, optional for guest carts)
- `company`: `relationship` (to `Companies`, required)
- `items`: `array`
  - `product`: `relationship` (to `Products`)
  - `variantId`: `text` (optional)
  - `quantity`: `number`
- `lastUpdated`: `date`

**Access Rules**
*   **Create**:
    *   `Public`: Any user or guest can create a cart.
*   **Read/Update**:
    *   `Admin`: Can read/update any cart (for support purposes).
    *   `Owner`: The `Customer` who owns the cart (or guest via session) can read/update their own cart.
*   **Delete**:
    *   `System Only`: Carts are automatically deleted after checkout or expiry.


---

## 12. Discounts Collection (New)

For coupons and promotions.

**Fields**
- `company`: `relationship` (to `Companies`, required)
- `code`: `text` (unique, required)
- `type`: `select` (percentage, fixed, freeShipping)
- `value`: `number`
- `minOrderTotal`: `number` (optional)
- `startDate / endDate`: `date`
- `usageLimit`: `number` (optional)
- `appliesTo`: `relationship` (has-many, to `Products` or `Categories`)

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read discount information (necessary to validate codes on the front-end).
*   **Create/Update/Delete**:
    *   `Admin`: Can manage discounts for any company.
    *   `Company Moderator`: Can manage discounts for their own company.

---

## 13. ShippingMethods Collection (New)

Per-company shipping options.

**Fields**
- `company`: `relationship` (to `Companies`, required)
- `name`: `text`
- `price`: `number` (in cents)
- `estimatedDelivery`: `text`
- `isDefault`: `checkbox`

**Access Rules**
*   **Read**:
    *   `Public`: Anyone can read shipping methods (necessary for guests at checkout).
*   **Create/Update/Delete**:
    *   `Admin`: Can manage shipping methods for any company.
    *   `Company Moderator`: Can manage shipping methods for their own company.


---

## 14. Payments Collection (New)

Permanent payment transaction records.

**Fields**
- `order`: `relationship` (to `Orders`, required)
- `amount`: `number` (cents, required)
- `currency`: `text` (default: USD)
- `provider`: `select` (Stripe, PayPal, etc.)
- `transactionId`: `text` (unique)
- `status`: `select` (pending, authorized, captured, refunded, failed)
- `rawResponse`: `json`

**Access Rules**
*   **Create**:
    *   `System Only`: Payments are created programmatically by the server.
*   **Read**:
    *   `Admin`: Can read all payment records.
    *   `Company Moderator`: Can read payments associated with orders from their company.
    *   `Owner`: The `Customer` who owns the associated order can read their own payment records.
*   **Update**:
    *   `Admin`: Can update any payment record (e.g., to process a refund).
    *   `Company Moderator`: Can update the status of payments for their own company's orders.
*   **Delete**:
    *   `Admin Only`: Deletion is highly restricted for auditing purposes.
 ---