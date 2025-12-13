import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/auth/',
          '/account/',
          '/profile/edit/',
          '/dm/',
          '/home/',
          '/onboarding/',
          '/settings/',
          '/shop/',
          '/debug/',
          '/maintenance/',
          '/banned/',
        ],
      },
    ],
    sitemap: 'https://fullsq.gg/sitemap.xml',
  };
}






