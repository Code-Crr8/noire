# Payload CMS Collection Groups

Based on the collections you've defined, creating subgroups in the Payload admin UI is an excellent idea. This will make navigation much more logical and organized, especially for the different user roles.

Here is a recommended grouping structure:

---

### 1. Store Management

> This is the heart of the e-commerce functionality. All collections directly related to sales, products, and transactions are grouped here. This will be the primary workspace for a `companyModerator` and a `user` (Shop Employee).

*   **Products**: The core of the store's catalog.
*   **Categories**: For organizing products.
*   **Orders**: Management of all customer orders.
*   **Discounts**: Creating and managing discount codes.
*   **Shipping Methods**: Setting up shipping options and costs.
*   **Carts**: Insight into active and abandoned shopping carts.

---

### 2. Site Content

> This group contains everything related to the content and visual structure of the website. This is where a `companyModerator` will manage the site's look and feel and its static information.

*   **Pages**: The core of the site builder for creating landing pages.
*   **Posts**: For blog articles, news, or other dynamic content.
*   **Headers**: Management of the site's main navigation.
*   **Footers**: Management of the footer navigation and content.
*   **Media**: The central library for all images and files.

---

### 3. Forms

> These collections are intrinsically linked. You create a form and then view its submissions. It makes sense to isolate them for clarity.

*   **Forms**: For creating forms (e.g., a contact form).
*   **Form Submissions**: To view the entries submitted through those forms.

---

### 4. System Administration

> These are the collections that manage the foundation of the multi-tenant platform and user access. This section is primarily intended for the `admin` role, and partially for the `companyModerator` (for user management within their own company).

*   **Companies**: Management of the tenants (the companies themselves).
*   **Users**: Management of all user accounts and their roles.

---

### 5. Marketing & SEO

> These collections are more technical or marketing-related tools that improve the site's discoverability and user experience.

*   **Redirects**: For setting up 301 redirects, which is crucial for SEO.
*   **Search Results**: Likely for managing the search results page or promoting specific results.

---