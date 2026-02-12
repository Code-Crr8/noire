import type { NextConfig } from "next";

// Get backend config from environment variables
const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
const backendHostname = backendUrl ? new URL(backendUrl).hostname : null;

// Get S3 config from environment variables
const s3BucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
const s3Region = process.env.NEXT_PUBLIC_S3_REGION;
const s3Hostname = s3BucketName && s3Region 
  ? `${s3BucketName}.s3.${s3Region}.backblazeb2.com`
  : null;

const nextConfig: NextConfig = {
   async rewrites() {
    return [
      {
        source: '/api/:path*',
        // Points to your SINGLE backend
        destination: `${process.env.NEXT_PUBLIC_API_URL}/api/:path*`, 
      },
    ];
  },
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
      },
      // Add backend hostname if configured
      ...(backendHostname ? [{
        protocol: 'https' as const,
        hostname: backendHostname,
      }] : []),
      // Add S3 hostname if configured
      ...(s3Hostname ? [{
        protocol: 'https' as const,
        hostname: s3Hostname,
      }] : []),
    ],
  },
};

export default nextConfig;
