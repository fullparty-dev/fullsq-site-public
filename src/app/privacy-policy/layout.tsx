import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'プライバシーポリシー - FullSq',
  description: 'FullSqのプライバシーポリシー。個人情報の取り扱いについて説明しています。',
  openGraph: {
    title: 'プライバシーポリシー - FullSq',
    description: 'FullSqのプライバシーポリシー。個人情報の取り扱いについて説明しています。',
    url: 'https://fullsq.gg/privacy-policy',
    type: 'website',
  },
  alternates: {
    canonical: 'https://fullsq.gg/privacy-policy',
  },
};

export default function PrivacyPolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}













