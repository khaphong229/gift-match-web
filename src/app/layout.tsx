import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { StoreProvider } from '@/stores/StoreProvider';
import '@/styles/global.css';

export const metadata: Metadata = {
  icons: [
    {
      rel: 'apple-touch-icon',
      url: '/apple-touch-icon.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '32x32',
      url: '/favicon-32x32.png',
    },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '16x16',
      url: '/favicon-16x16.png',
    },
    {
      rel: 'icon',
      url: '/favicon.ico',
    },
  ],
  verification: {
    google: 'jrkriDIbg98CDP2am9WTOj2HLdKM3jQi-wlWHV_zsGw',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout(props: { children: React.ReactNode }) {
  const messages = await getMessages();

  return (
    <html lang="vi" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <StoreProvider>
          <NextIntlClientProvider messages={messages}>{props.children}</NextIntlClientProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
