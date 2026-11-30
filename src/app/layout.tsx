import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import Script from 'next/script';
import { ToastViewport } from '@/components/ui/Toast';
import { Env } from '@/libs/Env';
import { StoreProvider } from '@/stores/StoreProvider';
import '@/styles/global.css';

const EXTENSION_ATTR_CLEANUP_SCRIPT = `
(() => {
  const attrs = ['bis_skin_checked', 'bis_register'];
  const cleanNode = (node) => {
    if (!(node instanceof Element)) return;
    for (const attr of attrs) {
      if (node.hasAttribute(attr)) node.removeAttribute(attr);
    }
    const descendants = node.querySelectorAll('[bis_skin_checked],[bis_register]');
    for (const el of descendants) {
      for (const attr of attrs) {
        if (el.hasAttribute(attr)) el.removeAttribute(attr);
      }
    }
  };
  cleanNode(document.documentElement);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        cleanNode(mutation.target);
      } else {
        for (const added of mutation.addedNodes) {
          cleanNode(added);
        }
      }
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: attrs,
  });
  const scheduleDisconnect = () => {
    setTimeout(() => observer.disconnect(), 4000);
  };
  if (document.readyState === 'complete') {
    scheduleDisconnect();
  } else {
    window.addEventListener('load', scheduleDisconnect, { once: true });
  }
})();
`;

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
        {Env.NODE_ENV === 'development' && (
          <Script id="strip-extension-attrs" strategy="beforeInteractive">
            {EXTENSION_ATTR_CLEANUP_SCRIPT}
          </Script>
        )}
        <StoreProvider>
          <NextIntlClientProvider messages={messages}>
            {props.children}
            <ToastViewport />
          </NextIntlClientProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
