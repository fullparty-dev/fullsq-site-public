import withPWA from "next-pwa";
import type { RemotePattern } from "next/dist/shared/lib/image-config";

const withPwa = withPWA({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
});

const remotePatterns: RemotePattern[] = [
  {
    protocol: 'https',
    hostname: 'ipiihjvyizmhbssctcny.supabase.co',
    pathname: '/storage/v1/object/**',
  },
  {
    protocol: 'https',
    hostname: 'ui-avatars.com',
    pathname: '/**',
  },
];

const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns,
  },
  experimental: {
    scrollRestoration: true,
  },
};

export default withPwa(nextConfig as any); // cast: next-pwa type mismatch with next@latest
