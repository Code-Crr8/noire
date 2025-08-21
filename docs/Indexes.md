### Suggested Indexes by Collection

Here is a table of suggested fields to add `index: true` to in your Payload CMS configurations.

| Collection | Field Name(s) | Reason / Justification | Priority |
| :--- | :--- | :--- | :--- |
| **Companies** | `domain` | **Critical for multi-tenancy.** This will be the primary lookup field to identify which company's data to serve on every request. | **Critical** |
| | `stripeCustomerId` | Essential for finding a company when receiving webhooks from Stripe. | High |
| | `stripeSubscriptionId` | Same as above; required for managing subscription events from Stripe. | High |
| **Pages** | `slug` | **Already defined.** Correct. Used with `company` to find the exact page to render. | **Critical** |
| | `company` | **Critical for multi-tenancy.** The `WHERE company = ? AND slug = ?` query will be the most common and must be instant. | **Critical** |
| **Users** | `email` | **Critical for login.** Finding a user by their email address must be as fast as possible. (Payload likely does this by default, but confirm). | **Critical** |
| | `company` | *Assumption:* To support multi-tenancy, Users must be linked to a Company. This index is crucial for moderators to find users within their company. | High |
| **Products** | `slug` | **Already defined.** Correct. Used for navigating to a specific product's page. | **Critical** |
| | `company` | **Critical for multi-tenancy.** Ensures that fetching a company's product catalog is fast. | **Critical** |
| | `status` | High-frequency filtering. You will constantly query for `published` products while hiding `draft` products from the public. | High |
| **Orders** | `orderNumber` | **Already defined.** Correct. For customers and admins to look up a specific order. | High |
| | `orderedBy` | Essential for fetching a specific customer's order history (`/account/orders`). | High |
| | `paymentIntentID` | Essential for finding an order after a payment webhook or when processing refunds. | High |
| | `status` | Important for admin dashboards to filter orders by status (e.g., "Show me all `processing` orders"). | Medium |
| **Cart** | `user` | Required to quickly find a logged-in user's persistent cart. | High |
| | `company` | Important for multi-tenancy, ensuring carts are scoped correctly. | High |
| **Discounts** | `code` | **Critical.** When a user enters a coupon code, the lookup must be instant. Since it's unique, an index is required anyway. | **Critical** |
| | `company` | Required for multi-tenancy, to show a company its own discounts. | High |
| **Payments** | `order` | Essential for retrieving all payment records associated with a specific order. | High |
| | `transactionId` | **Critical.** Used to find and update a payment record when receiving webhooks from the payment provider (e.g., Stripe). | **Critical** |
| **ShippingMethods** | `company` | Required for multi-tenancy, to fetch shipping options for the correct company at checkout. | High |
| **Posts** | `company` | Required for multi-tenancy, to show a company its own blog posts. | High |
| | `slug` | *(Assumption)* If posts have slugs for URLs, they should be indexed for fast lookups. | High |

---