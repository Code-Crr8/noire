import type { NextConfig } from "next";

// Get S3 config from environment variables
const s3BucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
const s3Region = process.env.NEXT_PUBLIC_S3_REGION;
const s3Hostname = s3BucketName && s3Region 
  ? `${s3BucketName}.s3.${s3Region}.backblazeb2.com`
  : null;

const nextConfig: NextConfig = {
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
      // Add S3 hostname if configured
      ...(s3Hostname ? [{
        protocol: 'https' as const,
        hostname: s3Hostname,
      }] : []),
    ],
  },
};

export default nextConfig;