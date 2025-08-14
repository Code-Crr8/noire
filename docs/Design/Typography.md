# Typography for "Cuisine Clement" Delicacies Site

This document outlines the font styles, sizes, and usage guidelines for the "Cuisine Clement" delicacies website.

## 1. Font Families

*   **Primary Font (Headings & Body):** `Geist` (Optimized via `next/font` for modern, clean aesthetic)
    *   **Fallback:** `Arial`, `Helvetica`, `sans-serif` (Ensures consistent display across browsers)

## 2. Font Sizes and Weights

We will define a responsive type scale, starting with a base for smaller screens and scaling up for larger viewports.

### Headings

*   **H1 (Page Titles / Hero Text):**
    *   **Mobile/Base:** `2.5rem` (40px)
    *   **Tablet/Desktop (md breakpoint):** `3.5rem` (56px)
    *   **Font-weight:** `Normal` (as per `tailwind.config.js`), potentially `Bold` for specific hero statements.
*   **H2 (Section Titles):**
    *   **Mobile/Base:** `1.25rem` (20px)
    *   **Tablet/Desktop (md breakpoint):** `1.5rem` (24px)
    *   **Font-weight:** `600` (Semi-bold, as per `tailwind.config.js`)
*   **H3 (Sub-section Titles):**
    *   **Mobile/Base:** `1.125rem` (18px)
    *   **Tablet/Desktop:** `1.25rem` (20px)
    *   **Font-weight:** `Bold` or `Semi-bold`
*   **H4 (Card Titles / Prominent Labels):**
    *   **Mobile/Base:** `1rem` (16px)
    *   **Tablet/Desktop:** `1.125rem` (18px)
    *   **Font-weight:** `Medium` or `Semi-bold`

### Body Text

*   **Body Large:** `1rem` (16px)
    *   Used for main paragraph content, product descriptions.
    *   **Font-weight:** `Normal`
*   **Body Regular:** `0.875rem` (14px)
    *   Used for secondary information, meta-data, captions.
    *   **Font-weight:** `Normal`
*   **Small Text / Captions:** `0.75rem` (12px)
    *   Used for disclaimers, timestamps, very subtle notes.
    *   **Font-weight:** `Normal`

### Special Elements

*   **Buttons:**
    *   **Font Size:** Consistent with Body Large or slightly smaller, e.g., `0.9375rem` (15px).
    *   **Font-weight:** `Semi-bold` or `Bold` for emphasis.
*   **Navigation Links:**
    *   **Font Size:** Consistent with Body Regular or slightly larger, e.g., `1rem` (16px).
    *   **Font-weight:** `Medium`

## 3. Line Height & Letter Spacing

*   **Body Text:** `1.5` (150%) for optimal readability.
*   **Headings:** Tighter line height, e.g., `1.2` (120%) to `1.3` (130%), depending on size, to keep them visually compact.
*   **Letter Spacing:** Generally `normal`. Slight adjustments (`0.01em` to `-0.02em`) for large headings to improve visual appeal if needed.

## 4. Usage Guidelines

*   **Hierarchy:** Use the defined heading levels (H1, H2, etc.) to establish clear content hierarchy.
*   **Readability:** Ensure sufficient contrast between text color and background color using the defined color palette.
*   **Responsiveness:** Implement media queries to apply the responsive font sizes at appropriate breakpoints.
*   **Consistency:** Avoid using arbitrary font sizes or weights outside of this defined system to maintain a unified visual style.
