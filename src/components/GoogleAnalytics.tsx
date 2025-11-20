'use client';

import Script from 'next/script';
import { GA_MEASUREMENT_ID } from '@/lib/analytics';

interface GoogleAnalyticsProps {
  measurementId?: string;
}

export function GoogleAnalytics({ measurementId }: GoogleAnalyticsProps) {
  const id = measurementId || GA_MEASUREMENT_ID;

  if (!id) {
    // eslint-disable-next-line no-console
    console.warn('Google Analytics measurement ID is not set');
    // eslint-disable-next-line no-console
    console.warn('Set NEXT_PUBLIC_GA_MEASUREMENT_ID in your .env file');
    return null;
  }

  // デバッグ用: GA4の読み込み確認（開発環境のみ）
  if (process.env.NODE_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.log('Google Analytics initialized with ID:', id);
  }

  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
      />
      <Script
        id="google-analytics"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${id}', {
              page_title: document.title,
              page_location: window.location.href,
            });
          `,
        }}
      />
    </>
  );
}
