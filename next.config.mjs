/**
 * Security headers.
 *
 * The enforced Content-Security-Policy holds only directives that cannot break
 * a working page: no plugins, no <base> hijacking, framing and form posts
 * limited to this site and the backends. The complete policy (scripts,
 * connections, images) is sent as Report-Only: watch the browser console /
 * reports for violations, then move it to the enforced header. Script sources
 * need 'unsafe-inline' (Next.js inline bootstrap) and 'unsafe-eval' (the UoM
 * formula preview) until those are reworked with nonces.
 */
const BACKEND_URLS = [
  process.env.NEXT_PUBLIC_BACKEND_API_URL || process.env.BACKEND_API_URL || 'http://192.168.11.93:8000',
  process.env.NEXT_PUBLIC_BACKEND_ERP_API_URL || process.env.BACKEND_ERP_API_URL || 'http://192.168.11.93:4000',
]

const originOf = (url) => {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

const backendOrigins = [...new Set(BACKEND_URLS.map(originOf).filter(Boolean))]
const socketOrigins = backendOrigins.map((origin) => origin.replace(/^http/, 'ws'))

const enforcedCsp = [
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  `form-action 'self' ${backendOrigins.join(' ')}`,
].join('; ')

const reportOnlyCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://*.r2.cloudflarestorage.com https://maps.googleapis.com https://maps.gstatic.com ${backendOrigins.join(' ')}`,
  `connect-src 'self' ${backendOrigins.join(' ')} ${socketOrigins.join(' ')} https://maps.googleapis.com https://cdn.jsdelivr.net https://fcmregistrations.googleapis.com https://firebaseinstallations.googleapis.com https://api.iconify.design https://api.simplesvg.com https://api.unisvg.com`,
  `frame-src 'self' blob: ${backendOrigins.join(' ')}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  `form-action 'self' ${backendOrigins.join(' ')}`,
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: enforcedCsp },
  { key: 'Content-Security-Policy-Report-Only', value: reportOnlyCsp },
  // SAMEORIGIN, not DENY: the app frames its own PDF previews.
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self)' },
  // HSTS is set by the TLS-terminating proxy (nginx), which knows the site is on HTTPS.
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,

  // No `X-Powered-By: Next.js`.
  poweredByHeader: false,

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },

  async redirects() {
    return [
      // Add Employee moved under Employee Onboarding.
      {
        source: '/employees/add-employee',
        destination: '/employee-onboarding/add-employee',
        permanent: false,
      },
    ]
  },

  // Remove trailing slashes from URLs to fix navigation issues
  trailingSlash: false,

  // Skip trailing slash redirect for better performance
  skipTrailingSlashRedirect: true,

  images: {
    domains: ['localhost', '127.0.0.1', 'hrm-api.tclinformatix.com', '192.168.11.72'], // Allow images from this domain
  },

  // Optional: Add other useful configurations
  experimental: {
    optimizePackageImports: [
      '@/core',
      '@iconify/react',
      'react-bootstrap',
      '@tanstack/react-query',
    ],
    outputFileTracingIncludes: {
      '/api/guidance/[...key]': ['./src/guidance/content/**/*.guide.js'],
    },
  },

  // Only attach the webpack hook when not running under Turbopack so
  // `next dev --turbo` starts cleanly without config warnings.
  ...(!process.env.TURBOPACK
    ? {
        webpack(config, { dev }) {
          // Keep webpack dev compilation in memory instead of writing/gzipping
          // multi-gigabyte `.pack.gz` disk caches during long dev sessions.
          if (dev) {
            config.cache = { type: 'memory' };
          }
          return config;
        },
      }
    : {}),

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