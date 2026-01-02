import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookieポリシー - FullSq',
  description: 'FullSqのCookieポリシー。Cookieの使用について説明しています。',
  openGraph: {
    title: 'Cookieポリシー - FullSq',
    description: 'FullSqのCookieポリシー。Cookieの使用について説明しています。',
    url: 'https://fullsq.gg/cookies',
    type: 'website',
  },
  alternates: {
    canonical: 'https://fullsq.gg/cookies',
  },
};

export default function CookiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}













