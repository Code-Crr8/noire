# Features & Minimum Viable Product (MVP)

This document outlines the core features required for the first launchable version of the e-commerce application (the MVP), as well as potential features for future releases.

## MVP: Core Features

The goal of the MVP is to provide a complete end-to-end shopping experience.

### Customer-Facing Features

*   **Homepage**:
    *   Display featured products.
    *   Show promotional banners or hero images.
    *   Links to main product categories.
*   **Product Listing Page (PLP)**:
    *   View a grid or list of products in a category.
    *   Basic filtering (e.g., by category).
    *   Basic sorting (e.g., by price, newness).
*   **Product Detail Page (PDP)**:
    *   View product images, name, price, and description.
    *   Select product variants (e.g., size, color).
    *   "Add to Cart" button.
*   **Shopping Cart**:
    *   View all items in the cart.
    *   Update item quantities or remove items.
    *   View subtotal and estimated shipping.
    *   Proceed to checkout.
*   **Checkout**:
    *   Guest checkout functionality.
    *   Enter shipping and billing information.
    *   Secure payment processing (via Stripe).
    *   Order summary and confirmation.
*   **User Accounts**:
    *   User registration and login.
    *   View past order history.

### Admin-Facing Features (via Payload CMS)

*   **Product Management**: Create, Read, Update, Delete (CRUD) products, including variants, pricing, and inventory.
*   **Category Management**: CRUD for product categories.
*   **Order Management**: View incoming orders and customer details.
*   **Media Management**: Upload and manage product images and site assets.
*   **Homepage Management**: Ability to select which products are "featured" and update hero banners.

## MVP: Remaining Tasks

To complete the MVP, the following tasks need to be addressed:

*   Implement the full frontend for all customer-facing pages (Homepage, PLP, PDP, Cart, Checkout, User Account pages).
*   Integrate Stripe for secure payment processing during checkout.
*   Complete the remaining CRUD operations in the Admin panel for all necessary data models (e.g., full order management).
*   Develop the necessary API endpoints to support frontend functionality.
*   Basic error handling and input validation on the frontend and backend.