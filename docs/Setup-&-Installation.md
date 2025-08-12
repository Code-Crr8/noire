# Setup & Installation

This guide provides instructions for setting up the local development environment for our monorepo. The stack is designed for a unified deployment on Vercel, and our local setup mirrors this by running the frontend and backend concurrently from the project root.

## Prerequisites

*   Node.js (LTS version recommended, `corepack` must be enabled)
*   [pnpm](https://pnpm.io/installation)
*   A Supabase account for the PostgreSQL database.
*   A Backblaze B2 account for media storage.

## Project Structure

We use a pnpm-powered monorepo to manage both the frontend and backend in a single repository. A single `pnpm-lock.yaml` file at the root manages dependencies for the entire project.

```
/
├── apps/
│   ├── backend/  (Payload CMS & Next.js)
│   └── frontend/ (Next.js)
├── .env                  <-- Single source of truth for all environment variables
├── pnpm-workspace.yaml   <-- Defines the monorepo structure
└── package.json          <-- Root package to manage the whole workspace
```

## 1. Initial Setup

These steps only need to be done once. All subsequent commands should be run from the **root** of the project.

1.  **Enable Corepack:**
    `corepack` is the modern, built-in way to manage package managers in Node.js. This ensures everyone on the team uses the exact same `pnpm` version.
    ```bash
    corepack enable
    ```

2.  **Install All Dependencies:**
    Navigate to the project's root directory and run the install command. This will read the `pnpm-workspace.yaml` file and install dependencies for both the `backend` and `frontend` apps.
    ```bash
    pnpm install
    ```

3.  **Create the Environment File:**
    From the project root, create a single `.env` file. This file will contain secrets for the backend and public variables for the frontend.
    ```bash
    cp .env.example .env
    ```

4.  **Configure Environment Variables in `.env`:**
    Open the newly created `.env` file and fill in the following values.

    ```env
    # ==================================
    #  BACKEND / SERVER-SIDE SECRETS
    # ==================================
    # Get your connection string from your Supabase project's Database settings (use the pooler string)
    DATABASE_URI=YOUR_SUPABASE_CONNECTION_STRING

    # Backblaze B2 Credentials (for @payloadcms/plugin-cloud-storage)
    S3_ENDPOINT=s3.us-west-000.backblazeb2.com # Change to your B2 region
    S3_ACCESS_KEY_ID=YOUR_B2_KEY_ID
    S3_SECRET_ACCESS_KEY=YOUR_B2_APPLICATION_KEY
    S3_BUCKET=your-bucket-name

    # This is a secret key used by Payload for authentication and encryption
    PAYLOAD_SECRET=GENERATE_A_STRONG_RANDOM_30_CHAR_KEY

    # ==============================================
    #  PUBLIC / CLIENT-SIDE VARIABLES
    #  (Prefix with NEXT_PUBLIC_ to expose to the browser)
    # ==============================================
    # The URL of your running Payload backend
    NEXT_PUBLIC_SERVER_URL=http://localhost:3000
    ```

## 2. Running in Development

To run the entire project, execute a single command from the **root directory**.

```bash
pnpm dev
```

This command will:
1.  Read the root `package.json` file.
2.  Use `concurrently` to start both the `backend` and `frontend` development servers at the same time.
3.  Load the variables from the root `.env` file into both applications.

You should see output for both servers starting up:
*   **Payload Backend:** Running at `http://localhost:3000`. The admin panel is at `http://localhost:3000/admin`.
*   **Next.js Frontend:** Running at `http://localhost:3001`.

## 3. Vercel Deployment

This project is configured for deployment on Vercel. You will need to create **two separate projects** on Vercel, both pointing to the same Git repository.

### Backend Deployment

*   **Vercel Project:** Create a new project for the backend.
*   **Root Directory:** Set to `apps/backend`.
*   **Install Command:** Override and set to `pnpm install`.
*   **Environment Variables:** Add `DATABASE_URI`, `PAYLOAD_SECRET`, `S3_*` variables, and the final `NEXT_PUBLIC_SERVER_URL` (which will be its own Vercel URL).

### Frontend Deployment

*   **Vercel Project:** Create a second project for the frontend.
*   **Root Directory:** Set to `apps/frontend`.
*   **Install Command:** Override and set to `pnpm install`.
*   **Environment Variables:** Add `NEXT_PUBLIC_SERVER_URL` and set its value to the URL of your live backend deployment.