import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'パーティ検索 - FullSq',
  description: 'FPSゲームのパーティを検索。Apex、VALORANT、Overwatch 2などのランク・プレイスタイルが合う仲間を見つけよう。',
  openGraph: {
    title: 'パーティ検索 - FullSq',
    description: 'FPSゲームのパーティを検索。Apex、VALORANT、Overwatch 2などのランク・プレイスタイルが合う仲間を見つけよう。',
    url: 'https://fullsq.gg/search',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'パーティ検索 - FullSq',
    description: 'FPSゲームのパーティを検索。Apex、VALORANT、Overwatch 2などのランク・プレイスタイルが合う仲間を見つけよう。',
  },
  alternates: {
    canonical: 'https://fullsq.gg/search',
  },
};

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}













