/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Remove trailing slashes from URLs to fix navigation issues
  trailingSlash: false,

  // Skip trailing slash redirect for better performance
  skipTrailingSlashRedirect: true,

  images: {
    domains: ['192.168.11.65'], // Allow images from this domain
  },

  // Optional: Add other useful configurations
  experimental: {
    optimizePackageImports: ['@/components', '@/utils', '@/helpers'],
  },

  // Ensure proper handling of client components
  swcMinify: true,
};

export default nextConfig;