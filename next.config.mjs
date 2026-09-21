/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,

  // Remove trailing slashes from URLs to fix navigation issues
  trailingSlash: false,

  // Skip trailing slash redirect for better performance
  skipTrailingSlashRedirect: true,

  images: {
    domains: ['127.0.0.1', 'hrm-api.tclinformatix.com','192.168.11.93','192.168.11.86'], // Allow images from this domain
  },

  // Optional: Add other useful configurations
  experimental: {
    optimizePackageImports: ['@/components', '@/utils', '@/helpers'],
  },

  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },

  // Ensure proper handling of client components
  swcMinify: true,
};

export default nextConfig;