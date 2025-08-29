# API Design

This document outlines the design and usage of the API for our application, which is designed to serve multiple companies from a single backend instance. The backend is powered by Payload CMS, which provides comprehensive REST and GraphQL APIs out of the box.

The base URL for the API in a local development environment is `http://localhost:3000/api`. Data access and filtering for specific companies will be managed primarily through Payload's access control and query parameters, assuming relevant fields (like a `company` ID or slug) are present on collections.

---

## 1. Authentication

API requests are authenticated in two primary ways:

*   **Admin / Server-to-Server:** For actions performed by our Next.js backend (like seeding data or admin tasks), we will use a static API Key generated within the Payload admin panel for a specific user.

*   **Customer / Client-Side:** For actions performed by a logged-in customer (like viewing their order history or managing their account), authentication is handled via secure, HTTP-only cookies managed by Payload's built-in authentication system. The frontend will make requests to `/api/users/login` and `/api/users/logout` to manage sessions.

---

## 2. Key REST Endpoints

Below are examples of the primary REST endpoints we will use. Payload's `where` query parameter is extremely powerful for filtering.

### Products

*   **Fetch all products:**
    `GET /api/products`

*   **Fetch a single product by its slug:**
    `GET /api/products?where[slug][equals]=my-awesome-product`

*   **Fetch all featured products:**
    `GET /api/products?where[isFeatured][equals]=true`

*   **Fetch products in a specific category (by category ID):**
    `GET /api/products?where[category][equals]=60c7c9b9c1e1b3001f8e8e8e`

### Categories

*   **Fetch all categories:**
    `GET /api/categories`

### Pages

*   **Fetch lazy-loaded sections for a page:**
    `GET /api/page/{slug}/sections`
    *   **Purpose:** Used for lazy-loading additional content sections of a page after the initial page load. This endpoint returns a normalized array of section components and their properties, including section-level styling and nested block data.
    *   **Parameters:**
        *   `slug`: The slug of the page for which to fetch sections.
    *   **Response:** An array of section objects, each containing `component` (e.g., "Section"), `props` (section-level styling), and `children` (an array of inner block components with their own props).

*   **Fetch remaining mobile sections for a page:**
    `GET /api/page/{slug}/remaining-mobile-sections`
    *   **Purpose:** Used for lazy-loading additional content sections specifically for mobile devices, typically content that appears below the initial "above-the-fold" view.
    *   **Parameters:**
        *   `slug`: The slug of the page for which to fetch sections.
    *   **Response:** An array of section objects, similar to the `/sections` endpoint, but tailored for mobile layouts.

### Orders

*   **Fetch orders for the logged-in user:**
    `GET /api/orders` (Requires auth cookie)
    *Payload's access control on the `Orders` collection will automatically filter this to the current user.*

*   **Create a new order:**
    `POST /api/orders` (Requires auth cookie)
    *This will be handled by a custom endpoint after successful payment.*

---

## 3. Custom Endpoints

For complex, multi-step operations like payment processing, we will create custom endpoints in Payload.

*   **Endpoint:** `POST /api/create-payment-intent`
*   **Purpose:** To securely create a Stripe payment intent on the server before the user confirms their purchase on the client.
*   **Request Body:** `{ cart: [{ productID: '...', quantity: 2 }, ...] }`
*   **Response:** `{ clientSecret: 'pi_...' }`

---

## 4. GraphQL API

Payload also exposes a GraphQL endpoint at `/api/graphql`. This is the recommended approach for the Next.js frontend to fetch data for pages, as it allows us to get all the data we need (e.g., product details and related products) in a single, efficient network request.

**Example Query:**
```graphql
query GetProductBySlug($slug: String!) {
  Products(where: { slug: { equals: $slug } }) {
    docs {
      id
      name
      description
      price
      images {
        url
        alt
      }
    }
  }
}
```