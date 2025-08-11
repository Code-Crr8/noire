# Setup & Installation

This guide provides instructions for setting up the local development environment. Our stack is designed for a unified deployment on Vercel, but we will run the frontend and backend as separate processes locally for a better development experience.

## Prerequisites

*   Node.js (LTS version recommended)
*   Yarn or npm
*   A Supabase account for the PostgreSQL database.
*   A Backblaze B2 account for media storage.

## Project Structure

We will use a monorepo structure to manage both the frontend and backend in a single repository.

```
/
├── apps/
│   ├── backend/  (Payload CMS)
│   └── frontend/ (Next.js)
└── package.json
```

## 1. Backend Setup (Payload CMS)

1.  **Navigate to the backend directory:**
    ```bash
    cd apps/backend
    ```

2.  **Install dependencies:**
    ```bash
    yarn install
    ```

3.  **Install the cloud storage plugin:**
    ```bash
    yarn add @payloadcms/plugin-cloud-storage
    ```

4.  **Create an environment file:**
    Duplicate the `.env.example` file and rename it to `.env`.

5.  **Configure environment variables in `.env`:**
    ```env
    # Get your connection string from your Supabase project's Database settings (use the pooler string)
    DATABASE_URI=YOUR_SUPABASE_CONNECTION_STRING

    # Backblaze B2 Credentials (for @payloadcms/plugin-cloud-storage)
    S3_ENDPOINT=s3.us-west-000.backblazeb2.com # Change to your B2 region
    S3_ACCESS_KEY_ID=YOUR_B2_KEY_ID
    S3_SECRET_ACCESS_KEY=YOUR_B2_APPLICATION_KEY
    S3_BUCKET=your-bucket-name

    # This is a secret key used for authentication
    PAYLOAD_SECRET=YOUR_SUPER_SECRET_KEY
    ```

6.  **Run the development server:**
    ```bash
    yarn dev
    ```
    The Payload admin panel should now be running at `http://localhost:3000/admin`.

## 2. Frontend Setup (Next.js)

1.  **Navigate to the frontend directory:**
    ```bash
    cd apps/frontend
    ```

2.  **Install dependencies:**
    ```bash
    yarn install
    ```

3.  **Create an environment file (`.env.local`):**
    ```env
    # The URL of your running Payload backend
    NEXT_PUBLIC_SERVER_URL=http://localhost:3000
    ```

4.  **Run the development server:**
    ```bash
    yarn dev
    ```
    The Next.js frontend should now be running at `http://localhost:3001` (or another available port).