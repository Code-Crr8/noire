# Environment Variables

## Goal
Keep local secrets separate from the values used in Vercel. Use the same names, but keep values in separate stores.

## Local development

1. Copy the example file:

```bash
cp .env.example .env.local
```

2. Fill in your local secrets for:
	- `DATABASE_URI`
	- `NEXT_PUBLIC_API_KEY`
	- `RESEND_API_KEY`
	- `STRIPE_SECRET_KEY`
	- `SHIPPO_API_TOKEN`
	- `S3_ACCESS_KEY_ID`
	- `S3_SECRET_ACCESS_KEY`
	- `B2_KEY_ID`
	- `B2_APP_KEY`
	- `PAYLOAD_SECRET`
	- `CRON_SECRET`
	- `PREVIEW_SECRET`

Optional Shippo settings:
	- `SHIPPO_FROM_NAME`
	- `SHIPPO_FROM_STREET`
	- `SHIPPO_FROM_CITY`
	- `SHIPPO_FROM_STATE`
	- `SHIPPO_FROM_POSTAL_CODE`
	- `SHIPPO_FROM_COUNTRY`
	- `SHIPPO_FROM_EMAIL`
	- `SHIPPO_FROM_PHONE`

3. Start the app from the repo root:

```bash
pnpm run dev
```

The backend and frontend packages are configured to load `D:\website\EcommerceTemplateCMS\.env.local` for local development.

## Vercel / production vault

Vercel acts as the online secret vault for non-local deployments.

1. In the Vercel dashboard, add the same environment variable names used locally.
2. Set values in the appropriate environment target:
	- Production
	- Preview
	- Development

Use the `Vercel Environment Variables` screen to store production-ready secrets. Do not commit real secrets into the repo.

If you want an explicit reference for which names should be added in Vercel, use `.env.vercel.example` as a template.

## Standard rules

 - `D:\website\EcommerceTemplateCMS\.env.local` is local only and ignored by Git.
 - `D:\website\EcommerceTemplateCMS\.env.example` is committed and contains placeholder values.
 - `D:\website\EcommerceTemplateCMS\.env.vercel.example` is a Vercel/key-reference template only.
 - Vercel gets values through its dashboard, not through checked-in `.env` files.
 - Use the same names locally and in Vercel, but keep the values separate.
