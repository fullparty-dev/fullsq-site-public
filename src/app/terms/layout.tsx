import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '利用規約 - FullSq',
  description: 'FullSqの利用規約。サービスの利用条件について説明しています。',
  openGraph: {
    title: '利用規約 - FullSq',
    description: 'FullSqの利用規約。サービスの利用条件について説明しています。',
    url: 'https://fullsq.gg/terms',
    type: 'website',
  },
  alternates: {
    canonical: 'https://fullsq.gg/terms',
  },
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}













