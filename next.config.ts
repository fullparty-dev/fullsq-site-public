import type { NextConfig } from "next";
import withPWA from "@ducanh2912/next-pwa";
import withBundleAnalyzer from "@next/bundle-analyzer";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_DEPLOY_TIME: new Date().toISOString(),
  },
  experimental: {
    scrollRestoration: true,
  },
  webpack: (config, { isServer }) => {
    // Zustandのバンドル問題を修正
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    
    // Zustandを外部ライブラリとして扱う（SSR時）
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push('zustand');
    }
    
    return config;
  },
  images: {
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
    ],
  },
};

// バンドル分析の設定
const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

// PWA設定を型安全に適用
export default bundleAnalyzer(withPWA({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  sw: "/sw.js",
  workboxOptions: {
    skipWaiting: true,
    clientsClaim: true,
  },
})(nextConfig));
