/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Remove trailing slashes from URLs to fix navigation issues
  trailingSlash: false,

  // Skip trailing slash redirect for better performance
  skipTrailingSlashRedirect: true,

  images: {
    domains: ['localhost', '127.0.0.1', 'hrm-api.tclinformatix.com'], // Allow images from backend hosts
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/media_files/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000',
        pathname: '/media_files/**',
      },
      {
        protocol: 'https',
        hostname: 'hrm-api.tclinformatix.com',
        pathname: '/media_files/**',
      },
    ],
  },

  // Optional: Add other useful configurations
  experimental: {
    optimizePackageImports: ['@/components', '@/utils', '@/helpers'],
  },

  // Ensure proper handling of client components
  swcMinify: true,
}

export default nextConfig
