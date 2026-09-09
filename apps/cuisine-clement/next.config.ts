import type { NextConfig } from "next";

// Get backend config from environment variables
const backendUrl = process.env.NEXT_PUBLIC_SERVER_URL;
const backendHostname = backendUrl ? new URL(backendUrl).hostname : null;
const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL;

// Get S3 config from environment variables
const s3BucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
const s3Region = process.env.NEXT_PUBLIC_S3_REGION;
const s3Hostname = s3BucketName && s3Region 
  ? `${s3BucketName}.s3.${s3Region}.backblazeb2.com`
  : null;

const nextConfig: NextConfig = {
   async rewrites() {
     if (!apiUrl) {
       return [];
     }

     return [
       {
         source: '/api/:path*',
         // Points to your SINGLE backend
         destination: `${apiUrl}/api/:path*`,
       },
     ];
   },
  /* config options here */
  images: {
    unoptimized: process.env.NODE_ENV !== 'production',
    domains: ['localhost', '127.0.0.1'],
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
        port: '3000',
      },
      // Allow direct IP references to localhost used in some environments
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '3000',
      },
      {
        protocol: 'https',
        hostname: '127.0.0.1',
        port: '3000',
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
