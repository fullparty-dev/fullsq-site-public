import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SoloSq（ソロスク）- ソロマッチング - FullSq',
  description: 'SoloSqでソロマッチング。ランクが近いプレイヤーと自動マッチングして、すぐにパーティを組もう。Apex、VALORANT、OW2対応。',
  openGraph: {
    title: 'SoloSq（ソロスク）- ソロマッチング - FullSq',
    description: 'SoloSqでソロマッチング。ランクが近いプレイヤーと自動マッチングして、すぐにパーティを組もう。Apex、VALORANT、OW2対応。',
    url: 'https://fullsq.gg/solosq',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'SoloSq（ソロスク）- ソロマッチング - FullSq',
    description: 'SoloSqでソロマッチング。ランクが近いプレイヤーと自動マッチングして、すぐにパーティを組もう。Apex、VALORANT、OW2対応。',
  },
  alternates: {
    canonical: 'https://fullsq.gg/solosq',
  },
};

export default function SoloSqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}













