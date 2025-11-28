import { withSentryConfig } from '@sentry/nextjs';
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_DEPLOY_TIME: new Date().toISOString(),
  },
  eslint: {
    // ビルド時のESLint検証を再有効化
    ignoreDuringBuilds: false,
  },
  experimental: {
    scrollRestoration: true,
    optimizePackageImports: [
      'lucide-react', 
      '@radix-ui/react-icons',
      '@radix-ui/react-dialog',
      '@radix-ui/react-avatar',
      '@radix-ui/react-select',
      '@radix-ui/react-popover',
      '@radix-ui/react-tooltip',
      '@radix-ui/react-tabs',
      'date-fns'
    ],
  },
  // 本番ビルドでのソースマップを有効化（Sentryでデバッグしやすくするため）
  // 注意: バンドルサイズが増加しますが、Sentryでエラーの詳細を確認できます
  productionBrowserSourceMaps: true,
  // Next.js 15ではデフォルトで最適化されるため指定不要
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    domains: ['ui-avatars.com', 'lh3.googleusercontent.com', 'avatars.githubusercontent.com'],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
  webpack: (config, { isServer }) => {
    // SSRでのfallback設定
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    
    // パフォーマンス最適化
    config.optimization = {
      ...config.optimization,
      splitChunks: {
        chunks: 'all',
        cacheGroups: {
          default: {
            minChunks: 2,
            priority: -20,
            reuseExistingChunk: true,
          },
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            priority: -10,
            chunks: 'all',
          },
          common: {
            name: 'common',
            minChunks: 2,
            priority: -30,
            reuseExistingChunk: true,
          },
        },
      },
    };
    
    return config;
  },
};

// Sentry設定でラップ
// 環境変数が設定されていない場合は通常の設定を返す
const sentryConfig = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  ? withSentryConfig(
      nextConfig,
      {
        // SentryのWebpackプラグイン設定
        // authTokenが設定されていない場合、警告を抑制するためにsilentをtrueに設定
        silent: !process.env.SENTRY_AUTH_TOKEN, // authTokenがない場合は警告を抑制
        
        // ソースマップアップロード用の設定（オプション）
        // SENTRY_ORGとSENTRY_PROJECTが設定されている場合のみ有効化
        ...(process.env.SENTRY_ORG && { org: process.env.SENTRY_ORG }),
        ...(process.env.SENTRY_PROJECT && { project: process.env.SENTRY_PROJECT }),
        
        // authTokenが設定されている場合のみ設定
        ...(process.env.SENTRY_AUTH_TOKEN && { authToken: process.env.SENTRY_AUTH_TOKEN }),
        
        // ソースマップのアップロード設定
        widenClientFileUpload: true,
        // 注意: transpileClientSDKとhideSourceMapsはSentry v10では削除されました
        tunnelRoute: '/monitoring',
        disableLogger: !process.env.SENTRY_AUTH_TOKEN, // authTokenがない場合はロガーを無効化
        automaticVercelMonitors: true,
        
        // ソースマップアップロードの設定
        // SENTRY_ORGとSENTRY_PROJECTが設定されている場合、自動的にアップロードされます
        // 設定されていない場合、ソースマップは生成されますが、アップロードはスキップされます
      }
    )
  : nextConfig;

export default sentryConfig;