// next.config.js

import { withPayload } from '@payloadcms/next/withPayload'
import redirects from './redirects.js'

const NEXT_PUBLIC_SERVER_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined || process.env.__NEXT_PRIVATE_ORIGIN || 'http://localhost:3000'  

// --- Start of S3 Configuration ---
const s3BucketHostname = `${process.env.NEXT_PUBLIC_S3_BUCKET_NAME}.s3.${process.env.NEXT_PUBLIC_S3_REGION}.amazonaws.com`
// --- End of S3 Configuration ---

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // Your existing pattern for the server URL
      ...[NEXT_PUBLIC_SERVER_URL].map((item) => {
        if (!item) return null
        const url = new URL(item)
        return {
          hostname: url.hostname,
          protocol: url.protocol.replace(':', ''),
        }
      }).filter(Boolean),

      // --- Add this new pattern for your S3 bucket ---
      {
        protocol: 'https',
        hostname: s3BucketHostname,
      },
      // Allow localhost for development images
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
      },
    ],
  },
  webpack: (webpackConfig, { isServer }) => { // Added isServer parameter
    // Exclude server-only Payload CMS packages from the client-side bundle
    if (!isServer) {
      webpackConfig.externals.push('@payloadcms/db-postgres', '@payloadcms/payload-cloud');
    }

    // Exclude react-dom/server from the server-side bundle
    // This is to prevent issues with Next.js App Router's Server Components
    if (isServer) {
      webpackConfig.externals.push('react-dom/server');
    }

    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  reactStrictMode: true,
  redirects,
}

export default withPayload(nextConfig, { devBundleServerPackages: false })