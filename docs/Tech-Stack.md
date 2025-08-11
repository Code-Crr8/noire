# Technology Stack

This document outlines the technology choices for the e-commerce application.

## Core Frameworks & Languages

*   **Language**: TypeScript
*   **Frontend**: Next.js (Recommended)
*   **Backend/CMS**: Payload CMS

### Rationale

*   **TypeScript** provides type safety, which is crucial for a large application like an e-commerce site, reducing bugs and improving developer experience.
*   **Next.js** is a production-grade React framework that excels at server-side rendering (SSR) and static site generation (SSG), leading to fast page loads and excellent SEO—both critical for e-commerce.
*   **Payload CMS** is a code-first, self-hosted headless CMS built with Node.js, Express, and React. It gives us full control over our data, a customizable admin UI, and powerful GraphQL/REST APIs out of the box.

## Database

*   **Provider**: PostgreSQL (hosted on Supabase)
    *   **Why?**: We are using PostgreSQL for its robustness and reliability as a relational database. Hosting it on Supabase provides us with a fully managed, scalable database infrastructure, backups, and easy setup, allowing us to focus on application development. Payload CMS has first-class support for PostgreSQL.

## Styling

*   **UI Components**: Shadcn/UI 
*   **CSS Framework**: Tailwind CSS 
    *   **Why?**: Tailwind is a utility-first CSS framework that allows for rapid UI development. Shadcn/UI provides beautifully designed, accessible, and unstyled components that we can copy/paste into our app and customize with Tailwind.

## Authentication

*   **Provider**: Payload's built-in Auth + NextAuth.js 
    *   **Why?**: Payload has a robust, built-in authentication system for both admin users and API access (for customers). We can use NextAuth.js on the frontend to manage customer sessions seamlessly with the Payload backend.

## Payments

*   **Provider**: Stripe 
    *   **Why?**: Stripe has excellent developer APIs, comprehensive documentation, and is a trusted standard for online payments. It integrates well with a custom backend like Payload.

## Media Storage

*   **Provider**: Backblaze B2 
    *   **Why?**: Backblaze B2 provides highly cost-effective, S3-compatible cloud storage. We can use the official `@payloadcms/plugin-cloud-storage` plugin to seamlessly upload all media from our CMS directly to a B2 bucket, keeping our server stateless and scalable.

## Deployment

*   **Hosting**: Vercel 
    *   **Why?**: By integrating Payload CMS directly within our Next.js application, we can deploy the entire full-stack project—frontend, backend API, and CMS admin panel—as a single, unified application to Vercel. This simplifies our deployment process, reduces infrastructure management overhead, and leverages Vercel's global CDN and serverless architecture for excellent performance.
