import './src/libs/Env';
import { withSentryConfig } from '@sentry/nextjs';
import type { NextConfig } from 'next';

// Define the base Next.js configuration
const baseConfig: NextConfig = {
  output: 'standalone',
  turbopack: {
    root: process.cwd(),
  },
  devIndicators: {
    position: 'bottom-right',
  },
  poweredByHeader: false,
  async rewrites() {
    const configuredApiGatewayUrl =
      process.env.API_GATEWAY_URL ??
      process.env.NEXT_PUBLIC_API_GATEWAY_URL ??
      'http://localhost:8080';
    const apiGatewayUrl = configuredApiGatewayUrl
      .replace(/\/+$/u, '')
      .replace(/\/api(?:\/v1)?$/u, '');

    await Promise.all([]);
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiGatewayUrl}/api/v1/:path*`,
      },
      {
        source: '/api/:path*',
        destination: `${apiGatewayUrl}/api/v1/:path*`,
      },
    ];
  },
  reactStrictMode: true,
  reactCompiler: process.env.NODE_ENV === 'production', // Keep the development environment fast
  experimental: {
    // Clean up unused compilation work from memory and disk caches.
    turbopackGc: true,
    // Use the Rust version, instead of the OG Babel one
    turbopackRustReactCompiler: process.env.NODE_ENV === 'production',
  },
  logging: {
    browserToTerminal: process.env.BROWSER_TO_TERMINAL_DISABLED !== 'true',
  },
  outputFileTracingIncludes: {
    '/': ['./migrations/**/*'],
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cf.shopee.vn' },
      { protocol: 'https', hostname: '**.shopee.vn' },
      { protocol: 'https', hostname: '**.susercontent.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: '**.tiktokcdn.com' },
      { protocol: 'https', hostname: '**.byteoversea.com' },
      { protocol: 'https', hostname: '**.ibyteimg.com' },
      { protocol: 'https', hostname: '**.ttwstatic.com' },
      { protocol: 'https', hostname: '**.lazada.vn' },
      { protocol: 'https', hostname: '**.slatic.net' },
      { protocol: 'https', hostname: '**.lazcdn.com' },
      { protocol: 'https', hostname: '**.lazada.com.my' },
      { protocol: 'https', hostname: '**.alicdn.com' },
      { protocol: 'https', hostname: '**.tikicdn.com' },
      { protocol: 'https', hostname: '**.googleusercontent.com' },
      { protocol: 'https', hostname: 'cdn.shopify.com' },
      { protocol: 'https', hostname: '**.shopify.com' },
      { protocol: 'https', hostname: '**.hstatic.net' },
      { protocol: 'https', hostname: '**.dktcdn.net' },
      { protocol: 'https', hostname: 'www.traviet.com' },
      { protocol: 'https', hostname: 'traviet.com' },
      { protocol: 'https', hostname: 'legendary.com.vn' },
      { protocol: 'https', hostname: '**.legendary.com.vn' },
    ],
  },
};

let configWithPlugins: NextConfig = baseConfig;

// Conditionally enable Sentry configuration
if (!process.env.NEXT_PUBLIC_SENTRY_DISABLED) {
  configWithPlugins = withSentryConfig(configWithPlugins, {
    // For all available options, see:
    // https://www.npmjs.com/package/@sentry/webpack-plugin#options
    org: process.env.SENTRY_ORGANIZATION,
    project: process.env.SENTRY_PROJECT,

    // Only print logs for uploading source maps in CI
    silent: !process.env.CI,

    // For all available options, see:
    // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    widenClientFileUpload: true,

    // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
    // This can increase your server load as well as your hosting bill.
    // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
    // side errors will fail.
    tunnelRoute: '/monitoring',

    webpack: {
      reactComponentAnnotation: {
        enabled: true,
      },

      // Tree-shake Sentry logger statements to reduce bundle size
      treeshake: {
        removeDebugLogging: true,
      },
    },

    // Disable Sentry telemetry
    telemetry: false,
  });
}

const nextConfig = configWithPlugins;
export default nextConfig;
