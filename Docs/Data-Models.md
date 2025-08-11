# Data Models (Payload CMS Collections)

This document defines the structure of our data collections within Payload CMS. Each section represents a collection in our `payload.config.ts`.

---

## 1. Users

This collection will manage both customers and admins. Payload's built-in `auth` functionality will be enabled.

*   **`email`**: `email` (required, unique)
*   **`password`**: `text` (handled by Payload auth)
*   **`name`**: `text`
*   **`role`**: `select` (options: `admin`, `customer`) - Used to control access to the admin panel and potentially other features.

---

## 2. Media

This is Payload's standard `upload` collection for handling all images and site assets. We will use this for product images and promotional banners.

*   **`alt`**: `text` (required) - Crucial for SEO and accessibility.
*   (Payload adds `filename`, `filesize`, `mimeType`, `url`, etc. automatically)

---

## 3. Categories

A simple collection for organizing products.

*   **`name`**: `text` (required, unique)
*   **`slug`**: `text` (required, unique, auto-generated from `name`) - Used for clean URLs.

---

## 4. Products

The core collection for our store's inventory.

*   **`name`**: `text` (required)
*   **`slug`**: `text` (required, unique, auto-generated from `name`)
*   **`description`**: `richText` - A full-featured editor for product details.
*   **`images`**: `relationship` (has-many, to `Media`) - A gallery of product images.
*   **`category`**: `relationship` (has-one, to `Categories`)
*   **`isFeatured`**: `checkbox` - A flag to mark products for the homepage.
*   **`options`**: `array` (This field allows for variants like size, color, or weight. If a product has only one version, create a single option.)
    *   **`name`**: `text` (required, e.g., "Standard", "Large", "500g")
    *   **`price`**: `number` (required, in cents)
    *   **`sku`**: `text` (unique)
    *   **`inventory`**: `number`

---

## 5. Orders

This collection will store customer order information after a successful checkout. Access will be locked down to admins and the user who placed the order.

*   **`orderedBy`**: `relationship` (has-one, to `Users`)
*   **`items`**: `array` - A list of products in the order.
    *   **`product`**: `relationship` (has-one, to `Products`)
    *   **`quantity`**: `number`
    *   **`price`**: `number` - The price of the product at the time of purchase (in cents).
*   **`total`**: `number` (required) - The total order amount in cents.
*   **`shippingAddress`**: `group`
    *   **`street`**: `text`
    *   **`city`**: `text`
    *   **`state`**: `text`
    *   **`postalCode`**: `text`
    *   **`country`**: `text`
*   **`status`**: `select` (options: `pending`, `processing`, `shipped`, `delivered`, `cancelled`)
*   **`stripePaymentIntentID`**: `text` (required, unique) - For referencing the transaction in Stripe.

---

This structure provides a solid foundation for our MVP features. We can expand on this later with variants, reviews, and more complex relationships.