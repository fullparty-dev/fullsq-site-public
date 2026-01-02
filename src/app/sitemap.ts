import { MetadataRoute } from 'next';
import { games } from '@/lib/masterData/games';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://fullsq.gg';
  const now = new Date();

  // 静的ページ
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/search`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/solosq`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/cookies`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/support`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  // 公開されているゲームの検索ページ
  const gamePages: MetadataRoute.Sitemap = games
    .filter((game) => !game.isDevelopment)
    .map((game) => ({
      url: `${baseUrl}/search/${encodeURIComponent(game.id)}`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 0.7,
    }));

  return [...staticPages, ...gamePages];
}













