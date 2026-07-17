Perfect 👍 now we’re getting very concrete. Let’s lock this down into a **step-by-step secure plan** with role restrictions spelled out. Since both `company-user` and `company-moderator` can **only** touch data belonging to their own company, we’ll wire that in explicitly.

Here’s a **detailed breakdown** in Markdown format:

---

````markdown
# 🔒 Secure Action Plan to MVP (Payload CMS + Next.js)

This document outlines the steps to build a secure e-commerce MVP with **Payload CMS** as the backend and **Next.js** as the frontend, including role-based access.

---

## Step 1: Define User Roles

In your `Users` collection, add a `role` field with these options:

- **customer**
  - Default shopper role.
  - Can only place orders and see their own orders.

- **user (Employee)**
  - Belongs to one company (must have `company` relation).
  - Can update **stock and price** for products belonging to their company.
  - Can view orders containing products from their company.
  - ❌ Cannot create/delete products.
  - ❌ Cannot view or change company financial details.

- **company-moderator (Manager)**
  - Belongs to one company.
  - Can **create, update, and delete** products belonging to their company.
  - Can update **stock and price**.
  - Can view orders containing products from their company.
  - ❌ Cannot access payment or global settings.

- **admin**
  - Full system access.

### Implementation

In `Users.ts`:

```ts
{
  name: 'role',
  type: 'select',
  required: true,
  options: [
    { label: 'Customer', value: 'customer' },
    { label: 'User', value: 'user' },
    { label: 'Company Moderator', value: 'company-moderator' },
    { label: 'Admin', value: 'admin' },
  ],
  defaultValue: 'customer',
}

{
  name: 'company',
  type: 'relationship',
  relationTo: 'companies',
  required: false, // only required if role != customer
}
````

---

## Step 2: Products Collection

Each product belongs to a company. Add a `company` relationship:

```ts
{
  name: 'company',
  type: 'relationship',
  relationTo: 'companies',
  required: true,
}
```

### Access Rules

* **Read** → Everyone
* **Create** → `admin` or `company-moderator` (for their own company only)
* **Update** → `admin`, `company-moderator`, or `company-user` (but only for their own company)
* **Delete** → `admin` or `company-moderator` (their own company only)

```ts
access: {
  read: () => true,
  create: ({ req }) => {
    if (req.user?.role === 'admin') return true
    if (req.user?.role === 'company-moderator') {
      return { company: { equals: req.user.company } }
    }
    return false
  },
  update: ({ req }) => {
    if (req.user?.role === 'admin') return true
    if (req.user?.role === 'company-moderator' || req.user?.role === 'company-user') {
      return { company: { equals: req.user.company } }
    }
    return false
  },
  delete: ({ req }) => {
    if (req.user?.role === 'admin') return true
    if (req.user?.role === 'company-moderator') {
      return { company: { equals: req.user.company } }
    }
    return false
  },
}
```

---

## Step 3: Orders Collection

Each order references:

* `user` (customer who placed it)
* `items` (array of `{ product, quantity, priceAtPurchase }`)

### Access Rules

* **Read**:

  * `admin` → all orders
  * `company-moderator` / `company-user` → orders that include products from their company
  * `customer` → only their own orders
* **Create**:

  * Only `customer` role (checkout flow).
* **Update/Delete**:

  * Only `admin`.

```ts
access: {
  read: ({ req }) => {
    if (req.user?.role === 'admin') return true
    if (req.user?.role === 'company-moderator' || req.user?.role === 'company-user') {
      return { 'items.product.company': { equals: req.user.company } }
    }
    if (req.user?.role === 'customer') {
      return { user: { equals: req.user.id } }
    }
    return false
  },
  create: ({ req }) => req.user?.role === 'customer',
  update: ({ req }) => req.user?.role === 'admin',
  delete: ({ req }) => req.user?.role === 'admin',
}
```

---

## Step 4: Backend API Logic

1. **Cart**

   * Tied to user session or token.
   * All roles can maintain a cart, but only `customer` can checkout.

2. **Checkout**

   * Only `customer` role allowed.
   * Backend recalculates prices & stock (ignore client values).
   * Payment via Stripe.
   * On payment success → create Order in DB.

3. **Stock Management**

   * `company-user` and `company-moderator` can update stock & price for their own company’s products.
   * `admin` can update any product.

4. **Order Status**

   * Only `admin` can update status (e.g., shipped, cancelled).

---

## Step 5: Next.js Frontend Permissions

* **Customer**

  * Browse products
  * Manage cart
  * Checkout
  * View personal orders

* **Company User**

  * Dashboard: edit stock & prices (only their company’s products)
  * View orders involving their company’s products

* **Company Moderator**

  * Dashboard: full CRUD for products (limited to their company)
  * View orders involving their company’s products

* **Admin**

  * Dashboard: manage everything

---

## Step 6: Infrastructure Security

* Enforce CORS for frontend domain only
* Use HTTPS and secure cookies (`httpOnly`, `secure`, `sameSite: 'strict'`)
* Add `helmet` for HTTP headers
* Enable Stripe webhook signing to prevent spoofed payments
* Audit logging for product/stock updates (track which user changed what)

---

```

---

👉 Question: Do you want me to now **generate the actual Payload collection files (`Users.ts`, `Products.ts`, `Orders.ts`)** with this **four-role setup** and the access control already coded in? That way you can drop them straight into `apps/backend/src/collections/`.
```



